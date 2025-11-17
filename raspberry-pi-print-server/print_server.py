#!/usr/bin/env python3
"""
VisionPrintt Raspberry Pi Print Server
Listens to Firestore for print jobs and prints them silently via CUPS
"""

import os
import sys
import time
import json
import logging
import subprocess
import tempfile
import shutil
from pathlib import Path
from typing import Optional, Dict, Any
from datetime import datetime

import firebase_admin
from firebase_admin import credentials, firestore, storage
import requests
from google.cloud.firestore import DocumentSnapshot

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/var/log/vprint-print-server.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger('vprint-print-server')

# Configuration
CONFIG = {
    'printer_name': os.getenv('PRINTER_NAME', 'Brother_HL-L5210DN'),
    'firebase_credentials_path': os.getenv('FIREBASE_CREDENTIALS', '/etc/vprint/firebase-credentials.json'),
    'kiosk_id': os.getenv('KIOSK_ID', 'default-kiosk'),
    'max_retries': int(os.getenv('MAX_RETRIES', '3')),
    'retry_delay': int(os.getenv('RETRY_DELAY', '5')),  # seconds
    'download_timeout': int(os.getenv('DOWNLOAD_TIMEOUT', '60')),  # seconds
    'temp_dir': os.getenv('TEMP_DIR', '/tmp/vprint'),
    'log_level': os.getenv('LOG_LEVEL', 'INFO'),
}

# Initialize Firebase Admin SDK
firebase_app = None
db = None
storage_client = None


def initialize_firebase():
    """Initialize Firebase Admin SDK"""
    global firebase_app, db, storage_client
    
    try:
        cred_path = CONFIG['firebase_credentials_path']
        if not os.path.exists(cred_path):
            logger.error(f"Firebase credentials not found at {cred_path}")
            sys.exit(1)
        
        cred = credentials.Certificate(cred_path)
        firebase_app = firebase_admin.initialize_app(cred, {
            'storageBucket': os.getenv('FIREBASE_STORAGE_BUCKET')
        })
        db = firestore.client()
        storage_client = storage.bucket()
        
        logger.info("Firebase initialized successfully")
    except Exception as e:
        logger.error(f"Failed to initialize Firebase: {e}")
        sys.exit(1)


def check_printer_available() -> bool:
    """Check if printer is available via CUPS"""
    try:
        result = subprocess.run(
            ['lpstat', '-p', CONFIG['printer_name']],
            capture_output=True,
            text=True,
            timeout=5
        )
        return result.returncode == 0
    except Exception as e:
        logger.warning(f"Error checking printer: {e}")
        return False


def download_pdf(url: str, output_path: str) -> bool:
    """Download PDF from Firebase Storage URL"""
    try:
        logger.info(f"Downloading PDF from {url[:100]}...")
        
        response = requests.get(
            url,
            stream=True,
            timeout=CONFIG['download_timeout'],
            headers={
                'User-Agent': 'VisionPrintt-Pi-PrintServer/1.0'
            }
        )
        response.raise_for_status()
        
        with open(output_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        
        # Verify file is not empty
        if os.path.getsize(output_path) == 0:
            logger.error("Downloaded file is empty")
            return False
        
        logger.info(f"PDF downloaded successfully: {os.path.getsize(output_path)} bytes")
        return True
        
    except Exception as e:
        logger.error(f"Failed to download PDF: {e}")
        return False


def print_pdf(pdf_path: str, job: Dict[str, Any]) -> bool:
    """Print PDF using CUPS lp command with settings"""
    try:
        print_settings = job.get('printSettings', {})
        copies = print_settings.get('copies', 1)
        orientation = print_settings.get('orientation', 'portrait')
        color = print_settings.get('color', False)
        duplex = print_settings.get('duplex', False)
        paper_size = print_settings.get('paperSize', 'A4')
        
        # Build lp command
        cmd = ['lp', '-d', CONFIG['printer_name']]
        
        # Add copies
        if copies > 1:
            cmd.extend(['-n', str(copies)])
        
        # Add orientation
        if orientation == 'landscape':
            cmd.extend(['-o', 'orientation-requested=4'])  # Landscape
        else:
            cmd.extend(['-o', 'orientation-requested=3'])  # Portrait
        
        # Add color mode
        if not color:
            cmd.extend(['-o', 'ColorModel=Gray'])
        else:
            cmd.extend(['-o', 'ColorModel=RGB'])
        
        # Add duplex
        if duplex:
            cmd.extend(['-o', 'Duplex=DuplexNoTumble'])
        
        # Add paper size
        paper_sizes = {
            'A4': 'A4',
            'A3': 'A3',
            'Letter': 'Letter'
        }
        paper = paper_sizes.get(paper_size, 'A4')
        cmd.extend(['-o', f'media={paper}'])
        
        # Add silent printing (no dialog)
        cmd.extend(['-o', 'job-sheets=none'])  # No banner pages
        
        # Add PDF file
        cmd.append(pdf_path)
        
        logger.info(f"Printing with command: {' '.join(cmd)}")
        
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=120  # 2 minute timeout
        )
        
        if result.returncode == 0:
            logger.info(f"Print job submitted successfully: {result.stdout.strip()}")
            return True
        else:
            logger.error(f"Print command failed: {result.stderr}")
            return False
            
    except subprocess.TimeoutExpired:
        logger.error("Print command timed out")
        return False
    except Exception as e:
        logger.error(f"Error printing PDF: {e}")
        return False


def update_job_status(job_id: str, status: str, error: Optional[str] = None):
    """Update print job status in Firestore"""
    try:
        job_ref = db.collection('printJobs').document(job_id)
        update_data = {
            'status': status,
            'updatedAt': firestore.SERVER_TIMESTAMP,
            'kioskId': CONFIG['kiosk_id']
        }
        
        if status == 'printing':
            update_data['printedAt'] = firestore.SERVER_TIMESTAMP
        elif status == 'completed':
            update_data['printedAt'] = firestore.SERVER_TIMESTAMP
        elif status == 'failed':
            if error:
                update_data['error'] = error
                update_data['errorMessage'] = str(error)
        
        job_ref.update(update_data)
        logger.info(f"Updated job {job_id} status to {status}")
        
    except Exception as e:
        logger.error(f"Failed to update job status: {e}")


def process_print_job(job_doc: DocumentSnapshot) -> bool:
    """Process a single print job"""
    job_id = job_doc.id
    job_data = job_doc.to_dict()
    
    if not job_data:
        logger.warning(f"Job {job_id} has no data")
        return False
    
    logger.info(f"Processing print job {job_id}")
    
    # Check if job is ready to print
    status = job_data.get('status', '').lower()
    if status not in ['ready', 'pending']:
        logger.info(f"Job {job_id} status is {status}, skipping")
        return False
    
    # Update status to processing
    update_job_status(job_id, 'processing')
    
    # Get document URL(s)
    documents = []
    
    # Support multiple documents
    if 'documents' in job_data and isinstance(job_data['documents'], list):
        documents = job_data['documents']
    elif 'files' in job_data and isinstance(job_data['files'], list):
        documents = job_data['files']
    else:
        # Single document (backward compatibility)
        document_url = job_data.get('documentUrl') or job_data.get('url') or job_data.get('fileUrl')
        document_name = job_data.get('documentName') or job_data.get('fileName') or 'document.pdf'
        if document_url:
            documents = [{'url': document_url, 'name': document_name}]
    
    if not documents:
        error_msg = "No document URL found in job"
        logger.error(f"Job {job_id}: {error_msg}")
        update_job_status(job_id, 'failed', error_msg)
        return False
    
    # Create temp directory
    temp_dir = Path(CONFIG['temp_dir'])
    temp_dir.mkdir(parents=True, exist_ok=True)
    
    success_count = 0
    failed_docs = []
    
    # Process each document
    for idx, doc_info in enumerate(documents):
        doc_url = doc_info.get('url') or doc_info.get('documentUrl')
        doc_name = doc_info.get('name') or doc_info.get('documentName') or f'document_{idx+1}.pdf'
        
        if not doc_url:
            logger.warning(f"Job {job_id}: Document {idx+1} has no URL, skipping")
            failed_docs.append(f"Document {idx+1}: No URL")
            continue
        
        # Download PDF
        pdf_filename = f"{job_id}_{idx}_{int(time.time())}.pdf"
        pdf_path = temp_dir / pdf_filename
        
        retries = CONFIG['max_retries']
        downloaded = False
        
        while retries > 0 and not downloaded:
            downloaded = download_pdf(doc_url, str(pdf_path))
            if not downloaded:
                retries -= 1
                if retries > 0:
                    logger.warning(f"Download failed, retrying... ({retries} attempts left)")
                    time.sleep(CONFIG['retry_delay'])
        
        if not downloaded:
            error_msg = f"Failed to download document {idx+1} after {CONFIG['max_retries']} attempts"
            logger.error(f"Job {job_id}: {error_msg}")
            failed_docs.append(f"Document {idx+1}: Download failed")
            continue
        
        # Update status to printing
        if idx == 0:
            update_job_status(job_id, 'printing')
        
        # Print PDF
        retries = CONFIG['max_retries']
        printed = False
        
        while retries > 0 and not printed:
            printed = print_pdf(str(pdf_path), job_data)
            if not printed:
                retries -= 1
                if retries > 0:
                    logger.warning(f"Print failed, retrying... ({retries} attempts left)")
                    time.sleep(CONFIG['retry_delay'])
        
        # Cleanup temp file
        try:
            if pdf_path.exists():
                pdf_path.unlink()
        except Exception as e:
            logger.warning(f"Failed to delete temp file {pdf_path}: {e}")
        
        if printed:
            success_count += 1
            logger.info(f"Job {job_id}: Document {idx+1} printed successfully")
        else:
            error_msg = f"Failed to print document {idx+1} after {CONFIG['max_retries']} attempts"
            logger.error(f"Job {job_id}: {error_msg}")
            failed_docs.append(f"Document {idx+1}: Print failed")
    
    # Update final status
    if success_count == len(documents):
        update_job_status(job_id, 'completed')
        logger.info(f"Job {job_id} completed successfully")
        return True
    elif success_count > 0:
        error_msg = f"Partially completed: {success_count}/{len(documents)} documents printed. Failures: {', '.join(failed_docs)}"
        update_job_status(job_id, 'failed', error_msg)
        logger.warning(f"Job {job_id}: {error_msg}")
        return False
    else:
        error_msg = f"All documents failed. Errors: {', '.join(failed_docs)}"
        update_job_status(job_id, 'failed', error_msg)
        logger.error(f"Job {job_id}: {error_msg}")
        return False


def listen_for_print_jobs():
    """Listen to Firestore for new print jobs"""
    logger.info("Starting Firestore listener for print jobs...")
    
    # Query for jobs with status 'ready' or 'pending' for this kiosk
    jobs_query = db.collection('printJobs').where(
        'status', 'in', ['ready', 'pending']
    )
    
    # Listen for changes
    def on_snapshot(doc_snapshot, changes, read_time):
        for change in changes:
            if change.type.name == 'ADDED' or change.type.name == 'MODIFIED':
                doc = change.document
                job_data = doc.to_dict()
                
                # Check if job is for this kiosk (if kioskId is specified)
                kiosk_id = job_data.get('kioskId')
                if kiosk_id and kiosk_id != CONFIG['kiosk_id']:
                    continue
                
                # Process the job
                try:
                    process_print_job(doc)
                except Exception as e:
                    logger.error(f"Error processing job {doc.id}: {e}", exc_info=True)
                    update_job_status(doc.id, 'failed', str(e))
    
    # Create listener
    jobs_query.on_snapshot(on_snapshot)
    
    logger.info("Firestore listener active. Waiting for print jobs...")
    
    # Keep the script running
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        logger.info("Shutting down print server...")
        sys.exit(0)


def main():
    """Main entry point"""
    logger.info("=" * 60)
    logger.info("VisionPrintt Raspberry Pi Print Server")
    logger.info("=" * 60)
    
    # Check printer availability
    if not check_printer_available():
        logger.error(f"Printer '{CONFIG['printer_name']}' is not available")
        logger.error("Please check:")
        logger.error("  1. Printer is connected (USB/Ethernet)")
        logger.error("  2. CUPS is configured: lpstat -p")
        logger.error("  3. Printer name matches: " + CONFIG['printer_name'])
        sys.exit(1)
    
    logger.info(f"Printer '{CONFIG['printer_name']}' is available")
    
    # Initialize Firebase
    initialize_firebase()
    
    # Start listening
    listen_for_print_jobs()


if __name__ == '__main__':
    main()


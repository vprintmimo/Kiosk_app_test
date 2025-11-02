import { db } from './firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  updateDoc, 
  query, 
  where, 
  getDocs,
  Timestamp 
} from 'firebase/firestore';
import { PrintJob } from './types';
import { StatisticsService } from './statisticsService';
import { logger } from './utils';

export class PrintService {
  /**
   * Fetch print job by token or QR code
   */
  static async fetchPrintJob(identifier: string): Promise<PrintJob | null> {
    try {
      logger.event('PrintService', 'fetchPrintJob:start', { identifier });
      const jobsRef = collection(db, 'printJobs');
      
      // Try to find by token with status 'pending'
      let q = query(jobsRef, where('token', '==', identifier), where('status', '==', 'pending'));
      let querySnapshot = await getDocs(q);

      // Fallback: token without status (in case rules/data use a different state)
      if (querySnapshot.empty) {
        q = query(jobsRef, where('token', '==', identifier));
        querySnapshot = await getDocs(q);
      }

      // If not found by tokenId alias, try by tokenId with 'pending'
      if (querySnapshot.empty) {
        q = query(jobsRef, where('tokenId', '==', identifier), where('status', '==', 'pending'));
        querySnapshot = await getDocs(q);
      }

      // Fallback: tokenId without status
      if (querySnapshot.empty) {
        q = query(jobsRef, where('tokenId', '==', identifier));
        querySnapshot = await getDocs(q);
      }

      // If not found by token, try by QR code with 'pending'
      if (querySnapshot.empty) {
        q = query(jobsRef, where('qrCode', '==', identifier), where('status', '==', 'pending'));
        querySnapshot = await getDocs(q);
      }

      // Fallback: QR code without status
      if (querySnapshot.empty) {
        q = query(jobsRef, where('qrCode', '==', identifier));
        querySnapshot = await getDocs(q);
      }
      
      if (querySnapshot.empty) {
        logger.info('PrintService', 'no job found', { identifier });
        return null;
      }
      
      const jobDoc = querySnapshot.docs[0];
      const data = jobDoc.data() as any;

      // Normalize external uploader schema → kiosk schema
      const normalizedStatus: PrintJob['status'] = ((): PrintJob['status'] => {
        const s = (data.status || '').toString().toLowerCase();
        if (s === 'ready' || s === '') return 'pending';
        if (['pending','processing','printing','completed','failed'].includes(s)) return s as PrintJob['status'];
        return 'pending';
      })();

      const documentUrl: string = data.documentUrl || data.url || data.fileUrl || (Array.isArray(data.files) && data.files[0]?.url) || '';
      const documentName: string = data.documentName || data.fileName || (Array.isArray(data.files) && data.files[0]?.name) || 'document';

      const settings = data.printSettings || data.settings || {};
      const colorMode = (settings.colorMode || data.colorMode || '').toString().toLowerCase();
      const color = colorMode === 'color' || colorMode === 'colour' || colorMode === 'c' ? true : false;

      const job: PrintJob = {
        id: jobDoc.id,
        token: data.token || data.tokenId || identifier,
        qrCode: data.qrCode || data.token || data.tokenId || identifier,
        documentUrl,
        documentName,
        status: normalizedStatus,
        printSettings: {
          copies: Number(settings.copies || data.copies || 1),
          color,
          duplex: Boolean(settings.duplex ?? data.duplex ?? false),
          paperSize: (settings.paperSize || data.paperSize || 'A4') as any,
          orientation: (settings.orientation || data.orientation || 'portrait') as any,
        },
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : (data.createdAt || new Date()),
        printedAt: data.printedAt?.toDate ? data.printedAt.toDate() : undefined,
        kioskId: data.kioskId,
        userId: data.userId || '',
        paymentStatus: data.paymentStatus || 'completed',
        amount: Number(data.amount || data.totalCost || 0),
      };
      logger.event('PrintService', 'fetchPrintJob:success', { id: jobDoc.id, status: (data as any).status });
      return job;
    } catch (error) {
      logger.error('PrintService', 'fetchPrintJob:error', error);
      throw error;
    }
  }
  
  /**
   * Update print job status
   */
  static async updateJobStatus(
    jobId: string, 
    status: PrintJob['status'],
    kioskId?: string
  ): Promise<void> {
    try {
      logger.event('PrintService', 'updateJobStatus', { jobId, status, kioskId });
      const jobRef = doc(db, 'printJobs', jobId);
      const updateData: any = { 
        status,
        updatedAt: Timestamp.now()
      };
      
      if (status === 'printing') {
        updateData.printedAt = Timestamp.now();
        if (kioskId) {
          updateData.kioskId = kioskId;
        }
      }
      
      await updateDoc(jobRef, updateData);

      // Note: Statistics updates require admin permissions
      // They will be updated when admin reviews the jobs
    } catch (error) {
      logger.error('PrintService', 'updateJobStatus:error', error);
      throw error;
    }
  }
  
  /**
   * Send print command to printer (Brother HL-L5210DN optimized)
   */
  static async printDocument(job: PrintJob): Promise<boolean> {
    try {
      // For Brother HL-L5210DN, we'll use browser print
      // The printer should be set as default in system settings
      
      // Create iframe for printing
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = job.documentUrl;
      document.body.appendChild(iframe);
      
      // Wait for document to load
      await new Promise((resolve, reject) => {
        iframe.onload = resolve;
        iframe.onerror = reject;
        setTimeout(reject, 10000); // 10s timeout
      });
      
      // Configure print settings for Brother printer
      await iframe.contentWindow?.print();
      
      // Cleanup
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
      
      return true;
    } catch (error) {
      console.error('Error printing document:', error);
      return false;
    }
  }
  
  /**
   * Auto-print with automatic print dialog trigger
   * Opens document in new window which auto-triggers print dialog
   */
  static async autoPrint(job: PrintJob): Promise<boolean> {
    return new Promise((resolve) => {
      console.log('Starting auto-print for:', job.documentName);
      
      try {
        // Open document in new window
        const printWindow = window.open(job.documentUrl, '_blank', 'width=800,height=600');
        
        if (!printWindow) {
          console.error('Failed to open print window - popup might be blocked');
          resolve(false);
          return;
        }
        
        console.log('Print window opened successfully');
        
        // Wait for window to load, then trigger print
        let printTriggered = false;
        const printTimeout = setTimeout(() => {
          if (!printTriggered && printWindow) {
            printTriggered = true;
            try {
              // Trigger print dialog
              printWindow.focus();
              printWindow.print();
              console.log('Print dialog triggered in new window');
              resolve(true);
            } catch (error) {
              console.error('Error triggering print:', error);
              resolve(false);
            }
          }
        }, 2000); // Wait 2s for document to load
        
        // Fallback timeout
        setTimeout(() => {
          if (!printTriggered) {
            console.warn('Print timeout reached');
            clearTimeout(printTimeout);
            resolve(false);
          }
        }, 10000); // 10s total timeout
        
      } catch (error) {
        console.error('Error in autoPrint:', error);
        resolve(false);
      }
    });
  }

  /**
   * Check if Brother printer is ready
   * This is a helper method for Brother HL-L5210DN
   */
  static async checkBrotherPrinter(): Promise<{
    available: boolean;
    status: string;
  }> {
    try {
      // Check if print capability is available
      if (!window.print) {
        return { available: false, status: 'Print not supported' };
      }

      // For Brother printers, we rely on system printer status
      // In production, you might integrate with Brother's Web Services API
      return { available: true, status: 'Ready' };
    } catch (error) {
      return { available: false, status: 'Error checking printer' };
    }
  }
}

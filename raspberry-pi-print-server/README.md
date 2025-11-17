# VisionPrintt Raspberry Pi Print Server

A dedicated print server for VisionPrintt kiosks that enables silent, automated printing using Raspberry Pi and CUPS.

## Overview

This print server runs on a Raspberry Pi 4 and:
- Listens to Firebase Firestore for new print jobs
- Downloads PDFs from Firebase Storage
- Prints documents silently via CUPS (no dialogs)
- Updates job status back to Firebase
- Handles errors and retries automatically

## Hardware Requirements

- Raspberry Pi 4 (2GB or 4GB RAM recommended)
- 32GB+ SD card or SSD
- Ethernet cable (for printer connection)
- WiFi/Ethernet (for Firebase connectivity)
- Optional: Mini-UPS for reliability

## Software Requirements

- Raspberry Pi OS (64-bit recommended)
- CUPS print server
- Python 3.8+
- Brother HL-L5210DN printer (or compatible PCL/PostScript printer)

## Installation

### 1. Install System Dependencies

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install CUPS and printer utilities
sudo apt install -y cups cups-client cups-bsd python3-pip

# Add user to lpadmin group
sudo usermod -a -G lpadmin $USER
```

### 2. Configure CUPS Printer

```bash
# Start CUPS service
sudo systemctl start cups
sudo systemctl enable cups

# Configure printer (choose one method):
# Method 1: Web interface (recommended)
# Open browser: http://localhost:631
# Add Printer → Network Printer → Brother HL-L5210DN
# Or use IPP: http://printer-ip:631/ipp/print

# Method 2: Command line
lpadmin -p Brother_HL-L5210DN -E -v ipp://printer-ip:631/ipp/print -m everywhere

# Test printer
lpstat -p Brother_HL-L5210DN
echo "Test print" | lp -d Brother_HL-L5210DN
```

### 3. Install Python Dependencies

```bash
cd raspberry-pi-print-server
pip3 install -r requirements.txt
```

### 4. Setup Firebase Credentials

```bash
# Create directory for credentials
sudo mkdir -p /etc/vprint

# Copy your Firebase service account JSON file
sudo cp path/to/firebase-service-account.json /etc/vprint/firebase-credentials.json
sudo chmod 600 /etc/vprint/firebase-credentials.json
sudo chown root:root /etc/vprint/firebase-credentials.json
```

**To get Firebase credentials:**
1. Go to Firebase Console → Project Settings → Service Accounts
2. Click "Generate New Private Key"
3. Download the JSON file
4. Place it at `/etc/vprint/firebase-credentials.json`

### 5. Configure Environment Variables

```bash
# Copy example config
cp config.env.example config.env

# Edit configuration
nano config.env
```

Update the following:
- `PRINTER_NAME`: Your CUPS printer name (check with `lpstat -p`)
- `KIOSK_ID`: Unique identifier for this kiosk
- `FIREBASE_STORAGE_BUCKET`: Your Firebase storage bucket (e.g., `project-id.appspot.com`)

### 6. Make Script Executable

```bash
chmod +x print_server.py
```

### 7. Test the Print Server

```bash
# Test with environment variables
export $(cat config.env | xargs)
python3 print_server.py
```

You should see:
```
============================================================
VisionPrintt Raspberry Pi Print Server
============================================================
Printer 'Brother_HL-L5210DN' is available
Firebase initialized successfully
Starting Firestore listener for print jobs...
Firestore listener active. Waiting for print jobs...
```

## Running as a Service

### Create Systemd Service

```bash
sudo nano /etc/systemd/system/vprint-print-server.service
```

Add the following:

```ini
[Unit]
Description=VisionPrintt Raspberry Pi Print Server
After=network.target cups.service

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/raspberry-pi-print-server
EnvironmentFile=/home/pi/raspberry-pi-print-server/config.env
ExecStart=/usr/bin/python3 /home/pi/raspberry-pi-print-server/print_server.py
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

### Enable and Start Service

```bash
# Reload systemd
sudo systemctl daemon-reload

# Enable service (starts on boot)
sudo systemctl enable vprint-print-server

# Start service
sudo systemctl start vprint-print-server

# Check status
sudo systemctl status vprint-print-server

# View logs
sudo journalctl -u vprint-print-server -f
```

## Troubleshooting

### Printer Not Found

```bash
# Check CUPS printer status
lpstat -p

# List all printers
lpstat -a

# Test printer directly
echo "Test" | lp -d Brother_HL-L5210DN
```

### Firebase Connection Issues

```bash
# Check credentials file
sudo cat /etc/vprint/firebase-credentials.json

# Test Firebase connection
python3 -c "import firebase_admin; from firebase_admin import firestore; print('OK')"
```

### Print Jobs Not Processing

1. Check Firestore rules allow updates from service account
2. Verify job status is 'ready' or 'pending'
3. Check logs: `sudo journalctl -u vprint-print-server -n 50`
4. Verify kiosk_id matches in Firestore job

### PDF Download Fails

- Check Firebase Storage CORS settings
- Verify document URL is accessible
- Check network connectivity: `ping google.com`
- Review download timeout in config.env

## Logs

Logs are written to:
- Systemd journal: `sudo journalctl -u vprint-print-server`
- File: `/var/log/vprint-print-server.log`

## Security Notes

- Keep Firebase credentials secure (600 permissions)
- Run service as non-root user
- Use firewall to restrict access
- Regularly update system packages

## Updating

```bash
cd raspberry-pi-print-server
git pull  # if using git
pip3 install -r requirements.txt --upgrade
sudo systemctl restart vprint-print-server
```

## Support

For issues or questions:
1. Check logs: `sudo journalctl -u vprint-print-server -f`
2. Verify printer: `lpstat -p`
3. Test Firebase: Check credentials and network
4. Review Firestore rules for printJobs collection


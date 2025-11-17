# Raspberry Pi Print Server - Deployment Checklist

Use this checklist to ensure a successful deployment.

## Pre-Deployment

### Hardware
- [ ] Raspberry Pi 4 (2GB+ RAM) ready
- [ ] 32GB+ SD card or SSD
- [ ] Ethernet cable for printer (or USB)
- [ ] WiFi/Ethernet for network connectivity
- [ ] Power supply (5V 3A recommended)
- [ ] Optional: Mini-UPS for reliability

### Software
- [ ] Raspberry Pi OS (64-bit) installed
- [ ] System updated: `sudo apt update && sudo apt upgrade`
- [ ] Network connectivity verified: `ping google.com`
- [ ] SSH access configured (if remote setup)

### Firebase
- [ ] Firebase project created
- [ ] Service account JSON downloaded
- [ ] Service account has Firestore read/write permissions
- [ ] Service account has Storage read permissions
- [ ] Firestore rules allow service account updates
- [ ] Storage bucket CORS configured (if needed)

### Printer
- [ ] Brother HL-L5210DN (or compatible) available
- [ ] Printer IP address known (if network printer)
- [ ] Printer supports PCL6 or PostScript
- [ ] Printer is on same network (if network printer)

## Installation

### System Setup
- [ ] CUPS installed: `sudo apt install -y cups cups-client`
- [ ] User added to lpadmin: `sudo usermod -a -G lpadmin $USER`
- [ ] CUPS service started: `sudo systemctl start cups`
- [ ] CUPS service enabled: `sudo systemctl enable cups`

### Printer Configuration
- [ ] Printer added to CUPS (web UI or command line)
- [ ] Printer name verified: `lpstat -p`
- [ ] Test print successful: `echo "Test" | lp -d Brother_HL-L5210DN`
- [ ] Printer shows as "idle" or "ready": `lpstat -p Brother_HL-L5210DN`

### Python Environment
- [ ] Python 3.8+ installed: `python3 --version`
- [ ] Dependencies installed: `pip3 install -r requirements.txt`
- [ ] Script is executable: `chmod +x print_server.py`

### Firebase Credentials
- [ ] Directory created: `sudo mkdir -p /etc/vprint`
- [ ] Credentials file placed: `/etc/vprint/firebase-credentials.json`
- [ ] Permissions set: `sudo chmod 600 /etc/vprint/firebase-credentials.json`
- [ ] Ownership set: `sudo chown root:root /etc/vprint/firebase-credentials.json`
- [ ] Credentials file validated (JSON format)

### Configuration
- [ ] Config file created: `cp config.env.example config.env`
- [ ] PRINTER_NAME set (matches CUPS printer name)
- [ ] KIOSK_ID set (unique identifier)
- [ ] FIREBASE_STORAGE_BUCKET set (e.g., `project-id.appspot.com`)
- [ ] Retry settings configured (if needed)
- [ ] Temp directory created: `mkdir -p /tmp/vprint`

## Testing

### Manual Test
- [ ] Print server starts: `export $(cat config.env | xargs) && python3 print_server.py`
- [ ] No errors in startup logs
- [ ] Printer availability check passes
- [ ] Firebase connection successful
- [ ] Firestore listener active

### Print Job Test
- [ ] Test print job created in Firestore with `status: 'ready'`
- [ ] Job has valid `documentUrl` (Firebase Storage)
- [ ] Job has `printSettings` configured
- [ ] Pi processes job (check logs)
- [ ] PDF downloads successfully
- [ ] Print job submitted to CUPS
- [ ] Document prints on physical printer
- [ ] Job status updates to `'completed'` in Firestore

### Error Handling Test
- [ ] Invalid job URL → Status updates to `'failed'`
- [ ] Printer offline → Error logged, retries attempted
- [ ] Network failure → Retries with backoff
- [ ] Multiple documents → All print successfully

## Service Installation

### Systemd Service
- [ ] Service file copied: `sudo cp vprint-print-server.service /etc/systemd/system/`
- [ ] Service file paths updated (WorkingDirectory, ExecStart)
- [ ] EnvironmentFile path correct in service file
- [ ] Systemd reloaded: `sudo systemctl daemon-reload`
- [ ] Service enabled: `sudo systemctl enable vprint-print-server`
- [ ] Service started: `sudo systemctl start vprint-print-server`
- [ ] Service status OK: `sudo systemctl status vprint-print-server`

### Logging
- [ ] Log directory created: `sudo mkdir -p /var/log/vprint`
- [ ] Log file writable: `sudo chown $USER:$USER /var/log/vprint`
- [ ] Logs visible in journal: `sudo journalctl -u vprint-print-server`
- [ ] Log rotation configured (optional)

## Production Readiness

### Security
- [ ] Firebase credentials secured (600 permissions)
- [ ] Service runs as non-root user
- [ ] Firewall configured (if applicable)
- [ ] SSH keys only (password auth disabled, optional)

### Monitoring
- [ ] Log monitoring setup (journalctl or log file)
- [ ] Printer status monitoring (lpstat)
- [ ] Network connectivity monitoring
- [ ] Alerting configured (optional)

### Backup & Recovery
- [ ] Config files backed up
- [ ] Firebase credentials backed up securely
- [ ] Recovery procedure documented
- [ ] Service restart procedure tested

### Documentation
- [ ] Kiosk ID documented
- [ ] Printer name documented
- [ ] Network configuration documented
- [ ] Contact information for support

## Integration

### Backend Integration
- [ ] Backend updated to call `PrintService.markJobReady()`
- [ ] Token validation flow updated
- [ ] Test end-to-end: User upload → Pay → Token → Print
- [ ] Multiple document support tested (if applicable)

### Firestore Rules
- [ ] Rules allow service account to read printJobs
- [ ] Rules allow service account to update printJobs
- [ ] Rules tested with service account

### Storage
- [ ] Storage CORS allows Pi's IP (if needed)
- [ ] Storage URLs accessible from Pi
- [ ] Test download: `curl -I <storage-url>`

## Post-Deployment

### First 24 Hours
- [ ] Monitor logs for errors: `sudo journalctl -u vprint-print-server -f`
- [ ] Verify print jobs processing successfully
- [ ] Check printer queue: `lpq`
- [ ] Monitor Firestore for status updates
- [ ] Test with real user print jobs

### First Week
- [ ] Review error logs
- [ ] Optimize retry settings if needed
- [ ] Verify all print jobs completing
- [ ] Check printer maintenance needs
- [ ] Document any issues and resolutions

### Ongoing
- [ ] Regular system updates: `sudo apt update && sudo apt upgrade`
- [ ] Monitor disk space: `df -h`
- [ ] Rotate logs if needed
- [ ] Check printer status regularly
- [ ] Review Firestore usage and costs

## Troubleshooting Reference

### Common Issues
- [ ] Printer not found → Check `lpstat -p` and CUPS config
- [ ] Firebase connection failed → Check credentials and network
- [ ] Jobs not processing → Check status, kiosk_id, and logs
- [ ] PDF download fails → Check Storage CORS and network
- [ ] Print fails → Check CUPS logs: `/var/log/cups/error_log`

### Support Resources
- [ ] README.md - Setup and configuration
- [ ] INTEGRATION_GUIDE.md - Backend integration
- [ ] QUICK_START.md - Quick reference
- [ ] IMPLEMENTATION_SUMMARY.md - Architecture overview

## Sign-Off

- [ ] All items checked
- [ ] Test print jobs successful
- [ ] Service running stable
- [ ] Documentation reviewed
- [ ] Team notified of deployment

**Deployed by:** _________________  
**Date:** _________________  
**Kiosk ID:** _________________  
**Printer Name:** _________________


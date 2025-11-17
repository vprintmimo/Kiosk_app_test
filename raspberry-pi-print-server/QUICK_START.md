# Raspberry Pi Print Server - Quick Start

Get your Raspberry Pi print server running in 15 minutes.

## Prerequisites

- Raspberry Pi 4 with Raspberry Pi OS (64-bit)
- Brother HL-L5210DN printer (or compatible)
- Network connectivity (WiFi/Ethernet)
- Firebase project with service account

## 5-Minute Setup

### 1. Install Dependencies

```bash
sudo apt update && sudo apt install -y cups cups-client python3-pip
sudo usermod -a -G lpadmin $USER
sudo systemctl start cups
```

### 2. Configure Printer

```bash
# Add printer (replace with your printer IP)
lpadmin -p Brother_HL-L5210DN -E -v ipp://192.168.1.50:631/ipp/print -m everywhere

# Test
echo "Test" | lp -d Brother_HL-L5210DN
```

### 3. Install Python Packages

```bash
cd raspberry-pi-print-server
pip3 install -r requirements.txt
```

### 4. Setup Firebase

```bash
# Download service account JSON from Firebase Console
# Place it at:
sudo mkdir -p /etc/vprint
sudo cp firebase-service-account.json /etc/vprint/firebase-credentials.json
sudo chmod 600 /etc/vprint/firebase-credentials.json
```

### 5. Configure

```bash
cp config.env.example config.env
nano config.env
```

Update:
- `PRINTER_NAME=Brother_HL-L5210DN` (check with `lpstat -p`)
- `KIOSK_ID=your-kiosk-id`
- `FIREBASE_STORAGE_BUCKET=your-project.appspot.com`

### 6. Test

```bash
chmod +x print_server.py
export $(cat config.env | xargs)
python3 print_server.py
```

You should see:
```
Printer 'Brother_HL-L5210DN' is available
Firebase initialized successfully
Firestore listener active. Waiting for print jobs...
```

## Install as Service

```bash
# Install service
sudo cp vprint-print-server.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable vprint-print-server
sudo systemctl start vprint-print-server

# Check status
sudo systemctl status vprint-print-server

# View logs
sudo journalctl -u vprint-print-server -f
```

## Test Print Job

1. Create a print job in Firestore:
```json
{
  "token": "123456",
  "status": "ready",
  "documentUrl": "https://storage.googleapis.com/.../test.pdf",
  "printSettings": {
    "copies": 1,
    "color": false,
    "duplex": false,
    "paperSize": "A4",
    "orientation": "portrait"
  }
}
```

2. Watch logs:
```bash
sudo journalctl -u vprint-print-server -f
```

3. Job should process and print automatically!

## Troubleshooting

**Printer not found:**
```bash
lpstat -p  # List printers
lpadmin -p Brother_HL-L5210DN -E -v ipp://printer-ip:631/ipp/print
```

**Firebase connection failed:**
- Check credentials: `sudo cat /etc/vprint/firebase-credentials.json`
- Verify service account has Firestore read/write access

**Jobs not processing:**
- Check job status is `'ready'` or `'pending'`
- Check logs: `sudo journalctl -u vprint-print-server -n 50`
- Verify kiosk_id matches (if specified in job)

## Next Steps

- See `README.md` for detailed documentation
- See `INTEGRATION_GUIDE.md` for backend integration
- See `IMPLEMENTATION_SUMMARY.md` for architecture overview

## Support

Check logs first:
```bash
sudo journalctl -u vprint-print-server -f
```

Common issues:
- Printer offline → Check `lpstat -p`
- Download fails → Check network and Firebase Storage CORS
- Print fails → Check CUPS: `lpq` and `/var/log/cups/error_log`


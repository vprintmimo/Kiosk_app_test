#!/bin/bash
# VisionPrintt Raspberry Pi Print Server Setup Script

set -e

echo "=========================================="
echo "VisionPrintt Print Server Setup"
echo "=========================================="

# Check if running as root
if [ "$EUID" -eq 0 ]; then 
   echo "Please do not run as root. Run as regular user (pi)."
   exit 1
fi

# Update system
echo "Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install dependencies
echo "Installing system dependencies..."
sudo apt install -y cups cups-client cups-bsd python3-pip

# Add user to lpadmin group
echo "Adding user to lpadmin group..."
sudo usermod -a -G lpadmin $USER

# Start CUPS
echo "Starting CUPS service..."
sudo systemctl start cups
sudo systemctl enable cups

# Install Python dependencies
echo "Installing Python dependencies..."
pip3 install -r requirements.txt

# Create directories
echo "Creating directories..."
sudo mkdir -p /etc/vprint
sudo mkdir -p /var/log/vprint
sudo chown $USER:$USER /var/log/vprint

# Setup Firebase credentials
if [ ! -f "/etc/vprint/firebase-credentials.json" ]; then
    echo ""
    echo "=========================================="
    echo "Firebase Credentials Setup"
    echo "=========================================="
    echo "Please provide the path to your Firebase service account JSON file:"
    read -p "Path to firebase-credentials.json: " cred_path
    
    if [ -f "$cred_path" ]; then
        sudo cp "$cred_path" /etc/vprint/firebase-credentials.json
        sudo chmod 600 /etc/vprint/firebase-credentials.json
        sudo chown root:root /etc/vprint/firebase-credentials.json
        echo "Firebase credentials installed."
    else
        echo "File not found. Please manually copy credentials to /etc/vprint/firebase-credentials.json"
    fi
else
    echo "Firebase credentials already exist."
fi

# Setup config file
if [ ! -f "config.env" ]; then
    echo "Creating config.env from example..."
    cp config.env.example config.env
    echo ""
    echo "=========================================="
    echo "Configuration"
    echo "=========================================="
    echo "Please edit config.env with your settings:"
    echo "  - PRINTER_NAME (check with: lpstat -p)"
    echo "  - KIOSK_ID (unique identifier)"
    echo "  - FIREBASE_STORAGE_BUCKET"
    echo ""
    read -p "Press Enter to continue after editing config.env..."
else
    echo "config.env already exists."
fi

# Make script executable
chmod +x print_server.py

# Install systemd service
echo "Installing systemd service..."
sudo cp vprint-print-server.service /etc/systemd/system/
sudo systemctl daemon-reload

echo ""
echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "1. Configure your printer in CUPS:"
echo "   - Open: http://localhost:631"
echo "   - Or use: lpadmin -p Brother_HL-L5210DN -E -v ipp://printer-ip:631/ipp/print"
echo ""
echo "2. Test printer:"
echo "   echo 'Test' | lp -d Brother_HL-L5210DN"
echo ""
echo "3. Test print server:"
echo "   export \$(cat config.env | xargs)"
echo "   python3 print_server.py"
echo ""
echo "4. Enable and start service:"
echo "   sudo systemctl enable vprint-print-server"
echo "   sudo systemctl start vprint-print-server"
echo "   sudo systemctl status vprint-print-server"
echo ""


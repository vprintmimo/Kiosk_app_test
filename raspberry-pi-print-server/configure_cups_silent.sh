#!/bin/bash
# CUPS Silent Direct Printing Configuration Script
# Run this script on your Raspberry Pi to configure CUPS for silent printing

set -e

echo "=========================================="
echo "CUPS Silent Direct Printing Setup"
echo "=========================================="
echo ""

# Check if running as root
if [ "$EUID" -eq 0 ]; then 
   echo "Please do not run as root. Run as regular user (pi)."
   exit 1
fi

# Get printer name
echo "Enter your printer name (or press Enter for default: Brother_HL-L5210DN):"
read -r PRINTER_NAME
PRINTER_NAME=${PRINTER_NAME:-Brother_HL-L5210DN}

echo ""
echo "Configuring printer: $PRINTER_NAME"
echo ""

# Check if printer exists
if ! lpstat -p "$PRINTER_NAME" &>/dev/null; then
    echo "WARNING: Printer '$PRINTER_NAME' not found!"
    echo "Available printers:"
    lpstat -p 2>/dev/null || echo "No printers found"
    echo ""
    echo "Please add the printer first via CUPS web interface:"
    echo "  http://printpi.local:631/"
    echo ""
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Step 1: Enable remote access to CUPS
echo "Step 1: Configuring CUPS for remote access..."
sudo cp /etc/cups/cupsd.conf /etc/cups/cupsd.conf.backup.$(date +%Y%m%d_%H%M%S)

# Check if already configured
if ! grep -q "Listen \*:631" /etc/cups/cupsd.conf; then
    # Backup and modify cupsd.conf
    sudo sed -i 's/^Listen localhost:631/Listen *:631/' /etc/cups/cupsd.conf
    
    # Add network access if not present
    if ! grep -q "Allow 192.168.0.0/16" /etc/cups/cupsd.conf; then
        sudo sed -i '/<Location \/>/a\  Allow 192.168.0.0/16' /etc/cups/cupsd.conf
        sudo sed -i '/<Location \/>/a\  Allow 10.0.0.0/8' /etc/cups/cupsd.conf
    fi
    
    if ! grep -q "Allow 192.168.0.0/16" /etc/cups/cupsd.conf | grep -q admin; then
        sudo sed -i '/<Location \/admin>/a\  Allow 192.168.0.0/16' /etc/cups/cupsd.conf
        sudo sed -i '/<Location \/admin>/a\  Allow 10.0.0.0/8' /etc/cups/cupsd.conf
    fi
    
    echo "✓ CUPS remote access configured"
else
    echo "✓ CUPS remote access already configured"
fi

# Step 2: Configure printer for silent printing
echo ""
echo "Step 2: Configuring printer for silent/direct printing..."

# Disable banner pages (silent printing)
sudo lpadmin -p "$PRINTER_NAME" -o job-sheets=none 2>/dev/null || echo "  Note: Could not set job-sheets (printer may not exist yet)"

# Set printer to accept jobs immediately
sudo lpadmin -p "$PRINTER_NAME" -o printer-op-policy=default 2>/dev/null || true
sudo lpadmin -p "$PRINTER_NAME" -o printer-error-policy=retry-job 2>/dev/null || true

# Enable printer
sudo lpadmin -p "$PRINTER_NAME" -E 2>/dev/null || true

# Set as default printer
sudo lpadmin -d "$PRINTER_NAME" 2>/dev/null || true

echo "✓ Printer configured for silent printing"

# Step 3: Configure CUPS for immediate printing
echo ""
echo "Step 3: Configuring CUPS for immediate printing..."

# Check if AutoStartPrinters is set
if ! grep -q "AutoStartPrinters Yes" /etc/cups/cupsd.conf; then
    echo "AutoStartPrinters Yes" | sudo tee -a /etc/cups/cupsd.conf > /dev/null
    echo "✓ Auto-start printers enabled"
else
    echo "✓ Auto-start printers already enabled"
fi

# Step 4: Restart CUPS
echo ""
echo "Step 4: Restarting CUPS service..."
sudo systemctl restart cups
sleep 2

# Check CUPS status
if sudo systemctl is-active --quiet cups; then
    echo "✓ CUPS service is running"
else
    echo "✗ WARNING: CUPS service may not be running properly"
    echo "  Check status: sudo systemctl status cups"
fi

# Step 5: Verify configuration
echo ""
echo "Step 5: Verifying configuration..."

# Check printer status
if lpstat -p "$PRINTER_NAME" &>/dev/null; then
    PRINTER_STATUS=$(lpstat -p "$PRINTER_NAME" | head -1)
    echo "✓ Printer status: $PRINTER_STATUS"
    
    # Check if banner pages are disabled
    if lpoptions -p "$PRINTER_NAME" 2>/dev/null | grep -q "job-sheets=none"; then
        echo "✓ Banner pages disabled (silent printing enabled)"
    else
        echo "  Note: Banner pages setting not verified (may need manual check)"
    fi
else
    echo "✗ Printer '$PRINTER_NAME' not found"
    echo "  Please add printer via CUPS web interface: http://printpi.local:631/"
fi

# Step 6: Test print
echo ""
echo "Step 6: Testing silent printing..."
echo "Sending test print job..."

TEST_OUTPUT=$(echo "CUPS Silent Print Test - $(date)" | lp -d "$PRINTER_NAME" -o job-sheets=none 2>&1)

if [ $? -eq 0 ]; then
    echo "✓ Test print job submitted successfully"
    echo "  Job ID: $(echo "$TEST_OUTPUT" | grep -o 'request id is [0-9]*' | grep -o '[0-9]*' || echo 'N/A')"
    echo ""
    echo "Check printer queue:"
    lpq -P "$PRINTER_NAME" 2>/dev/null || echo "  (Queue check failed)"
else
    echo "✗ Test print failed: $TEST_OUTPUT"
    echo "  Please check printer configuration"
fi

# Summary
echo ""
echo "=========================================="
echo "Configuration Summary"
echo "=========================================="
echo ""
echo "Printer Name: $PRINTER_NAME"
echo "CUPS Web Interface: http://printpi.local:631/"
echo "CUPS Web Interface (IP): http://$(hostname -I | awk '{print $1}'):631/"
echo ""
echo "Configuration complete!"
echo ""
echo "Next steps:"
echo "1. Access CUPS web interface to verify printer settings"
echo "2. Test printing: echo 'Test' | lp -d $PRINTER_NAME"
echo "3. Check printer options: lpoptions -p $PRINTER_NAME -l"
echo "4. View CUPS logs: sudo tail -f /var/log/cups/error_log"
echo ""
echo "For detailed configuration, see: CUPS_DIRECT_SILENT_PRINTING_SETUP.md"
echo ""














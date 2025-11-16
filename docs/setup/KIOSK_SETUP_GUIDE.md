# Kiosk Hardware & Software Setup Guide

Complete guide for setting up the physical kiosk and configuring the system for 24/7 operation.

## Hardware Requirements

### Minimum Specifications
- **Computer**: Intel i3 or equivalent, 4GB RAM, 128GB SSD
- **Display**: 21" touchscreen monitor (1920x1080)
- **Printer**: Network-capable printer (HP, Canon, Epson recommended)
- **Camera**: Built-in or USB webcam for QR scanning
- **Network**: Stable internet connection (Ethernet recommended)
- **UPS**: Uninterruptible power supply for printer and computer

### Recommended Setup
- **Computer**: Intel i5, 8GB RAM, 256GB SSD
- **Display**: 24" commercial-grade touchscreen
- **Printer**: High-speed laser printer with network support
- **Peripherals**: External USB hub, cable management
- **Enclosure**: Lockable kiosk enclosure for security

## Software Installation

### 1. Operating System Setup

#### Windows 10/11 Pro (Recommended)
```powershell
# Disable sleep mode
powercfg /change standby-timeout-ac 0
powercfg /change standby-timeout-dc 0
powercfg /change monitor-timeout-ac 30
powercfg /change monitor-timeout-dc 30

# Disable Windows updates during business hours
# Settings > Update & Security > Windows Update > Advanced options
```

#### Ubuntu/Linux
```bash
# Disable sleep and screen blanking
sudo systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target
gsettings set org.gnome.desktop.session idle-delay 0
```

### 2. Browser Setup

#### Microsoft Edge (Windows Recommended)
```powershell
# Install Edge if not present
winget install Microsoft.Edge

# Create kiosk mode shortcut
$url = "https://your-kiosk-domain.com"
$edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$arguments = "--kiosk $url --edge-kiosk-type=fullscreen --no-first-run --disable-session-crashed-bubble"

# Create shortcut on desktop
$WshShell = New-Object -comObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$Home\Desktop\Kiosk.lnk")
$Shortcut.TargetPath = $edgePath
$Shortcut.Arguments = $arguments
$Shortcut.Save()
```

#### Chrome (Cross-platform)
```bash
# Linux
google-chrome --kiosk --app=https://your-kiosk-domain.com

# Windows
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk --app=https://your-kiosk-domain.com
```

### 3. Auto-Start Configuration

#### Windows - Task Scheduler
1. Open Task Scheduler
2. Create Basic Task:
   - Name: "Kiosk Auto Start"
   - Trigger: At startup
   - Action: Start program
   - Program: `msedge.exe`
   - Arguments: `--kiosk https://your-kiosk-domain.com --edge-kiosk-type=fullscreen`

#### Linux - Systemd Service
```bash
# Create service file
sudo nano /etc/systemd/system/kiosk.service
```

```ini
[Unit]
Description=Kiosk Browser
After=network.target

[Service]
Type=simple
User=kioskuser
Environment=DISPLAY=:0
ExecStart=/usr/bin/chromium-browser --kiosk --app=https://your-kiosk-domain.com
Restart=always
RestartSec=10

[Install]
WantedBy=graphical.target
```

```bash
# Enable and start service
sudo systemctl enable kiosk.service
sudo systemctl start kiosk.service
```

## Printer Configuration

### Network Printer Setup

#### Windows
1. Open Settings > Devices > Printers & scanners
2. Click "Add a printer or scanner"
3. Select your network printer
4. Install drivers if prompted
5. Set as default printer
6. Test print

#### Linux
```bash
# Install CUPS
sudo apt-get install cups cups-client

# Add printer via web interface
# Navigate to http://localhost:631
# Administration > Add Printer
# Select your network printer
```

### Printer Permissions

For auto-printing without dialogs:

#### Windows
- Enable "Print Spooler" service
- Configure printer preferences:
  - Orientation: Portrait
  - Paper: A4
  - Quality: Standard
  - Color: Black & White (default)

#### Browser Permissions
Chrome/Edge:
1. Go to `chrome://settings/content/pdfDocuments`
2. Enable "Download PDF files instead of automatically opening them"
3. For auto-print, use print API (may require enterprise policy)

## Kiosk Lockdown Configuration

### Windows Kiosk Mode (Assigned Access)

```powershell
# Create kiosk user
$Password = Read-Host -AsSecureString
New-LocalUser "KioskUser" -Password $Password -FullName "Kiosk User"

# Set up assigned access (requires Windows 10/11 Pro)
# Settings > Accounts > Other users > Set up assigned access
# Select KioskUser and Edge browser
```

### Linux Kiosk Mode

```bash
# Create kiosk user
sudo adduser kioskuser --disabled-password

# Install minimal desktop environment
sudo apt-get install openbox

# Configure auto-login
sudo nano /etc/lightdm/lightdm.conf
```

Add:
```ini
[Seat:*]
autologin-user=kioskuser
autologin-user-timeout=0
user-session=openbox
```

Create autostart:
```bash
mkdir -p /home/kioskuser/.config/openbox
nano /home/kioskuser/.config/openbox/autostart
```

Add:
```bash
#!/bin/bash
xset -dpms
xset s off
chromium-browser --kiosk --app=https://your-kiosk-domain.com &
```

## Security Measures

### Physical Security
- Lock computer in secure enclosure
- Disable USB ports (except necessary ones)
- Cable lock for all peripherals
- Secure printer access
- Camera positioning for surveillance

### Software Security
- Disable right-click and developer tools
- Block access to system settings
- Firewall configuration
- Automatic updates
- Remote monitoring

### Browser Security Settings

```javascript
// Disable context menu (add to your app)
window.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

// Disable keyboard shortcuts
window.addEventListener('keydown', (e) => {
  // Disable F11, Ctrl+Shift+I, etc.
  if (e.key === 'F11' || 
      (e.ctrlKey && e.shiftKey && e.key === 'I')) {
    e.preventDefault();
  }
});
```

## Network Configuration

### Static IP Assignment
Assign static IP to kiosk for easy management:

```bash
# Windows (PowerShell)
New-NetIPAddress -InterfaceAlias "Ethernet" -IPAddress 192.168.1.100 -PrefixLength 24 -DefaultGateway 192.168.1.1
Set-DnsClientServerAddress -InterfaceAlias "Ethernet" -ServerAddresses 8.8.8.8,8.8.4.4

# Linux
sudo nano /etc/netplan/01-network.yaml
```

```yaml
network:
  version: 2
  ethernets:
    eth0:
      addresses: [192.168.1.100/24]
      gateway4: 192.168.1.1
      nameservers:
        addresses: [8.8.8.8, 8.8.4.4]
```

### Firewall Rules
Only allow necessary connections:
- Port 443 (HTTPS)
- Port 80 (HTTP redirect)
- Printer network port (usually 9100)

## Monitoring & Maintenance

### Remote Access Setup

#### Windows - TeamViewer/AnyDesk
1. Install remote access software
2. Configure unattended access
3. Set password
4. Test connection

#### Linux - SSH
```bash
sudo apt-get install openssh-server
sudo systemctl enable ssh
sudo systemctl start ssh
```

### Health Check Script

Create a monitoring script:

```bash
#!/bin/bash
# health-check.sh

# Check internet connection
if ping -c 1 google.com &> /dev/null; then
    echo "Internet: OK"
else
    echo "Internet: FAILED"
    # Restart network service
    sudo systemctl restart NetworkManager
fi

# Check browser process
if pgrep -x "msedge" > /dev/null; then
    echo "Browser: Running"
else
    echo "Browser: Not running - Restarting"
    # Restart browser
    /path/to/kiosk/start/script.sh
fi

# Check printer status
lpstat -p | grep idle
```

Add to crontab:
```bash
*/5 * * * * /home/kioskuser/health-check.sh >> /var/log/kiosk-health.log
```

### Automatic Reboot

Schedule daily reboot during off-hours:

```bash
# Linux crontab
0 3 * * * /sbin/shutdown -r now

# Windows Task Scheduler
shutdown /r /t 0
```

## Troubleshooting

### Issue: Touchscreen not responding
**Solution:**
```bash
# Calibrate touchscreen (Linux)
xinput_calibrator

# Windows: Device Manager > Human Interface Devices > Reinstall drivers
```

### Issue: Printer not found
**Solution:**
1. Check network connection
2. Ping printer IP
3. Reinstall printer drivers
4. Check firewall settings

### Issue: Camera access denied
**Solution:**
- Check browser permissions
- Ensure HTTPS connection
- Update camera drivers
- Test camera with other apps

### Issue: Browser crashes
**Solution:**
- Clear browser cache
- Update browser
- Check RAM usage
- Review error logs

### Issue: Slow performance
**Solution:**
- Clear temporary files
- Check for updates
- Monitor CPU/RAM usage
- Restart kiosk

## Maintenance Schedule

### Daily
- [ ] Visual inspection (check if operational)
- [ ] Test print functionality
- [ ] Check paper and toner levels

### Weekly
- [ ] Clean touchscreen
- [ ] Review error logs
- [ ] Test backup systems
- [ ] Verify remote access

### Monthly
- [ ] Update software/firmware
- [ ] Clean printer (internal)
- [ ] Check all connections
- [ ] Review analytics/usage stats
- [ ] Test emergency procedures

### Quarterly
- [ ] Full system backup
- [ ] Hardware inspection
- [ ] Security audit
- [ ] Performance review
- [ ] User feedback analysis

### Annually
- [ ] Replace worn components
- [ ] Upgrade software/OS
- [ ] Comprehensive security review
- [ ] Disaster recovery test

## Emergency Contacts

Create a contact sheet:

```
System Administrator: _______________
Printer Technician: _______________
Network Support: _______________
Building Security: _______________
Emergency: _______________
```

## Support Resources

- Hardware Manual: [Link]
- Printer Documentation: [Link]
- Software Repository: [GitHub URL]
- Firebase Console: https://console.firebase.google.com
- Remote Access: [TeamViewer/AnyDesk link]

---

**Document Version:** 1.0  
**Last Updated:** [Date]  
**Maintained By:** IT Department


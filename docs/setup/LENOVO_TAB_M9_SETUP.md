# Lenovo Tab M9 Setup Guide for VPrint Kiosk

Complete guide for setting up the Lenovo Tab M9 tablet as a dedicated printing kiosk.

## Lenovo Tab M9 Specifications

**Model:** Lenovo Tab M9  
**OS:** Android 12 (or later)  
**Display:** 9" IPS touchscreen (1340x800)  
**RAM:** 4GB  
**Storage:** 64GB (expandable)  
**Camera:** 8MP rear, 2MP front  
**Battery:** 5100 mAh  
**Connectivity:** WiFi 802.11 a/b/g/n/ac, Bluetooth 5.0

## Initial Tablet Setup

### 1. Unbox and Power On

```
1. Remove tablet from packaging
2. Charge to 100% before first use
3. Power on (hold power button)
4. Follow initial setup wizard:
   - Select language (English)
   - Connect to WiFi
   - Skip Google account (add later)
   - Decline optional features
   - Set up PIN/password for security
```

### 2. Update System

```
Settings → System → System update
- Check for updates
- Install all available updates
- Restart tablet
- Repeat until fully updated
```

### 3. Configure Basic Settings

**Display Settings:**
```
Settings → Display:
- Brightness: 80% (or comfortable level)
- Adaptive brightness: Off
- Screen timeout: 10 minutes (will be overridden by kiosk app)
- Auto-rotate screen: Off (lock to landscape/portrait as needed)
```

**Sound Settings:**
```
Settings → Sound:
- Notification volume: Medium
- Touch sounds: On (for user feedback)
- Screen lock sound: Off
```

**Security:**
```
Settings → Security:
- Screen lock: PIN or Password
- Make pattern visible: Off
- Power button instantly locks: On
```

## Network Configuration

### 1. Connect to WiFi

```
Settings → Network & Internet → Wi-Fi:
1. Enable Wi-Fi
2. Select your network
3. Enter password
4. Connect
5. Verify connection (open Chrome, test browsing)
```

### 2. Set Static IP (Recommended)

```
Settings → Network & Internet → Wi-Fi → [Your Network]:
1. Tap network name
2. Tap "Advanced" or gear icon
3. IP settings: Static
4. Enter:
   - IP address: 192.168.1.51 (example, use available IP)
   - Gateway: 192.168.1.1 (your router IP)
   - Network prefix length: 24
   - DNS 1: 8.8.8.8
   - DNS 2: 8.8.4.4
5. Save
6. Reconnect to network
```

### 3. Keep WiFi Always On

```
Settings → Network & Internet → Wi-Fi → Wi-Fi preferences:
- Turn on Wi-Fi automatically: On
- Keep Wi-Fi on during sleep: Always
- Wi-Fi scan: On (for better connectivity)
```

## Install Required Apps

### 1. Update Google Chrome

```
1. Open Google Play Store
2. Search: "Chrome"
3. Update to latest version
4. Open Chrome
5. Accept terms
6. Skip sign-in (or sign in with kiosk Google account)
```

### 2. Install Brother Print Service

```
1. Play Store → Search: "Brother iPrint&Scan"
2. Install app
3. Open app
4. Grant permissions (storage, network)
5. Let it discover printers
6. Select your Brother HL-L5210DN
7. Test print

Also install:
1. Play Store → "Brother Print Service Plugin"
2. Install
3. Settings → Connected devices → Printing
4. Enable "Brother Print Service Plugin"
```

### 3. Install Kiosk Browser (Recommended)

```
1. Play Store → Search: "Fully Kiosk Browser"
2. Install (Free version is sufficient, Premium has more features)
3. Open Fully
4. Grant all requested permissions
5. Configure (see Kiosk Mode section below)
```

### 4. Install Remote Management (Optional)

```
For remote access/troubleshooting:
1. Play Store → "TeamViewer QuickSupport"
2. Install
3. Open and note Device ID
4. Keep app running in background
```

## Browser Setup

### Configure Chrome

```
Chrome → Settings:

Privacy and security:
- Safe Browsing: Standard protection
- "Do Not Track": Off
- Allow cookies: On

Site settings:
- JavaScript: Allowed
- Camera: Allowed
- Microphone: Ask first
- Location: Blocked (not needed)
- Pop-ups: Allowed (for print dialog)
- Automatic downloads: Allowed

Advanced → Site settings:
- PDFs: Download PDFs (don't open in Chrome)
```

### Set Homepage

```
Chrome → Settings:
- On startup: Open specific page
- Add: https://your-kiosk-url.com
```

### Enable Flags (Optional)

```
Chrome address bar: chrome://flags

Enable:
- #enable-web-bluetooth
- #enable-experimental-web-platform-features
- #enable-print-preview

Restart Chrome
```

## Kiosk Mode Configuration

### Method 1: Fully Kiosk Browser (Recommended)

**Initial Setup:**
```
1. Open Fully Kiosk Browser
2. Tap ⚙️ (Settings) at top
3. Enter settings password (create one)

Web Content Settings:
- Start URL: https://your-kiosk-url.com
- Show address bar: No
- Enable JavaScript: Yes
- Enable cookies: Yes
```

**Kiosk Mode Settings:**
```
Kiosk Mode (Locking):
- Enable Kiosk Mode: Yes
- Enable Fully on boot: Yes
- Screen Orientation: Landscape (or Portrait)
- Prevent status bar: Yes
- Hide navigation bar: Yes
- Hide system bar: Yes
- Lock settings: Yes
- Password: [Set strong password]

Screen Saver:
- Enable screensaver: Yes
- Screensaver URL: (use app's idle screen)
- Timer: 60 seconds
```

**Advanced Settings:**
```
Keep Screen On:
- Screen On: Yes
- Prevent Sleep: Yes
- Keep Awake: Yes

Reload on Error:
- Auto-reload: Yes
- Reload on error: Yes
- Reload interval: 3600 seconds

Motion Detection:
- Enable: Yes (wakes from screensaver on movement)
- Sensitivity: Medium

Remote Administration:
- Enable: Yes
- Set password
- Note remote URL
```

### Method 2: Chrome Screen Pinning

```
1. Enable Developer Options:
   Settings → About tablet → Tap "Build number" 7 times

2. Enable Screen Pinning:
   Settings → Security → Advanced → Screen pinning → On

3. Pin Chrome:
   - Open Chrome with kiosk URL
   - Tap Overview (Recent apps button)
   - Tap Chrome icon at top
   - Tap "Pin"
   
4. To unpin: Hold Back + Overview buttons
```

### Method 3: Native Android Kiosk Mode

```
For enterprise/dedicated device:
1. Factory reset tablet
2. During setup, tap screen 6 times when on WiFi screen
3. Enter QR code for provisioning
4. Set up as single-app kiosk
5. Select Chrome
```

## Printer Connection

### Connect to Brother HL-L5210DN

**Via Brother iPrint&Scan:**
```
1. Ensure tablet and printer on same WiFi
2. Open Brother iPrint&Scan app
3. Tap "Select Printer"
4. Tap "Search"
5. Select "HL-L5210DN"
6. Tap "Test Print"
7. Verify print output
```

**Via System Printing:**
```
1. Settings → Connected devices → Connection preferences
2. Tap "Printing"
3. Tap "Brother Print Service Plugin"
4. Enable the service
5. Wait for printer discovery
6. Select Brother HL-L5210DN
7. Set as default
```

**Test from Chrome:**
```
1. Open Chrome
2. Load any webpage
3. Menu → Print
4. Select Brother HL-L5210DN
5. Print
```

## Performance Optimization

### Battery Settings

```
Settings → Battery:
- Battery Saver: Off
- Adaptive Battery: Off
- Battery optimization:
  - Find Chrome / Fully Kiosk
  - Set to "Don't optimize"
  - Find Brother iPrint&Scan
  - Set to "Don't optimize"

Always keep tablet plugged in for 24/7 operation
```

### Storage Management

```
Settings → Storage:
- Free up space regularly
- Keep at least 5GB free
- Clear cache weekly:
  - Settings → Apps → Chrome → Storage → Clear cache
  - Same for Fully Kiosk
```

### Memory Management

```
Settings → Apps:
- Disable unused apps:
  - Gmail (if not needed)
  - YouTube
  - Other pre-installed apps
  
Keep essential apps only:
- Chrome / Fully Kiosk
- Brother iPrint&Scan
- Brother Print Service
- TeamViewer (if using)
```

### Network Optimization

```
Settings → Network & Internet:
- Mobile data: Off (WiFi only)
- Data Saver: Off
- Wi-Fi calling: Off
- Hotspot: Off

Keep only WiFi enabled
```

## Security Configuration

### Lock Down Settings

```
Settings → Security:
- Screen lock: PIN/Password (strong)
- Lock screen notifications: Hide sensitive content
- Smart Lock: Off

Settings → Apps:
- Special app access → Device admin apps
  - Only allow Fully Kiosk (if using)
  
Settings → System → Developer options:
- USB debugging: Off (or On only if needed for remote management)
- Stay awake: On (keeps screen on while charging)
```

### Disable Unnecessary Features

```
Settings:
- Bluetooth: Off (unless needed)
- Location: Off
- NFC: Off (if available)
- Cast: Off

Settings → Apps → Permissions:
- Review and restrict app permissions
- Only allow necessary permissions
```

## Physical Setup

### Mounting Options

**Desktop Stand:**
```
- Adjustable tablet stand
- Angle: 60-75 degrees
- Anti-slip base
- Cable management
```

**Wall Mount:**
```
- VESA mount adapter (if available)
- Secure mounting plate
- Height: 1.2-1.5 meters
- Tilt: Slight downward angle
```

**Enclosure:**
```
- Lockable tablet enclosure
- Ventilation holes
- Access for charging port
- Camera opening (for QR scanning)
```

### Placement Considerations

```
✓ Near printer (for easy maintenance)
✓ Good lighting (for QR scanning)
✓ Near power outlet
✓ Accessible height for users
✓ Away from direct sunlight (screen visibility)
✓ Secure from theft/damage
```

## Maintenance Schedule

### Daily
- [ ] Visual check (is it working?)
- [ ] Check WiFi connection
- [ ] Test print one page
- [ ] Check battery/power

### Weekly
- [ ] Clear Chrome cache
- [ ] Restart Chrome/Fully app
- [ ] Clean screen (microfiber cloth)
- [ ] Check storage space

### Monthly
- [ ] Restart tablet
- [ ] Update Chrome
- [ ] Update Brother app
- [ ] Check for Android system updates
- [ ] Review activity logs

### Quarterly
- [ ] Full factory reset (if issues persist)
- [ ] Deep clean tablet
- [ ] Check physical mounting
- [ ] Review and optimize settings

## Troubleshooting

### Tablet Won't Turn On
```
- Hold power button 10 seconds (force restart)
- Check charging cable
- Try different power outlet
- Check for water damage
```

### WiFi Keeps Disconnecting
```
- Forget and reconnect to network
- Restart router
- Check WiFi signal strength
- Move tablet closer to router
- Set static IP
```

### Printer Not Found
```
- Verify WiFi connection
- Open Brother iPrint&Scan
- Rescan for printers
- Check printer is powered on
- Restart Brother Print Service
```

### App Crashes
```
- Clear app cache
- Clear app data
- Uninstall and reinstall
- Check available storage
- Restart tablet
```

### Touchscreen Not Responsive
```
- Clean screen
- Restart tablet
- Check for screen protector issues
- Calibrate touch (if option available)
```

### Camera Not Working (QR Scanner)
```
- Check camera permission in Chrome
- Clean camera lens
- Test camera in another app
- Restart Chrome
- Restart tablet
```

## Remote Management

### Via TeamViewer

```
1. Install TeamViewer QuickSupport on tablet
2. Open app → Note ID
3. On admin device:
   - Install TeamViewer
   - Connect using tablet ID
   - Full remote control
```

### Via ADB (Advanced)

```
# Enable USB debugging on tablet
# Connect via USB once, then:

adb tcpip 5555
adb connect TABLET_IP:5555

# Now manage remotely:
adb shell
adb logcat  # View logs
adb install app.apk  # Install apps
adb reboot  # Restart
```

### Via Fully Kiosk Remote Admin

```
If using Fully Kiosk Browser:
1. Enable Remote Administration in settings
2. Access via: http://TABLET_IP:2323
3. Login with password
4. Remote control via web interface
```

## Emergency Procedures

### Exit Kiosk Mode (Fully)
```
1. Tap screen with 5 fingers simultaneously
2. Enter settings password
3. Exit kiosk mode
```

### Exit Screen Pinning (Chrome)
```
Hold Back + Overview buttons together
```

### Factory Reset
```
Settings → System → Reset options → Erase all data
(Warning: This will erase everything!)
```

### Safe Mode Boot
```
1. Power off tablet
2. Power on
3. When logo appears, hold Volume Down
4. Release when "Safe mode" appears
5. Troubleshoot issues
6. Restart normally
```

## Best Practices

### Security
- Use strong PIN/password
- Disable unnecessary features
- Keep system updated
- Regular security audits
- Physical security (enclosure/mount)

### Performance
- Keep tablet plugged in
- Clear cache regularly
- Monitor storage space
- Disable unused apps
- Restart weekly

### Reliability
- UPS backup power
- Stable WiFi connection
- Remote monitoring enabled
- Regular maintenance
- Backup configuration

## Support Resources

- **Lenovo Support:** https://support.lenovo.com
- **Brother Printer Support:** https://support.brother.com
- **Fully Kiosk Documentation:** https://www.fully-kiosk.com
- **Android Documentation:** https://source.android.com

---

**Ready to Go!** Your Lenovo Tab M9 is now configured as a dedicated printing kiosk.

**Next Step:** Load your kiosk URL and test all features!


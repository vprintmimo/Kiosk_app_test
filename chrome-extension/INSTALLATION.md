# Chrome Extension Installation Guide

## Quick Start

### For Development/Testing

1. **Open Chrome Extensions Page**
   - Open Chrome browser
   - Go to `chrome://extensions/`
   - Or: Menu (⋮) → Extensions → Manage extensions

2. **Enable Developer Mode**
   - Toggle "Developer mode" switch in top-right corner

3. **Load Extension**
   - Click "Load unpacked" button
   - Select the `chrome-extension` folder
   - Extension will appear in your extensions list

4. **Verify Installation**
   - Extension icon should appear in Chrome toolbar
   - Click icon to open popup (should show printer management)
   - Check console for any errors

### For Android Tablet (Kiosk Mode)

1. **Enable Developer Mode on Android**
   - Settings → About tablet → Tap "Build number" 7 times
   - Go back → Developer options → Enable "USB debugging"

2. **Connect to Computer**
   - Connect tablet via USB
   - Allow USB debugging on tablet

3. **Load Extension via ADB** (Advanced)
   ```bash
   # Install Chrome extension on Android
   adb push chrome-extension /sdcard/
   # Then load via Chrome on Android
   ```

4. **Alternative: Chrome Web Store** (Recommended for Production)
   - Package extension as `.crx` or `.zip`
   - Upload to Chrome Web Store
   - Install from store on Android tablet

## Verification

### Check Extension is Working

1. **Open your web app** (e.g., `http://localhost:3000`)

2. **Open Browser Console** (F12)

3. **Check for Extension API**
   ```javascript
   // In console, type:
   window.VPrintExtension
   // Should return object with methods
   ```

4. **Test Print Function**
   ```javascript
   // In console:
   window.VPrintExtension.getPrinters()
   // Should return list of printers
   ```

### Check Extension Popup

1. Click extension icon in Chrome toolbar
2. Should show:
   - Printer status
   - List of available printers
   - Refresh button

## Troubleshooting

### Extension Not Loading

- **Error: "Manifest file is missing or unreadable"**
  - Check `manifest.json` exists and is valid JSON
  - Verify file path is correct

- **Error: "Could not load extension"**
  - Check all required files exist
  - Verify permissions in manifest.json
  - Check for syntax errors in JS files

### Extension Not Detected by Web App

- **Check Content Script**
  - Open DevTools → Console
  - Look for "VPrintExtensionReady" event
  - Check for errors in content script

- **Check Host Permissions**
  - Verify your domain is in `host_permissions` in manifest.json
  - For localhost: `"http://localhost:*/*"`

- **Reload Extension**
  - Go to `chrome://extensions/`
  - Click reload icon on extension card

### Print Not Working

- **Check Printer Permissions**
  - Chrome Settings → Privacy and security → Site settings → Additional permissions → Printing
  - Ensure printing is allowed

- **Check Printer Connection**
  - Open extension popup
  - Verify printer is listed and connected
  - Check printer status

- **Check Console Errors**
  - Open DevTools → Console
  - Look for error messages
  - Check background script logs

## Production Deployment

### Option 1: Chrome Web Store (Recommended)

1. **Package Extension**
   ```bash
   cd chrome-extension
   zip -r ../vprint-kiosk-extension.zip . -x "*.git*" "*.md" "node_modules/*"
   ```

2. **Create Developer Account**
   - Go to https://chrome.google.com/webstore/devconsole
   - Pay one-time $5 registration fee

3. **Upload Extension**
   - Click "New Item"
   - Upload zip file
   - Fill in store listing details
   - Submit for review

4. **Install from Store**
   - Users can install from Chrome Web Store
   - Automatic updates

### Option 2: Enterprise Policy (For Organizations)

1. **Package as .crx**
   ```bash
   # Use Chrome to create .crx file
   # Or use crxmake tool
   ```

2. **Deploy via Group Policy**
   - Configure Chrome Enterprise policies
   - Force install extension
   - Works for managed devices

### Option 3: Manual Distribution

1. **Package Extension**
   - Create zip file
   - Distribute to users

2. **Users Install Manually**
   - Extract zip
   - Load unpacked in Chrome
   - Works for small deployments

## Android-Specific Notes

### Chrome on Android Limitations

- Some Chrome APIs may have limited support
- Test thoroughly on Android devices
- Consider Android-specific workarounds

### Kiosk Mode Setup

1. **Enable Kiosk Mode**
   - Use Chrome Enterprise policies
   - Or use Android Kiosk apps

2. **Lock Down Browser**
   - Disable address bar
   - Disable navigation
   - Auto-start extension

3. **Network Printer Setup**
   - Ensure printer is on same network
   - Use network printer IP address
   - Test printer discovery

## Support

For issues or questions:
1. Check console logs
2. Check extension popup for errors
3. Verify printer connection
4. Test with different browsers/devices







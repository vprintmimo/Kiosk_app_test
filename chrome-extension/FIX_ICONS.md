# Fix Missing Icons Error

## Problem
You're getting this error:
```
Could not load icon 'icons/icon16.png' specified in 'icons'.
Could not load manifest.
```

This means the icon PNG files are missing from the `icons` folder.

## Quick Fix - Option 1: Use HTML Generator (Easiest)

1. **Open the HTML file:**
   - Double-click `create-icons-simple.html` in your browser
   - It will open in Chrome/Firefox

2. **Download the icons:**
   - Click each "Download" button (for 16x16, 48x48, 128x128)
   - Save them to: `chrome-extension/icons/` folder
   - Make sure they're named exactly:
     - `icon16.png`
     - `icon48.png`
     - `icon128.png`

3. **Reload extension:**
   - Go to `chrome://extensions/`
   - Click reload icon on your extension

## Quick Fix - Option 2: Use Python Script

1. **Install Pillow (if not installed):**
   ```bash
   pip install Pillow
   ```

2. **Run the script:**
   ```bash
   cd chrome-extension
   python create-icons.py
   ```

3. **Icons will be created automatically in `icons` folder**

4. **Reload extension in Chrome**

## Quick Fix - Option 3: Download from Internet

1. **Download printer icons:**
   - Go to https://www.flaticon.com/search?word=printer
   - Download a printer icon
   - Or use https://icons8.com/icons/set/printer

2. **Resize to required sizes:**
   - 16x16 pixels → Save as `icon16.png`
   - 48x48 pixels → Save as `icon48.png`
   - 128x128 pixels → Save as `icon128.png`

3. **Save to:**
   ```
   chrome-extension/icons/icon16.png
   chrome-extension/icons/icon48.png
   chrome-extension/icons/icon128.png
   ```

4. **Reload extension**

## Quick Fix - Option 4: Temporarily Remove Icons (For Testing Only)

**⚠️ This is only for testing - Chrome may still require icons**

1. **Edit `manifest.json`:**
   - Comment out or remove the `icons` section
   - Comment out the `default_icon` in `action`

2. **Modified manifest.json:**
   ```json
   {
     "manifest_version": 3,
     "name": "VPrint Kiosk Auto-Print",
     "version": "1.0.0",
     "description": "Automated printing for VPrint Kiosk",
     "permissions": [...],
     "action": {
       "default_popup": "popup.html"
       // Remove default_icon temporarily
     }
     // Remove icons section temporarily
   }
   ```

3. **Reload extension**

**Note:** This may not work as Chrome usually requires icons. Use Option 1, 2, or 3 instead.

## Recommended Solution

**Use Option 1 (HTML Generator)** - It's the easiest and creates proper icons automatically!

## Verification

After creating icons, verify:

1. **Check files exist:**
   ```
   chrome-extension/icons/icon16.png  ✅
   chrome-extension/icons/icon48.png  ✅
   chrome-extension/icons/icon128.png ✅
   ```

2. **Reload extension:**
   - Go to `chrome://extensions/`
   - Click reload icon on extension
   - Should load without errors!

3. **Check extension icon:**
   - Extension icon should appear in Chrome toolbar
   - Should show printer icon


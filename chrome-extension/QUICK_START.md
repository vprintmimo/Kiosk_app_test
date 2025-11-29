# Quick Start: Load Chrome Extension

## Step-by-Step Instructions

### Step 1: Open Chrome Extensions Page

**Method 1: Direct URL**
1. Open Chrome browser
2. Type in address bar: `chrome://extensions/`
3. Press Enter

**Method 2: Menu**
1. Click the three dots (⋮) in top-right corner
2. Go to: **More tools** → **Extensions**

**Method 3: Keyboard Shortcut**
- Press `Ctrl+Shift+E` (Windows/Linux)
- Press `Cmd+Shift+E` (Mac)

### Step 2: Enable Developer Mode

1. Look at the **top-right corner** of the extensions page
2. Find the toggle switch labeled **"Developer mode"**
3. **Turn it ON** (toggle to the right)
4. You should see new buttons appear: "Load unpacked", "Pack extension", etc.

### Step 3: Load the Extension

1. Click the **"Load unpacked"** button (appears after enabling Developer mode)
2. A file browser window will open
3. Navigate to your project folder:
   ```
   F:\vprint\website\printing kiosk lockdown\chrome-extension
   ```
4. **Select the `chrome-extension` folder** (not the zip file!)
5. Click **"Select Folder"** or **"Open"**

### Step 4: Verify Installation

After loading, you should see:
- ✅ Extension card appears in the list
- ✅ Extension name: "VPrint Kiosk Auto-Print"
- ✅ Extension icon appears in Chrome toolbar (top-right)
- ✅ No errors shown

### Step 5: Test the Extension

1. **Click the extension icon** in Chrome toolbar
2. You should see a popup with:
   - Printer status
   - List of available printers
   - Refresh button

3. **Open your web app** (e.g., `http://localhost:3000`)
4. **Open Browser Console** (Press F12)
5. **Type in console:**
   ```javascript
   window.VPrintExtension
   ```
6. **Should return:** An object with methods (not `undefined`)

## Troubleshooting

### ❌ Error: "Manifest file is missing or unreadable"

**Solution:**
- Make sure you selected the **folder**, not a file
- Verify `manifest.json` exists in the folder
- Check the folder path is correct

### ❌ Error: "Could not load extension"

**Solution:**
- Check all required files exist:
  - `manifest.json`
  - `background.js`
  - `content.js`
  - `popup.html`
  - `popup.js`
- Check for syntax errors in files
- Look at the error message for details

### ❌ Extension icon not showing

**Solution:**
- Check if extension is enabled (toggle switch should be ON)
- Click the puzzle piece icon (🧩) in Chrome toolbar
- Pin the extension to toolbar

### ❌ Extension not detected by web app

**Solution:**
1. **Reload your web page** (F5 or Ctrl+R)
2. **Check console for errors** (F12 → Console tab)
3. **Verify extension is enabled:**
   - Go to `chrome://extensions/`
   - Make sure toggle is ON for your extension
4. **Check host permissions:**
   - Click "Details" on extension card
   - Verify your website URL is allowed

## Visual Guide

```
Chrome Browser
├── Address Bar: chrome://extensions/
├── Top Right Corner:
│   └── [Developer mode] ← Toggle ON
│
└── Extensions Page:
    ├── [Load unpacked] ← Click this
    │   └── Select: chrome-extension folder
    │
    └── Extension Card:
        ├── Name: VPrint Kiosk Auto-Print
        ├── Toggle: ON
        └── Details → Check permissions
```

## After Installation

Once loaded, the extension will:
- ✅ Automatically inject API into web pages
- ✅ Work with your existing print code
- ✅ Enable silent printing (no dialog)
- ✅ Manage printer connections

## Reload Extension (After Making Changes)

1. Go to `chrome://extensions/`
2. Find your extension
3. Click the **reload icon** (🔄) on the extension card
4. Reload your web page

## Remove Extension

1. Go to `chrome://extensions/`
2. Find your extension
3. Click **"Remove"** button
4. Confirm removal

---

**That's it!** Your extension is now loaded and ready to use. 🎉







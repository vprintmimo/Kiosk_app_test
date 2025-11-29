# VPrint Kiosk Auto-Print Chrome Extension

Chrome extension for automated printing in VPrint Kiosk mode. Enables silent printing without dialog popups and manages printer connections.

## Features

- ✅ **Silent Printing** - No print dialog popup
- ✅ **Printer Management** - View and select printers
- ✅ **Auto-Print** - Automatically prints with user settings
- ✅ **Printer Status** - Real-time printer connection monitoring
- ✅ **Android Compatible** - Works on Android Chrome browsers

## Installation

### For Development

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `chrome-extension` folder
5. Extension will be installed and ready to use

### For Production

1. Package the extension:
   ```bash
   cd chrome-extension
   zip -r ../vprint-kiosk-extension.zip . -x "*.git*" "*.md"
   ```

2. Upload to Chrome Web Store (or distribute manually)

## Permissions

- `printing` - Access to Chrome Printing API
- `printerProvider` - Manage printer connections
- `storage` - Save printer preferences
- `tabs` - Communicate with web pages
- `activeTab` - Access current tab

## Usage

### In Your Web App

The extension injects a `window.VPrintExtension` API:

```javascript
// Check if extension is available
if (window.VPrintExtension && window.VPrintExtension.available) {
  // Print document
  const result = await window.VPrintExtension.print(
    documentUrl,
    documentName,
    {
      copies: 1,
      orientation: 'landscape',
      color: false,
      duplex: false,
      paperSize: 'A4'
    }
  );
  
  if (result.success) {
    console.log('Print job submitted:', result.result);
  }
}

// Get available printers
const printers = await window.VPrintExtension.getPrinters();

// Set default printer
await window.VPrintExtension.setDefaultPrinter(printerId);

// Check printer status
const status = await window.VPrintExtension.getPrinterStatus();
```

### Integration with PrintService

Update `lib/printService.ts` to use extension when available:

```typescript
static async silentDirectPrint(job: PrintJob, documentUrl: string) {
  // Check if extension is available
  if (typeof window !== 'undefined' && (window as any).VPrintExtension?.available) {
    const result = await (window as any).VPrintExtension.print(
      documentUrl,
      job.documentName,
      job.printSettings
    );
    
    if (result.success) {
      return { success: true, method: 'extension-print' };
    }
  }
  
  // Fallback to existing method
  // ... existing code
}
```

## Printer Management

Click the extension icon to:
- View available printers
- Set default printer
- Check printer connection status
- Refresh printer list

## API Reference

### `print(documentUrl, documentName, settings)`
Submits a print job with specified settings.

**Parameters:**
- `documentUrl` (string) - URL of document to print
- `documentName` (string) - Name of document
- `settings` (object) - Print settings
  - `copies` (number) - Number of copies
  - `orientation` (string) - 'portrait' or 'landscape'
  - `color` (boolean) - Color or B&W
  - `duplex` (boolean) - Double-sided printing
  - `paperSize` (string) - 'A4', 'A3', or 'Letter'

**Returns:** `{ success: boolean, result?: object, error?: string }`

### `getPrinters()`
Gets list of available printers.

**Returns:** `{ success: boolean, printers?: array }`

### `setDefaultPrinter(printerId)`
Sets the default printer.

**Parameters:**
- `printerId` (string) - ID of printer

**Returns:** `{ success: boolean }`

### `getPrinterStatus()`
Gets current printer status.

**Returns:** `{ success: boolean, status?: string, defaultPrinter?: string }`

### `checkPrinterConnection(printerId)`
Checks connection status of a specific printer.

**Parameters:**
- `printerId` (string) - ID of printer

**Returns:** `{ success: boolean, status?: object }`

## Events

### `VPrintExtensionReady`
Fired when extension API is ready.

```javascript
window.addEventListener('VPrintExtensionReady', (event) => {
  console.log('Extension ready:', event.detail.available);
});
```

### `VPrintPrinterStatusChanged`
Fired when printer status changes.

```javascript
window.addEventListener('VPrintPrinterStatusChanged', (event) => {
  console.log('Printer status:', event.detail);
});
```

## Troubleshooting

### Extension not detected
- Ensure extension is installed and enabled
- Check that content script is running (check console)
- Verify host permissions match your domain

### Print not working
- Check printer is connected and available
- Verify printer permissions in Chrome settings
- Check extension popup for printer status

### Android issues
- Ensure Chrome is up to date
- Check Android printing permissions
- Verify printer is accessible on network

## Development

### File Structure
```
chrome-extension/
├── manifest.json       # Extension manifest
├── background.js       # Service worker
├── content.js          # Content script
├── popup.html          # Popup UI
├── popup.js            # Popup logic
├── icons/              # Extension icons
└── README.md           # This file
```

### Testing
1. Load extension in developer mode
2. Open your web app
3. Check console for `VPrintExtensionReady` event
4. Test print functionality
5. Check extension popup for printer status

## License

Part of VPrint Kiosk system.







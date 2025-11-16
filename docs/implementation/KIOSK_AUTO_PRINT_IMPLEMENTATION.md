# Kiosk Auto-Print Implementation

## Overview

This document describes the implementation of automatic printing in kiosk mode, where users cannot change print settings (they've already paid with specific settings) and documents print automatically with those settings applied.

## Key Features

### 1. **Read-Only Print Settings**
- Print settings are fetched from the job (from payment)
- Users **cannot modify** any settings in kiosk mode
- All controls (orientation, copies, duplex, page range) are disabled
- Settings are displayed for information only

### 2. **Automatic Printing**
- Document automatically prints when it loads in preview
- No manual "Print" button click required (though button remains as fallback)
- Uses fetched print settings from the job
- Applies all settings programmatically

### 3. **Direct Print with Settings**
- Uses `directPrintWithSettings()` method
- Applies settings via CSS `@page` rules:
  - **Orientation**: Portrait/Landscape
  - **Paper Size**: A4, A3, Letter (from job settings)
  - **Color Mode**: Grayscale filter for B&W
  - **Duplex**: Page margins adjusted for double-sided
  - **Copies**: Multiple print calls for multiple copies

### 4. **Print Settings Applied**

#### Orientation
```css
@page {
  size: A4 portrait; /* or landscape */
  margin: 0.5in;
}
```

#### Grayscale (B&W)
```css
@media print {
  * {
    filter: grayscale(100%);
    print-color-adjust: exact;
  }
}
```

#### Duplex
```css
@page :left {
  margin-left: 0.5in;
  margin-right: 0.25in;
}
@page :right {
  margin-left: 0.25in;
  margin-right: 0.5in;
}
```

## Implementation Details

### PrintSettings Component

**Location:** `components/PrintSettings.tsx`

**Changes:**
- Added `readOnly` prop (default: `true` for kiosk mode)
- All interactive controls disabled when `readOnly={true}`
- Settings displayed for information only
- Cost calculation still shown (for transparency)

### PrintingStatus Component

**Location:** `components/PrintingStatus.tsx`

**Changes:**
1. **Auto-print on document load:**
   ```typescript
   const handleDocumentLoad = async () => {
     setDocumentLoaded(true);
     setProgress(100);
     
     // Auto-print immediately when document loads
     if (status === 'preview' && !isCurrentDocumentPrinted) {
       setTimeout(() => {
         handlePrint();
       }, 1000);
     }
   };
   ```

2. **Read-only settings:**
   ```typescript
   <PrintSettings
     readOnly={true} // Kiosk mode: users cannot change settings
     // ... other props
   />
   ```

3. **Direct print with settings:**
   ```typescript
   const printResult = await PrintService.directPrintWithSettings(
     printJob, 
     currentDocument.url
   );
   ```

### PrintService Methods

**Location:** `lib/printService.ts`

#### `directPrintWithSettings()`

**Purpose:** Print document with all settings applied automatically

**How it works:**
1. Fetches document as blob
2. Creates print window with HTML containing:
   - Document in iframe
   - CSS `@page` rules for orientation, size, margins
   - Grayscale filter for B&W
   - Duplex margin adjustments
3. Auto-triggers `window.print()` for each copy
4. Handles multiple copies by calling print() multiple times

**Settings Applied:**
- ✅ Copies (multiple print calls)
- ✅ Orientation (CSS @page size)
- ✅ Paper Size (A4, A3, Letter)
- ✅ Color/B&W (grayscale filter)
- ✅ Duplex (page margin adjustments)

#### `ippDirectPrint()`

**Purpose:** Direct IPP (Internet Printing Protocol) printing (future enhancement)

**Status:** Framework in place, falls back to `directPrintWithSettings()`

**Note:** Full IPP implementation requires proper IPP protocol encoding. For production, consider using a proper IPP library or server-side print service.

## Print Flow

```
1. User enters token/scans QR
   ↓
2. Fetch job from Firestore
   ↓
3. Display job with fetched print settings (read-only)
   ↓
4. Load document in preview
   ↓
5. Auto-print triggered on document load
   ↓
6. directPrintWithSettings() applies all settings:
   - Orientation
   - Copies (multiple calls)
   - Grayscale (B&W)
   - Duplex margins
   ↓
7. Print dialog appears (with settings pre-applied)
   ↓
8. User confirms print (or auto-prints if kiosk mode configured)
   ↓
9. Job marked as completed
```

## Browser Limitations

### Print Dialog Still Appears

**Important:** Due to browser security restrictions, the print dialog will still appear. However:
- All settings are **pre-applied**
- User only needs to click "Print" (or it auto-prints in kiosk mode)
- No need to configure settings manually

### True Silent Printing

For **completely silent printing** (no dialog), you need:

1. **Server-side printing:**
   - Node.js print server using `node-printer` or `pdf-printer`
   - Web app sends print job to server
   - Server prints directly to printer

2. **Native app wrapper:**
   - Cordova/Capacitor app
   - Access to native print APIs
   - Brother SDK integration

3. **Chrome Enterprise policies:**
   - `--kiosk-printing` flag
   - Requires Chrome Enterprise or kiosk mode
   - May still show dialog on first print

## Configuration

### Environment Variables

Add to `.env.local`:

```bash
# Printer Configuration
NEXT_PUBLIC_PRINTER_IP=192.168.1.50
NEXT_PUBLIC_PRINTER_MODEL=Brother HL-L5210DN
NEXT_PUBLIC_KIOSK_MODE=true
```

### Chrome Kiosk Mode (Android)

For Lenovo Tab M9, configure Chrome for kiosk printing:

1. **Enable kiosk mode:**
   ```bash
   # Via ADB
   adb shell am start -n com.android.chrome/com.google.android.apps.chrome.Main \
     --es url "https://your-kiosk-url.com" \
     --ez kiosk_mode true
   ```

2. **Set default printer:**
   - Settings → Printing → Default printer → Brother HL-L5210DN

3. **Auto-accept print dialogs (if supported):**
   - Some kiosk browsers support auto-printing
   - Check Fully Kiosk Browser or similar

## Testing

### Test Print Flow

1. Create a print job in Firestore with settings:
   ```json
   {
     "printSettings": {
       "copies": 2,
       "orientation": "portrait",
       "duplex": true,
       "color": false,
       "paperSize": "A4"
     }
   }
   ```

2. Enter token/scan QR on kiosk
3. Verify settings are displayed (read-only)
4. Verify document loads and auto-prints
5. Verify print dialog shows correct settings
6. Verify multiple copies print correctly

### Verify Settings Applied

1. Check print preview shows correct orientation
2. Check grayscale is applied (B&W mode)
3. Check duplex margins are correct
4. Verify all copies print

## Troubleshooting

### Print Dialog Not Appearing

**Check:**
- Browser popup blocker disabled
- Print permissions allowed
- Document loaded successfully
- Console for errors

### Settings Not Applied

**Check:**
- Job has `printSettings` in Firestore
- Settings are valid (orientation: portrait/landscape, etc.)
- CSS @page rules are supported by browser

### Multiple Copies Not Printing

**Check:**
- `copies` value in printSettings
- Print window not closing too early
- Browser allows multiple print() calls

## Future Enhancements

### 1. Server-Side Printing

Implement Node.js print server:
```typescript
// Server endpoint
POST /api/print
{
  documentUrl: string,
  printSettings: PrintSettings,
  printerIP: string
}

// Server uses node-printer or pdf-printer
// Sends directly to printer via IPP/CUPS
```

### 2. Brother SDK Integration

For native Android app:
```typescript
// Use Brother Mobile SDK
import { BrotherPrint } from '@brother/print-sdk';

const printer = new BrotherPrint({
  ipAddress: '192.168.1.50',
  model: 'HL-L5210DN'
});

await printer.print({
  url: documentUrl,
  copies: settings.copies,
  duplex: settings.duplex,
  orientation: settings.orientation
});
```

### 3. IPP Library Integration

Use proper IPP library:
```bash
npm install ipp-printer
```

```typescript
import { Printer } from 'ipp-printer';

const printer = new Printer({
  uri: 'ipp://192.168.1.50:631/ipp/print'
});

await printer.printJob({
  document: pdfBuffer,
  copies: settings.copies,
  'sides': settings.duplex ? 'two-sided-long-edge' : 'one-sided',
  'orientation-requested': settings.orientation === 'landscape' ? 4 : 3
});
```

## Summary

✅ **Implemented:**
- Read-only print settings (users cannot change)
- Automatic printing on document load
- All settings applied programmatically (orientation, copies, duplex, color)
- Direct print method with CSS @page rules

⚠️ **Limitations:**
- Print dialog still appears (browser security)
- Requires user confirmation (or kiosk mode auto-print)
- Multiple copies require multiple print() calls

🚀 **Future:**
- Server-side printing for true silent printing
- Brother SDK integration for native apps
- Full IPP implementation for direct printer communication

---

**Last Updated:** 2024  
**Status:** ✅ Implemented and Ready for Testing




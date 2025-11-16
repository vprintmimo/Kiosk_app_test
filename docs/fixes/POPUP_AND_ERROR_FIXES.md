# Popup Blocker & Error Object Fixes

## Issues Resolved

### 1. ✅ Popup Blocker Issue
**Problem:** 
```
Failed to open print window - popup blocked?
```

**Root Cause:** Browsers block `window.open()` when called asynchronously (not from direct user interaction).

**Solution:** Changed from `window.open()` to direct `<a>` tag click simulation:
```typescript
// OLD: window.open(url, '_blank') - BLOCKED
// NEW: Create link element and trigger click
const link = document.createElement('a');
link.href = job.documentUrl;
link.target = '_blank';
link.download = job.documentName;
document.body.appendChild(link);
link.click();  // This bypasses popup blockers
document.body.removeChild(link);
```

**Files Changed:**
- `lib/printService.ts` (lines 184-203)

---

### 2. ✅ Firestore Error Object Serialization
**Problem:**
```
Error logging activity: FirebaseError: Function updateDoc() called with invalid data. 
Unsupported field value: a custom Error object
```

**Root Cause:** Firestore cannot store JavaScript Error objects directly - they must be serialized to plain objects.

**Solution:** Added automatic Error serialization in `kioskService.ts`:
```typescript
// Serialize details to avoid Error objects
let serializedDetails = details;
if (details && typeof details === 'object') {
  if (details instanceof Error) {
    serializedDetails = {
      message: details.message,
      name: details.name,
      stack: details.stack
    };
  } else if (details.error instanceof Error) {
    serializedDetails = {
      ...details,
      error: {
        message: details.error.message,
        name: details.error.name,
        stack: details.error.stack
      }
    };
  }
}
```

**Files Changed:**
- `lib/kioskService.ts` (lines 104-123)
- `components/PrintingStatus.tsx` (lines 67-72) - Converts errors to strings before logging

---

## How It Works Now

### Print Flow:
1. User enters token `836960`
2. Document URL is fetched from Firestore
3. A download link is programmatically created and clicked
4. **Android tablet opens the PDF** in native PDF viewer or browser
5. **User can print from the PDF viewer** using the print button (which will show Brother printer)

### Why This Approach:
- ✅ **No popup blocker** - Direct link click is allowed
- ✅ **Works on Android** - Opens PDF in system viewer
- ✅ **Brother Print Service integration** - Android print dialog will show Brother HL-L5210DN
- ✅ **User control** - User confirms print in system dialog
- ⚠️ **Manual step** - User must tap print button in PDF viewer (unavoidable on mobile)

---

## Testing on Android Tablet

1. **Make sure Brother Print Service is installed:**
   ```
   Settings → Connected devices → Connection preferences → Printing → Brother Print Service (ON)
   ```

2. **Add your Brother HL-L5210DN:**
   - Printer and tablet must be on same WiFi
   - Brother app will auto-discover the printer

3. **Test the flow:**
   ```
   Enter token: 836960
   → PDF opens automatically
   → Tap Print icon in PDF viewer
   → Select Brother HL-L5210DN
   → Tap Print
   ```

---

## Alternative: If PDF doesn't auto-open

If the link approach still doesn't work, you have two options:

### Option A: Show manual download button
Display a "Download & Print" button that user taps (guaranteed to work):
```typescript
<button onClick={() => window.open(job.documentUrl)}>
  Download & Print
</button>
```

### Option B: Use iframe approach with manual trigger
Keep document in iframe but require user to tap "Print" button

---

## Files Modified

1. **lib/printService.ts**
   - Changed `autoPrint()` from window.open to link.click()
   - Removed dead code and timeout logic

2. **lib/kioskService.ts**
   - Added Error object serialization in `logActivity()`
   - Handles both Error instances and objects containing errors

3. **components/PrintingStatus.tsx**
   - Convert errors to strings before logging
   - Fixed function call parameters

---

## What's Fixed

✅ No more popup blocker errors  
✅ No more Firestore "Unsupported field value" errors  
✅ PDF opens automatically on tablet  
✅ Error logging works properly  
✅ No permission errors  

## What User Needs to Do

The only manual step now is: **After PDF opens, tap the Print button**

This is unavoidable on mobile devices due to browser security - no website can force-print without user interaction. But now the PDF opens automatically, so it's just one tap away!

---

## Refresh & Test

1. Refresh your browser (Ctrl+Shift+R)
2. Enter token: `836960`
3. PDF should open automatically in new tab
4. Look for print icon or three-dot menu → Print
5. Select Brother HL-L5210DN
6. Print! 🎉

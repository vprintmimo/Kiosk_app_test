# Printing Kiosk System - Complete Flow Documentation

## Table of Contents
1. [System Initialization](#1-system-initialization)
2. [Idle State & Advertisement Screen](#2-idle-state--advertisement-screen)
3. [User Input Methods](#3-user-input-methods)
4. [Job Fetching & Validation](#4-job-fetching--validation)
5. [Document Preview & Selection](#5-document-preview--selection)
6. [Printing Process](#6-printing-process)
7. [Print Completion & Rating](#7-print-completion--rating)
8. [Multi-Document Handling](#8-multi-document-handling)
9. [Error Handling](#9-error-handling)

---

## 1. System Initialization

### Entry Point: `app/page.tsx`

**Flow:**
1. **Authentication Setup**
   - Component mounts → `useEffect` triggers
   - Calls `AuthService.ensureKioskAuth()`
   - Creates anonymous Firebase authentication for kiosk operations
   - Enables Firestore read/write permissions for kiosk users

2. **Kiosk Settings Initialization**
   - Fetches kiosk settings from Firestore using `KIOSK_ID` (from env: `NEXT_PUBLIC_KIOSK_ID`)
   - Retrieves:
     - Printer status and model
     - Active advertisements
     - Kiosk statistics
     - Location and configuration
   - Sets up real-time subscription to kiosk updates (debounced at 300ms to prevent flicker)

3. **Idle Timeout Setup**
   - Monitors user activity (clicks, touches, keypresses)
   - Checks every 5 seconds if user has been idle for `IDLE_TIMEOUT` (default: 60 seconds)
   - Updates `lastActivity` timestamp on any user interaction

4. **Screen Rendering Decision**
   ```
   IF isIdle AND hasActiveAds:
     → Show AdvertisementScreen
   ELSE IF isIdle:
     → Show IdleScreen
   ELSE:
     → Show MainKiosk
   ```

---

## 2. Idle State & Advertisement Screen

### When User is Idle

**Trigger:** No activity for `IDLE_TIMEOUT` milliseconds

**Flow:**
1. `isIdle` state becomes `true`
2. System checks if active advertisements exist in `kioskSettings.advertisements`
3. If ads exist → `AdvertisementScreen` component renders
4. If no ads → `IdleScreen` component renders

### Advertisement Screen (`components/AdvertisementScreen.tsx`)

**Features:**
- **Auto-rotation:** Advertisements rotate automatically based on `duration` property
- **Progress Bar:** Shows time remaining for current ad (updates every 100ms)
- **Image Preloading:** Next ad image is preloaded for smooth transitions
- **Keyboard Navigation:**
  - `Arrow Left/Right` → Navigate ads
  - `Space` → Pause/Resume
  - `Escape` → Close and return to main screen
- **Click Tracking:** (Disabled for anonymous users - requires admin auth)
- **Display Count Tracking:** (Disabled for anonymous users - requires admin auth)

**State Management:**
- `currentIndex`: Current advertisement being displayed
- `isPaused`: Auto-rotation pause state
- `progress`: Progress bar percentage (0-100)
- `isLoading`: Loading state for images/videos

**Optimizations:**
- Debounced Firebase updates (300ms)
- Image preloading to prevent flicker
- Reduced progress bar update frequency (100ms instead of 50ms)
- Memoized advertisement filtering

---

## 3. User Input Methods

### Main Kiosk Screen (`components/MainKiosk.tsx`)

**Welcome Screen Layout:**
- **Top 60%:** White background with "WELCOME TO MIMO" branding
- **Bottom 40%:** Dark blue background with two action buttons:
  1. **QR Scanner Button** (left)
  2. **Job ID/Token Button** (right)

**User Actions:**
1. Click "QR Scanner" → Sets `mode = 'qr'` → Renders `QRScanner` component
2. Click "Job ID" → Sets `mode = 'token'` → Renders `TokenInput` component
3. Click outside modal → Returns to welcome screen (`mode = null`)

### Method A: Token Input (`components/TokenInput.tsx`)

**Flow:**
1. User enters 6-digit numeric token via on-screen keypad
2. Input validation:
   - Only numeric characters allowed
   - Maximum 6 digits
   - Auto-validates when 6 digits entered
3. On "Continue" click or Enter key:
   - Validates token format
   - Calls `PrintService.fetchPrintJob(token)`
   - Shows loading state
   - On success → Sets `currentJob` in store → Navigates to `PrintingStatus`
   - On error → Shows error message with sound feedback

**Features:**
- Visual feedback (green dot when 6 digits entered)
- Number pad with Clear, Backspace, and 0-9 buttons
- Disabled state during loading
- Sound feedback (success/error)

### Method B: QR Scanner (`components/QRScanner.tsx`)

**Flow:**
1. User clicks "Start Camera" button
2. Requests camera permission via `Html5Qrcode` library
3. Camera activates with scanning overlay:
   - Corner brackets for alignment
   - Scanning line animation
   - 250x250px scanning area
4. On QR code detection:
   - Plays scan sound
   - Stops camera
   - Extracts QR code data
   - Calls `PrintService.fetchPrintJob(qrData)`
   - On success → Sets `currentJob` in store → Navigates to `PrintingStatus`
   - On error → Shows error message

**Features:**
- Automatic scanning (no button press needed)
- Visual scanning feedback
- Stop button to cancel scanning
- Error handling for camera permission denial

---

## 4. Job Fetching & Validation

### PrintService.fetchPrintJob() (`lib/printService.ts`)

**Search Strategy (in order):**
1. Search by `token` field with `status == 'pending'`
2. Fallback: Search by `token` (any status), then filter out `completed` jobs
3. Search by `tokenId` field with `status == 'pending'`
4. Fallback: Search by `tokenId` (any status), then filter out `completed` jobs
5. Search by `qrCode` field with `status == 'pending'`
6. Fallback: Search by `qrCode` (any status), then filter out `completed` jobs

**Validation Checks:**
- ✅ Job exists in Firestore
- ✅ Job status is NOT `'completed'`
- ✅ Payment status is `'completed'`
- ✅ Job has valid document URL(s)

**Document Extraction:**
- **Multiple Documents:** Checks `data.files[]` or `data.documents[]` arrays
- **Single Document:** Falls back to `data.documentUrl` or `data.url`
- Normalizes to `DocumentFile[]` format with:
  - `url`: Document URL (Firebase Storage)
  - `name`: Document name
  - `pages`: Page count (optional)
  - `size`: File size (optional)
  - `printed`: Print status (optional, from Firestore)

**Job Object Creation:**
```typescript
{
  id: jobDoc.id,
  token: data.token || data.tokenId,
  qrCode: data.qrCode || data.token,
  documentUrl: primaryDocument.url,
  documentName: primaryDocument.name,
  documents: DocumentFile[], // All documents
  status: 'pending' | 'processing' | 'printing' | 'completed' | 'failed',
  printSettings: {
    copies: Number,
    color: Boolean,
    duplex: Boolean,
    paperSize: 'A4' | 'A3' | 'Letter',
    orientation: 'portrait' | 'landscape'
  },
  createdAt: Date,
  paymentStatus: 'completed',
  amount: Number
}
```

**Error Handling:**
- Job not found → Returns `null` → Shows "Token not found or print job already completed"
- Payment pending → Shows "Payment not completed for this token"
- Network error → Throws error → Shows "Failed to fetch print job"

---

## 5. Document Preview & Selection

### PrintingStatus Component (`components/PrintingStatus.tsx`)

**Initial State: `'processing'`**

**Processing Phase:**
1. Updates job status to `'processing'` in Firestore
2. Sets printer status to `'printing'` in store
3. Simulates 1.5 second processing delay
4. Sets progress to 30%
5. Transitions to `'preview'` state
6. Sets progress to 60%

**Preview Phase:**

**Layout:**
- **Left Panel (1/3 width):** Print settings (read-only)
- **Right Panel (2/3 width):** Document preview iframe

**Left Panel Contents:**
1. **Greeting:** "Hello, {username}"
2. **Document Selector (if multiple documents):**
   - Dropdown showing all documents
   - Shows "✓ Printed" badge for printed documents
   - Displays remaining count: "Select Document (X remaining)"
   - Auto-selects first unprinted document if current is printed
3. **File Name:**
   - Shows current document name
   - Green background + "✓ Printed" badge if already printed
4. **Pages:** "All pages" (read-only)
5. **Copies:** Shows number from job settings (read-only)
6. **Layout:** Portrait/Landscape toggle (read-only, shows current setting)
7. **Color:** B/W or Color toggle (read-only, shows current setting)
8. **Type:** Single or Duplex toggle (read-only, shows current setting)
9. **Start Printing Button:**
   - Enabled only if:
     - Document is loaded (`documentLoaded === true`)
     - Status is `'preview'`
     - Current document is NOT already printed
   - Text changes:
     - "Loading..." → While document loads
     - "Start Printing" → Ready to print
     - "✓ Already Printed" → Document already printed

**Right Panel - Document Preview:**
- **Iframe Setup:**
  - URL: `getPreviewUrl(currentDocument.url)`
  - Parameters added: `#toolbar=0&statusbar=0&navpanes=0&view=FitH&scrollbar=1`
  - These disable PDF toolbar controls and enable horizontal fit + scrolling
- **Loading State:**
  - Shows spinner and "Loading document..." message
  - Hidden when `onLoad` event fires
- **Scrollable:** Full-height iframe with scroll enabled

**Document Selection Logic:**
- `selectedDocumentIndex`: Currently selected document (0-based)
- `printedDocuments`: `Set<number>` tracking printed document indices
- `availableDocuments`: Memoized array of all documents with print status
- Auto-selection: If current document is printed and unprinted documents exist, selects first unprinted

**State Management:**
```typescript
// Initialize from job data
const initialPrintedDocs = useMemo(() => {
  const printed = new Set<number>();
  job.documents?.forEach((doc, index) => {
    if (doc.printed) printed.add(index);
  });
  return printed;
}, [job.documents]);

const [printedDocuments, setPrintedDocuments] = useState<Set<number>>(initialPrintedDocs);
```

---

## 6. Printing Process

### When User Clicks "Start Printing"

**Flow:**

1. **Pre-Print Setup:**
   - Sets status to `'printing'`
   - Sets progress to 30%
   - Resets countdown timer to 45 seconds
   - Updates job status to `'printing'` in Firestore

2. **Progress Simulation:**
   - Starts interval updating progress every 500ms
   - Progress increases by 2% each interval
   - Stops at 95% (waits for actual print completion)

3. **Print Execution:**
   - Calls `PrintService.printFromPreview(iframeRef.current, currentDocument.url)`
   - This method tries multiple strategies:

   **Strategy 1: Blob Method (Primary - Best for CORS)**
   ```typescript
   printFromBlob(documentUrl):
     1. Fetch PDF as blob (CORS allows reading)
     2. Create blob URL (same-origin, no CORS restrictions)
     3. Load blob URL in hidden iframe
     4. Wait 800ms for PDF to render
     5. Call contentWindow.print()
     6. Cleanup after 2 seconds
   ```
   - **Why it works:** Blob URLs are same-origin, bypassing CORS restrictions
   - **Success:** Returns `{ success: true, method: 'blob-iframe' }`

   **Strategy 2: Direct Iframe Print (Fallback)**
   ```typescript
   if (iframe.contentWindow) {
     iframe.contentWindow.print();
   }
   ```
   - **Works for:** Same-origin PDFs
   - **Fails for:** Cross-origin PDFs (CORS restriction)
   - **Success:** Returns `{ success: true, method: 'iframe-direct' }`

   **Strategy 3: Browser Print (Last Resort)**
   ```typescript
   window.print();
   ```
   - Prints entire page (not just PDF)
   - **Success:** Returns `{ success: true, method: 'browser-print-fallback' }`

4. **Post-Print Handling (15 seconds after print trigger):**
   - Stops progress interval
   - Marks document as printed:
     ```typescript
     setPrintedDocuments(prev => {
       const newSet = new Set(prev);
       newSet.add(selectedDocumentIndex);
       return newSet;
     });
     // Update job document
     job.documents[selectedDocumentIndex].printed = true;
     job.documents[selectedDocumentIndex].printedAt = new Date();
     ```
   - Logs print activity to Firebase
   - Plays success sound
   - **Checks remaining documents:**
     - If unprinted documents exist:
       - Returns to `'preview'` state
       - Shows toast: "Document printed! X document(s) remaining."
       - User can select and print next document
     - If all documents printed:
       - Shows toast: "All documents printed!"
       - Waits 10 seconds
       - Marks job as `'completed'` in Firestore
       - Logs completion activity
       - Waits 5 more seconds
       - Returns to main screen (`setCurrentJob(null)`)

5. **Printing Status Bar (shown during printing):**
   - Fixed bottom overlay
   - Blue header: "STATUS BAR"
   - Progress bar with:
     - Printer icon on left
     - Animated progress fill (0-95%)
     - Percentage text overlay
   - Countdown timer: "Expected finish in MM:SS seconds"

---

## 7. Print Completion & Rating

### Completion Screen (when all documents printed)

**Layout:**
- **Top 30%:** White background
  - Large text: "PRINT COMPLETE...!"
- **Bottom 70%:** Dark blue background
  - **Left:** "COLLECT NOW" with printer icon
  - **Center:** Draggable star rating (1-5 stars)
  - **Right:** Instagram QR code

**Star Rating System:**
- **Interaction:**
  - Mouse drag or touch drag across stars
  - Hover highlights stars
  - Click/tap sets rating
- **Logging:**
  - On mouse up or touch end, logs rating to Firebase:
    ```typescript
    KioskService.logActivity(KIOSK_ID, 'rating_submitted', {
      jobId: job.id,
      rating: rating
    });
    ```
- **Visual Feedback:**
  - Filled yellow stars for selected rating
  - Gray stars for unselected
  - "Thank you for your feedback!" message appears

**Instagram QR Code:**
- Generated from `NEXT_PUBLIC_INSTAGRAM_URL` environment variable
- Uses external QR code API: `https://api.qrserver.com/v1/create-qr-code/`
- Fallback: Instagram icon if QR fails to load

**Auto-Return:**
- "Return to Main Screen" button appears after 2 seconds
- Clicking returns to welcome screen
- Job is cleared from store

---

## 8. Multi-Document Handling

### Document Tracking

**State:**
- `printedDocuments`: `Set<number>` - Tracks which document indices have been printed
- `selectedDocumentIndex`: Currently selected document (0-based)
- `availableDocuments`: Memoized array with print status merged from:
  - Job data (`doc.printed` flag)
  - Session state (`printedDocuments.has(index)`)

**Print Prevention:**
- Documents with `printed === true` cannot be printed again
- Button shows "✓ Already Printed" and is disabled
- File name shows green background + checkmark badge

**Auto-Selection:**
- If currently selected document is printed:
  - Automatically selects first unprinted document
  - Resets `documentLoaded` state
  - Forces iframe reload with new document

**Completion Logic:**
- Job is marked `'completed'` only when:
  - All documents have `printed === true`
  - OR all document indices are in `printedDocuments` Set
- If unprinted documents remain:
  - Job stays in `'preview'` state
  - User can continue printing
  - Toast shows remaining count

**Visual Indicators:**
- Document selector dropdown: Shows "✓ Printed" next to printed documents
- File name field: Green background for printed documents
- Remaining count: "Select Document (X remaining)" in dropdown label
- All printed message: Green banner when all documents printed

---

## 9. Error Handling

### Error Types & Responses

**1. Job Not Found:**
- **Cause:** Token/QR code doesn't exist or job already completed
- **Response:**
  - Error message: "Token not found or print job already completed"
  - Toast notification
  - Error sound
  - Returns to input screen

**2. Payment Not Completed:**
- **Cause:** `paymentStatus !== 'completed'`
- **Response:**
  - Error message: "Payment not completed for this token"
  - Toast: "Payment pending"
  - Error sound
  - Returns to input screen

**3. Print Failure:**
- **Cause:** All print methods fail (CORS, network, etc.)
- **Response:**
  - Status set to `'preview'` (allows retry)
  - Toast: "Unable to print automatically. Please use your browser's print function (Ctrl+P or Cmd+P)."
  - Error logged to Firebase
  - Job status updated to `'failed'` in Firestore

**4. Document Load Failure:**
- **Cause:** PDF URL invalid or network error
- **Response:**
  - Loading spinner continues indefinitely
  - User can retry by selecting different document
  - Error logged to console

**5. Camera Permission Denied:**
- **Cause:** User denies camera access for QR scanner
- **Response:**
  - Toast: "Failed to access camera"
  - Error message: "Camera access denied. Please check permissions."
  - Returns to welcome screen

**6. Firebase Permission Errors:**
- **Cause:** Anonymous user lacks write permissions
- **Response:**
  - Display count tracking disabled (silent fail)
  - Click tracking disabled (silent fail)
  - Other operations continue normally

### Error Logging

All errors are logged to Firebase via:
```typescript
KioskService.logActivity(KIOSK_ID, 'print_failed', {
  jobId: job.id,
  errorMessage: error.message
});
```

---

## Data Flow Summary

```
User Input (Token/QR)
    ↓
PrintService.fetchPrintJob()
    ↓
Firestore Query (with filtering)
    ↓
Job Validation (status, payment)
    ↓
Document Extraction (single/multiple)
    ↓
PrintingStatus Component
    ↓
Document Preview (iframe with disabled toolbar)
    ↓
User Clicks "Start Printing"
    ↓
PrintService.printFromPreview()
    ↓
Blob Method (fetch → blob URL → hidden iframe → print)
    ↓
Print Dialog Appears
    ↓
User Completes Printing
    ↓
Document Marked as Printed
    ↓
IF more documents:
    → Return to Preview
ELSE:
    → Completion Screen → Rating → Return to Main
```

---

## Key Technical Details

### CORS Bypass Strategy
The blob method works because:
1. `fetch()` can read cross-origin PDFs (CORS allows reading)
2. `URL.createObjectURL(blob)` creates a same-origin URL
3. Same-origin URLs can be printed without CORS restrictions

### State Management
- **Zustand Store:** Global state for `currentJob`, `error`, `kioskSettings`, `isIdle`
- **Component State:** Local state for UI interactions, document selection, print status
- **Firebase Real-time:** Kiosk settings updates via Firestore subscriptions

### Performance Optimizations
- **Debouncing:** Firebase updates (300ms), idle checks (5s intervals)
- **Memoization:** `useMemo` for document arrays, advertisement filtering
- **Preloading:** Next advertisement image preloaded
- **Lazy Loading:** Components loaded on demand

### Security Considerations
- Anonymous authentication for kiosk operations
- Firestore security rules restrict write operations
- Display/click tracking disabled for anonymous users (requires admin auth)
- Job status validation prevents re-printing completed jobs

---

## Environment Variables

```env
NEXT_PUBLIC_KIOSK_ID=KIOSK_001          # Kiosk identifier
NEXT_PUBLIC_IDLE_TIMEOUT=60000          # Idle timeout in milliseconds
NEXT_PUBLIC_INSTAGRAM_URL=https://...   # Instagram URL for QR code
```

---

## Component Hierarchy

```
app/page.tsx
├── MainKiosk
│   ├── TokenInput
│   ├── QRScanner
│   └── PrintingStatus
│       └── (Printing Status Bar)
│       └── (Completion Screen)
│           └── (Star Rating)
│           └── (Instagram QR)
├── AdvertisementScreen
├── IdleScreen
└── AdminPanel (if admin mode)
```

---

This documentation covers the complete flow from system initialization to print completion, including all user interactions, state transitions, and error handling scenarios.





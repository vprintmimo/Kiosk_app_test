# Printer Logging System

## Overview

A comprehensive printer status logging system has been implemented to track printer errors, connection issues, and status changes for admin monitoring.

## Features

### 1. Printer Error Detection

The system automatically detects and logs the following printer errors:

- **Not Connected** - Printer is not connected or unavailable
- **Print Failed** - Print job failed to execute
- **Paper Jam** - Paper jam detected
- **Out of Paper** - Printer is completely out of paper
- **Low Paper** - Paper running low (e.g., 50 remaining out of 300 pages)
- **Ink Low** - Ink/toner running low
- **Ink Empty** - Ink/toner completely empty
- **Cover Open** - Printer cover is open
- **Tray Missing** - Paper tray is missing
- **Connection Timeout** - Printer connection timeout
- **Unknown Error** - Unidentified printer error

### 2. Error Severity Levels

Each error is classified by severity:

- **Critical** - Requires immediate attention (not connected, paper jam, out of paper, etc.)
- **Warning** - Needs attention but not urgent (low paper, ink low, print failed)
- **Info** - Informational messages

### 3. Admin Logs Interface

The admin panel now includes:

- **Printer Logs View** - Dedicated view for printer-specific logs
- **Error Filtering** - Filter by error type, severity, and status
- **Error Resolution** - Mark errors as resolved with timestamp
- **Paper Status Tracking** - Shows remaining paper count (e.g., 50/300 pages)
- **Detailed Error Information** - Full error messages and context

## Implementation Details

### Files Created/Modified

1. **`lib/types.ts`**
   - Added `PrinterErrorType` enum
   - Added `PrinterErrorDetails` interface
   - Extended `ActivityLog` with `category` and `printerError` fields

2. **`lib/printerStatusService.ts`** (NEW)
   - `detectPrinterError()` - Detects error type from error messages
   - `logPrinterError()` - Logs printer errors to Firestore
   - `logPrinterConnected()` - Logs successful printer connection
   - `logPrintSuccess()` - Logs successful print jobs
   - `resolvePrinterError()` - Marks errors as resolved
   - `getPrinterLogs()` - Retrieves printer-specific logs
   - `getUnresolvedErrors()` - Gets unresolved errors
   - `checkPrinterConnection()` - Checks printer connection status

3. **`components/PrintingStatus.tsx`**
   - Integrated printer error detection on print failures
   - Logs printer errors automatically when print fails
   - Logs successful print jobs

4. **`components/admin/AdminLogs.tsx`**
   - Added "Show Printer Logs" toggle button
   - Enhanced log display with printer error details
   - Added "Mark Resolved" button for unresolved errors
   - Added category filtering
   - Shows paper remaining count for low paper errors

## Usage

### Automatic Logging

The system automatically logs printer errors when:

- Print job fails
- Printer connection is lost
- Print methods fail (iframe, blob, direct print)

### Manual Error Logging

You can manually log printer errors:

```typescript
import { PrinterStatusService } from '@/lib/printerStatusService';

// Log a printer error
await PrinterStatusService.logPrinterError(
  'KIOSK_001',
  'low_paper',
  'Paper running low',
  {
    paperRemaining: 50,
    paperTotal: 300,
    printJobId: 'job123',
    userId: 'user456',
  }
);
```

### Resolving Errors

Admins can mark errors as resolved in the Admin Logs panel:

1. Navigate to Admin Panel → Logs
2. Click "Show Printer Logs"
3. Find the unresolved error
4. Click "Mark Resolved"

### Viewing Printer Logs

1. Open Admin Panel
2. Go to Logs section
3. Click "Show Printer Logs" button
4. Filter by error type, severity, or status
5. View detailed error information including:
   - Error type and message
   - Paper remaining count (if applicable)
   - Severity level
   - Timestamp
   - Resolution status

## Error Detection Logic

The system detects errors by analyzing:

- Error messages (case-insensitive keyword matching)
- Error names/types
- Print result success/failure
- Network/connection errors

Example detection patterns:

- "paper jam" → `paper_jam`
- "out of paper" → `out_of_paper`
- "low paper" → `low_paper`
- "failed to fetch" → `connection_timeout`
- "printer not found" → `not_connected`

## Firestore Structure

### Activity Logs Collection

```typescript
{
  id: string;
  kioskId: string;
  timestamp: Timestamp;
  activity: string;
  type: 'info' | 'warning' | 'error' | 'success';
  category: 'printer' | 'print_job' | 'system' | 'user' | 'maintenance';
  details?: any;
  userId?: string;
  printerError?: {
    type: PrinterErrorType;
    message: string;
    severity: 'critical' | 'warning' | 'info';
    paperRemaining?: number;
    paperTotal?: number;
    timestamp: Timestamp;
    resolved: boolean;
    resolvedAt?: Timestamp;
  };
}
```

## Future Enhancements

Potential improvements:

1. **Real-time Printer Status** - Poll printer status via IPP/USB
2. **Automatic Error Resolution** - Auto-resolve when printer recovers
3. **Email/SMS Alerts** - Notify admins of critical errors
4. **Printer Health Dashboard** - Visual dashboard with printer metrics
5. **Predictive Maintenance** - Alert before issues occur
6. **Paper Level Monitoring** - Track paper usage over time

## Testing

To test the logging system:

1. **Simulate Print Failure:**
   - Disconnect printer
   - Attempt to print
   - Check Admin Logs for "not_connected" error

2. **Test Error Resolution:**
   - Create an error log
   - Mark as resolved in Admin Panel
   - Verify resolution timestamp

3. **Test Paper Status:**
   - Log a "low_paper" error with paper counts
   - Verify paper count display in Admin Logs

---

**Status:** ✅ Implemented  
**Last Updated:** 2024



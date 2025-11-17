# Raspberry Pi Print Server Integration Guide

This guide explains how to integrate the Raspberry Pi print server with your VisionPrintt backend.

## Architecture Overview

```
User → Web App → Firebase (Firestore + Storage)
                      ↓
              Kiosk App (Tablet)
                      ↓
              Raspberry Pi Print Server
                      ↓
              CUPS → Brother HL-L5210DN
```

## Print Job Flow

1. **User uploads & pays** → Backend creates print job with `status: 'pending'`
2. **User enters token at kiosk** → Kiosk validates token
3. **Backend marks job as ready** → `status: 'ready'` (optional, Pi also handles 'pending')
4. **Pi detects job** → Firestore listener triggers
5. **Pi downloads PDF** → From Firebase Storage
6. **Pi prints via CUPS** → Silent print (no dialogs)
7. **Pi updates status** → `status: 'completed'` or `'failed'`

## Backend Integration

### Option 1: Mark Jobs as "Ready" (Recommended)

When a user successfully validates their token at the kiosk, mark the job as `'ready'`:

```typescript
// In your print service or API route
import { PrintService } from '@/lib/printService';

// After token validation
await PrintService.updateJobStatus(jobId, 'ready', kioskId);
```

The Pi print server listens for both `'ready'` and `'pending'` statuses, but using `'ready'` provides:
- Clear signal that job is confirmed and ready to print
- Better separation between pending payment and ready-to-print
- Easier debugging and monitoring

### Option 2: Keep Status as "Pending"

The Pi print server also processes jobs with `status: 'pending'`, so no backend changes are required if you prefer to keep the existing flow.

## Firestore Rules

Ensure your Firestore rules allow the Pi's service account to:
- Read print jobs
- Update print job status

Example rules (already in your `firestore.rules`):

```javascript
match /printJobs/{jobId} {
  // Allow service account to read and update
  allow read: if true;
  allow update: if isAuthenticated(); // Service account is authenticated
}
```

## Job Status Lifecycle

```
pending → ready → processing → printing → completed
                              ↓
                           failed
```

- **pending**: Job created, payment pending or not yet validated
- **ready**: Job validated, ready for Pi to process
- **processing**: Pi is downloading PDF
- **printing**: Pi is sending to printer
- **completed**: Successfully printed
- **failed**: Error occurred (download failed, print failed, etc.)

## Firebase Service Account Setup

1. **Create Service Account:**
   - Firebase Console → Project Settings → Service Accounts
   - Click "Generate New Private Key"
   - Download JSON file

2. **Grant Permissions:**
   - The service account needs Firestore read/write access
   - Storage read access (to download PDFs)

3. **Place Credentials:**
   ```bash
   sudo cp firebase-service-account.json /etc/vprint/firebase-credentials.json
   sudo chmod 600 /etc/vprint/firebase-credentials.json
   ```

## Testing Integration

### 1. Create Test Print Job

```javascript
// In Firebase Console or via API
{
  id: "test-job-123",
  token: "123456",
  qrCode: "123456",
  documentUrl: "https://storage.googleapis.com/.../test.pdf",
  documentName: "test.pdf",
  status: "ready",  // or "pending"
  printSettings: {
    copies: 1,
    color: false,
    duplex: false,
    paperSize: "A4",
    orientation: "portrait"
  },
  createdAt: Timestamp.now(),
  userId: "test-user",
  paymentStatus: "completed",
  amount: 0.50
}
```

### 2. Monitor Pi Logs

```bash
sudo journalctl -u vprint-print-server -f
```

You should see:
```
Processing print job test-job-123
Downloading PDF from https://...
PDF downloaded successfully: 12345 bytes
Printing with command: lp -d Brother_HL-L5210DN ...
Print job submitted successfully
Updated job test-job-123 status to completed
```

### 3. Verify in Firestore

Check that job status updated to `'completed'` and `printedAt` timestamp is set.

## Multiple Documents Support

The Pi print server supports multiple documents per job:

```javascript
{
  documents: [
    { url: "https://.../doc1.pdf", name: "document1.pdf" },
    { url: "https://.../doc2.pdf", name: "document2.pdf" }
  ],
  // Or use files array
  files: [
    { url: "https://.../doc1.pdf", name: "document1.pdf" },
    { url: "https://.../doc2.pdf", name: "document2.pdf" }
  ]
}
```

All documents will be printed in sequence.

## Error Handling

The Pi print server handles errors gracefully:

- **Download failures**: Retries up to 3 times with exponential backoff
- **Print failures**: Retries up to 3 times
- **Status updates**: Always updates Firestore with error details

Failed jobs will have:
```javascript
{
  status: "failed",
  error: "Failed to download document 1 after 3 attempts",
  errorMessage: "Failed to download document 1 after 3 attempts"
}
```

## Monitoring

### Check Pi Status

```bash
# Service status
sudo systemctl status vprint-print-server

# Recent logs
sudo journalctl -u vprint-print-server -n 50

# Follow logs
sudo journalctl -u vprint-print-server -f
```

### Check Printer Status

```bash
# List printers
lpstat -p

# Check print queue
lpq

# Check print history
lpstat -o
```

### Monitor Firestore

Use Firebase Console to monitor print job status changes in real-time.

## Troubleshooting

### Jobs Not Processing

1. **Check Pi is running:**
   ```bash
   sudo systemctl status vprint-print-server
   ```

2. **Check job status:**
   - Must be `'ready'` or `'pending'`
   - Check Firestore console

3. **Check kiosk_id:**
   - If job has `kioskId`, it must match Pi's `KIOSK_ID` config
   - Or remove `kioskId` from job to allow any kiosk

4. **Check logs:**
   ```bash
   sudo journalctl -u vprint-print-server -n 100
   ```

### PDF Download Fails

1. **Check Firebase Storage CORS:**
   - Ensure CORS allows requests from Pi's IP
   - Or use signed URLs

2. **Check network:**
   ```bash
   ping google.com
   curl -I https://storage.googleapis.com/...
   ```

3. **Check credentials:**
   - Verify service account has Storage read access

### Print Fails

1. **Check printer:**
   ```bash
   lpstat -p Brother_HL-L5210DN
   echo "Test" | lp -d Brother_HL-L5210DN
   ```

2. **Check CUPS:**
   ```bash
   sudo systemctl status cups
   ```

3. **Check permissions:**
   - User must be in `lpadmin` group
   - Check `/var/log/cups/error_log`

## Production Checklist

- [ ] Pi print server installed and configured
- [ ] CUPS printer configured and tested
- [ ] Firebase credentials installed securely
- [ ] Systemd service enabled and running
- [ ] Firestore rules allow service account updates
- [ ] Storage CORS configured (if needed)
- [ ] Logs directory writable
- [ ] Network connectivity verified
- [ ] Test print job processed successfully
- [ ] Error handling verified
- [ ] Monitoring setup (logs, alerts)

## Next Steps

1. Deploy Pi print server to production
2. Update backend to mark jobs as `'ready'` after token validation
3. Monitor first few print jobs
4. Set up log rotation for `/var/log/vprint-print-server.log`
5. Configure alerts for failed jobs (optional)


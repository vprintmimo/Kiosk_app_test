# Fix Firebase Permissions Errors

## Problem
Your kiosk app is getting "Missing or insufficient permissions" errors because:
1. The Firestore rules require authentication for most operations
2. The kiosk needs to work **anonymously** (no user login)
3. The kiosk document doesn't exist in Firebase yet

## Solution (3 Steps)

### Step 1: Update Firebase Rules

Go to **Firebase Console** → **Firestore Database** → **Rules** tab

**Copy and paste** the rules from `FIREBASE_RULES_FIRESTORE_FIXED.txt` into the Firebase Console.

Key changes:
- ✅ `kiosks` collection: Public read access
- ✅ `printJobs` collection: Public read access
- ✅ `printJobs` updates: Anonymous status updates allowed

Click **"Publish"** to save.

---

### Step 2: Create Kiosk Document

Go to **Firebase Console** → **Firestore Database** → **Data** tab

1. Click **"Start collection"**
2. Collection ID: `kiosks`
3. Document ID: `KIOSK_001` (or use your `.env.local` value)
4. Add these fields:

```javascript
{
  "id": "KIOSK_001",
  "name": "Library Kiosk 1",
  "location": "Main Library",
  "printerStatus": "ready",
  "printerModel": "Brother HL-L5210DN",
  "isActive": true,
  "lastMaintenance": [Current timestamp],
  "createdAt": [Current timestamp],
  "enabledAt": [Current timestamp],
  "advertisements": [],
  "statistics": {
    "totalPrintJobs": 0,
    "successfulPrints": 0,
    "failedPrints": 0,
    "totalRevenue": 0,
    "averagePrintTime": 0,
    "uptime": 0,
    "paperJams": 0,
    "maintenanceCount": 0
  }
}
```

**Field Types:**
- Strings: `id`, `name`, `location`, `printerStatus`, `printerModel`
- Boolean: `isActive`
- Timestamp: `lastMaintenance`, `createdAt`, `enabledAt`
- Array: `advertisements`
- Map: `statistics`

Click **"Save"**

---

### Step 3: Enable Anonymous Authentication (Optional but Recommended)

Go to **Firebase Console** → **Authentication** → **Sign-in method** tab

1. Click **"Anonymous"**
2. Toggle **"Enable"**
3. Click **"Save"**

This allows the kiosk to use anonymous auth tokens instead of being completely unauthenticated.

---

### Step 4: Create Test Print Job (Optional)

To test the token input, create a sample print job:

Go to **Firestore Database** → **Data** tab

1. Click **"Start collection"** (or add to existing)
2. Collection ID: `printJobs`
3. Document ID: Auto-generate
4. Add these fields:

```javascript
{
  "token": "123456",
  "qrCode": "TEST-QR-001",
  "documentUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
  "documentName": "test-document.pdf",
  "status": "pending",
  "printSettings": {
    "copies": 1,
    "color": false,
    "duplex": false,
    "paperSize": "A4",
    "orientation": "portrait"
  },
  "createdAt": [Current timestamp],
  "userId": "test-user",
  "paymentStatus": "completed",
  "amount": 5.00
}
```

Click **"Save"**

Now you can test with token `123456`

---

## Verify Fix

1. **Refresh your app** in browser
2. The logs should now show:
   - ✅ Kiosk settings loaded
   - ✅ No permission errors
3. Try entering token `123456` to test

---

## Additional Notes

### If Admin Login Still Fails

The admin panel requires **Email/Password authentication**:

1. Go to **Firebase Console** → **Authentication** → **Users** tab
2. Click **"Add user"**
3. Email: `kiosk1.visionprinttt@gmail.com` (from your `.env.local`)
4. Password: Create a secure password
5. Click **"Add user"**

### Check Current Kiosk ID

Your app uses: Check `.env.local` for `NEXT_PUBLIC_KIOSK_ID`

If not set, it defaults to `KIOSK_001`

---

## Summary

✅ **Step 1:** Update Firestore rules (copy from `FIREBASE_RULES_FIRESTORE_FIXED.txt`)  
✅ **Step 2:** Create kiosk document in Firestore  
✅ **Step 3:** Enable anonymous auth (optional)  
✅ **Step 4:** Create test print job (optional)  

All errors should be resolved after these steps!

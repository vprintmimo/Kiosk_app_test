# Firebase Setup Guide for VPrint Kiosk

This guide will walk you through setting up Firebase for your printing kiosk system.

## Prerequisites

- A Google account
- Access to [Firebase Console](https://console.firebase.google.com)
- Basic understanding of Firebase services

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click "Add project"
3. Enter project name: `vprint-kiosk` (or your preferred name)
4. Enable Google Analytics (optional)
5. Click "Create project"

## Step 2: Register Web App

1. In your Firebase project, click the web icon `</>`
2. Register app nickname: `Kiosk Web App`
3. Check "Also set up Firebase Hosting" (optional)
4. Click "Register app"
5. Copy the Firebase configuration object

## Step 3: Enable Authentication

1. In Firebase Console, go to **Authentication**
2. Click "Get started"
3. Select **Email/Password** from Sign-in methods
4. Enable it and save

### Create Admin User

1. Go to **Authentication > Users**
2. Click "Add user"
3. Enter admin email and password
4. Save the credentials securely

**Recommended Admin Email Format:**
```
admin@yourdomain.com
```

## Step 4: Set Up Firestore Database

1. Go to **Firestore Database**
2. Click "Create database"
3. Select **Start in production mode**
4. Choose your region (closest to your kiosk location)

### Create Collections

#### Collection: `printJobs`

Create a sample document:

```javascript
// Document ID: auto-generated
{
  token: "123456",
  qrCode: "VPRINT-TEST-QR-001",
  documentUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
  documentName: "test-document.pdf",
  status: "pending",
  printSettings: {
    copies: 1,
    color: false,
    duplex: false,
    paperSize: "A4",
    orientation: "portrait"
  },
  createdAt: [Firebase Timestamp - use serverTimestamp()],
  userId: "test_user_001",
  paymentStatus: "completed",
  amount: 5.00
}
```

#### Collection: `kiosks`

Create a document with ID matching your KIOSK_ID (e.g., `KIOSK_001`):

```javascript
// Document ID: KIOSK_001
{
  name: "Library Kiosk 1",
  location: "Main Library, 2nd Floor",
  printerStatus: "ready",
  printerModel: "HP LaserJet Pro M404dn",
  lastMaintenance: [Firebase Timestamp],
  lastStatusUpdate: [Firebase Timestamp],
  isActive: true,
  advertisements: [
    {
      id: "ad1",
      imageUrl: "https://via.placeholder.com/1200x300/667eea/ffffff?text=Student+Discount",
      title: "Student Discount Available!",
      duration: 5,
      link: "https://example.com",
      isActive: true
    },
    {
      id: "ad2",
      imageUrl: "https://via.placeholder.com/1200x300/764ba2/ffffff?text=Fast+Printing",
      title: "Fast & Reliable Printing",
      duration: 5,
      isActive: true
    }
  ]
}
```

## Step 5: Configure Firestore Security Rules

Go to **Firestore Database > Rules** and paste:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Print Jobs - Read by anyone, Write by authenticated users only
    match /printJobs/{jobId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update: if request.auth != null || 
                       (resource.data.status == 'pending' && 
                        request.resource.data.status in ['processing', 'printing']);
      allow delete: if request.auth != null;
    }
    
    // Kiosks - Read by anyone, Write by authenticated users only
    match /kiosks/{kioskId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    // Admin users collection (optional)
    match /admins/{adminId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

Click "Publish" to save the rules.

## Step 6: Set Up Firebase Storage

1. Go to **Storage**
2. Click "Get started"
3. Select **Start in production mode**
4. Choose same region as Firestore

### Configure Storage Rules

Go to **Storage > Rules** and paste:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    // Documents folder - Read by anyone, Write by authenticated
    match /documents/{documentId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    // Advertisements folder
    match /advertisements/{adId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

## Step 7: Create Test Documents

### Upload Test Document to Storage

1. Go to **Storage**
2. Create a folder named `documents`
3. Upload a test PDF file
4. Copy the download URL
5. Use this URL in your test `printJobs` document

## Step 8: Configure Environment Variables

Create `.env.local` file in your project root:

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:xxxxxxxxxxxxx

# Kiosk Configuration
NEXT_PUBLIC_KIOSK_ID=KIOSK_001
NEXT_PUBLIC_ADMIN_SECRET_SEQUENCE=5
NEXT_PUBLIC_IDLE_TIMEOUT=60000
```

**Find your Firebase config:**
1. Go to Project Settings (gear icon)
2. Scroll to "Your apps"
3. Select your web app
4. Copy the config values

## Step 9: Test Your Setup

### Test 1: Firebase Connection
```bash
npm run dev
```
- Open http://localhost:3000
- Check browser console for Firebase initialization messages
- No errors = successful connection

### Test 2: Firestore Read
- Main screen should load without errors
- Advertisement carousel should appear (if configured)

### Test 3: Authentication
- Tap bottom-left corner 5 times
- Login with admin credentials
- Should see admin panel

### Test 4: Print Job
- Create a test print job in Firestore with status: "pending"
- Enter the token on kiosk
- Job should be retrieved and processed

## Step 10: Production Checklist

Before deploying to production:

- [ ] Change Firestore rules to production mode
- [ ] Create real admin accounts
- [ ] Remove test documents
- [ ] Configure proper error logging
- [ ] Set up Firebase billing (if needed)
- [ ] Enable Firebase App Check (security)
- [ ] Configure custom domain
- [ ] Set up monitoring and alerts
- [ ] Test on actual kiosk hardware
- [ ] Document printer setup process

## Common Issues & Solutions

### Issue: "Permission denied" errors
**Solution:** Check Firestore and Storage security rules

### Issue: Documents not loading
**Solution:** Verify Storage CORS settings and document URLs

### Issue: Authentication fails
**Solution:** Ensure Email/Password is enabled in Authentication

### Issue: Can't read from Firestore
**Solution:** Check security rules allow read access

### Issue: Real-time updates not working
**Solution:** Verify WebSocket connections aren't blocked by firewall

## Advanced Configuration

### Enable Firestore Triggers (Optional)

Create Cloud Functions for automatic actions:

```javascript
// functions/index.js
const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

// Auto-cleanup completed jobs after 24 hours
exports.cleanupOldJobs = functions.pubsub
  .schedule('every 24 hours')
  .onRun(async (context) => {
    const db = admin.firestore();
    const cutoff = admin.firestore.Timestamp.fromDate(
      new Date(Date.now() - 24 * 60 * 60 * 1000)
    );
    
    const oldJobs = await db.collection('printJobs')
      .where('status', '==', 'completed')
      .where('printedAt', '<', cutoff)
      .get();
    
    const batch = db.batch();
    oldJobs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
  });
```

### Enable Firebase Analytics

Track kiosk usage:
1. Go to **Analytics**
2. Enable Analytics
3. Create custom events in your app

## Security Best Practices

1. **Never expose Firebase Admin SDK credentials**
2. **Use environment variables for all config**
3. **Implement proper security rules**
4. **Enable App Check in production**
5. **Regular security audits**
6. **Monitor authentication attempts**
7. **Set up billing alerts**
8. **Use service accounts for automation**

## Monitoring & Maintenance

### Set Up Alerts

1. Go to **Monitoring > Alerts**
2. Create alerts for:
   - High error rates
   - Excessive reads/writes
   - Authentication failures
   - Storage quota warnings

### Regular Maintenance

- Weekly: Check logs for errors
- Monthly: Review storage usage
- Quarterly: Audit security rules
- Yearly: Review and update dependencies

## Support

For Firebase-specific issues:
- [Firebase Documentation](https://firebase.google.com/docs)
- [Firebase Support](https://firebase.google.com/support)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/firebase)

---

**Next Steps:** Return to main README.md for application setup and deployment instructions.


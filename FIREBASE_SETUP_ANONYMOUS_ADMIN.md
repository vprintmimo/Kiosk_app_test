# Firebase Setup - Anonymous + Admin Authentication

## Overview
Your kiosk now uses **dual authentication**:
- 🔓 **Anonymous Auth** for public kiosk operations (print jobs, QR scanning)
- 🔐 **Email/Password Auth** for admin control panel

This allows you to remotely control kiosks while keeping them secure.

---

## Step 1: Enable Authentication Methods

### 1.1 Enable Anonymous Authentication
1. Open [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `visionprinttt-1fb8a`
3. Go to **Authentication** → **Sign-in method** tab
4. Find **Anonymous** → Click **Enable**
5. Click **Save**

### 1.2 Enable Email/Password Authentication
1. In same **Sign-in method** tab
2. Find **Email/Password** → Click **Enable**
3. ✅ Check "Email/Password"
4. ❌ Uncheck "Email link (passwordless sign-in)" (optional)
5. Click **Save**

### 1.3 Create Admin User
1. Go to **Authentication** → **Users** tab
2. Click **Add user**
3. Email: `kiosk1.visionprinttt@gmail.com`
4. Password: `[Choose a strong password - save it!]`
5. Click **Add user**

---

## Step 2: Update Firestore Security Rules

### 2.1 Copy New Rules
1. Go to **Firestore Database** → **Rules** tab
2. **Copy and paste** the rules from `FIREBASE_RULES_FIRESTORE_FIXED.txt`
3. Click **Publish**

### Key Features of New Rules:
- ✅ Anonymous users can read kiosks and print jobs
- ✅ Anonymous users can update print job status
- ✅ Admins have full read/write access
- ✅ Email-authenticated users are identified as admins

---

## Step 3: Create Kiosk Document

### 3.1 Create Kiosk in Firestore
1. Go to **Firestore Database** → **Data** tab
2. Click **Start collection** (or add to existing)
3. Collection ID: `kiosks`
4. Document ID: `KIOSK_001`

### 3.2 Add Fields
Add these fields with exact names and types:

| Field | Type | Value |
|-------|------|-------|
| `id` | string | `KIOSK_001` |
| `name` | string | `Library Kiosk 1` |
| `location` | string | `Main Library` |
| `printerStatus` | string | `ready` |
| `printerModel` | string | `Brother HL-L5210DN` |
| `isActive` | boolean | `true` |
| `lastMaintenance` | timestamp | [Click "Set to current time"] |
| `createdAt` | timestamp | [Click "Set to current time"] |
| `enabledAt` | timestamp | [Click "Set to current time"] |
| `advertisements` | array | [] (empty array) |
| `statistics` | map | See below ⬇️ |

### 3.3 Statistics Map Fields
Click **Add field** under `statistics` and add:

| Field | Type | Value |
|-------|------|-------|
| `totalPrintJobs` | number | `0` |
| `successfulPrints` | number | `0` |
| `failedPrints` | number | `0` |
| `totalRevenue` | number | `0` |
| `averagePrintTime` | number | `0` |
| `uptime` | number | `0` |
| `paperJams` | number | `0` |
| `maintenanceCount` | number | `0` |

Click **Save**

---

## Step 4: Create Admin Document (Optional but Recommended)

### 4.1 Create Admins Collection
1. In Firestore **Data** tab
2. Click **Start collection**
3. Collection ID: `admins`
4. Document ID: [Copy the UID from Authentication → Users tab]

### 4.2 Add Admin Fields
| Field | Type | Value |
|-------|------|-------|
| `email` | string | `kiosk1.visionprinttt@gmail.com` |
| `role` | string | `admin` (or `superadmin`) |
| `enabled` | boolean | `true` |
| `createdAt` | timestamp | [Current time] |

Click **Save**

---

## Step 5: Test Print Job (Optional)

Create a test print job to verify everything works:

1. Collection ID: `printJobs`
2. Document ID: [Auto-generate]
3. Add fields:

| Field | Type | Value |
|-------|------|-------|
| `token` | string | `123456` |
| `qrCode` | string | `TEST-QR-001` |
| `documentUrl` | string | `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf` |
| `documentName` | string | `test.pdf` |
| `status` | string | `pending` |
| `userId` | string | `test-user` |
| `paymentStatus` | string | `completed` |
| `amount` | number | `5.00` |
| `createdAt` | timestamp | [Current time] |
| `printSettings` | map | See below ⬇️ |

**printSettings map:**
| Field | Type | Value |
|-------|------|-------|
| `copies` | number | `1` |
| `color` | boolean | `false` |
| `duplex` | boolean | `false` |
| `paperSize` | string | `A4` |
| `orientation` | string | `portrait` |

---

## Step 6: Verify Setup

### 6.1 Restart Dev Server
```bash
# Stop current server (Ctrl+C)
npm run dev
```

### 6.2 Check Console Logs
You should see:
```
✅ [AuthService] anonymous:signin:success
✅ [KioskService] getKioskSettings:start
✅ [KioskService] subscribeToKiosk:update
```

### 6.3 Test Kiosk Mode
1. Try entering token `123456`
2. Should fetch and display the test print job

### 6.4 Test Admin Login
1. Tap bottom-left corner 5 times
2. Enter: `kiosk1.visionprinttt@gmail.com` / [your password]
3. Should see admin dashboard with all tabs

---

## How It Works

### Anonymous Users (Kiosk Mode)
```
App starts → Sign in anonymously → Can read/print jobs → Limited permissions
```

### Admin Users (Remote Control)
```
Tap secret button → Login with email/password → Full admin access → Logout → Back to anonymous
```

### Auth Flow Diagram
```
┌─────────────────────┐
│  Kiosk App Starts   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ Sign in Anonymously │◄──── Auto on app load
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Public Operations  │
│  - Scan QR          │
│  - Enter Token      │
│  - Print Jobs       │
└──────────┬──────────┘
           │
    (Admin taps secret button)
           │
           ▼
┌─────────────────────┐
│  Sign out anonymous │
│  Sign in as admin   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Admin Controls    │
│  - Settings         │
│  - Statistics       │
│  - Advertisements   │
└──────────┬──────────┘
           │
     (Admin logs out)
           │
           ▼
┌─────────────────────┐
│ Sign in anonymously │◄──── Auto restore
└──────────┬──────────┘
           │
           ▼
    Back to public mode
```

---

## Security Notes

✅ **Anonymous users can:**
- Read kiosk settings
- Read print jobs
- Update print job status (limited fields)
- View advertisements

❌ **Anonymous users CANNOT:**
- Modify kiosk settings
- Delete documents
- Access admin panel
- View all user data

✅ **Admin users can:**
- Everything anonymous can do
- Full admin control panel access
- Modify kiosk settings
- Manage advertisements
- View statistics and logs
- Delete/modify any data

---

## Troubleshooting

### "Missing or insufficient permissions"
- ✅ Check Anonymous auth is enabled
- ✅ Check Firestore rules are published
- ✅ Refresh browser

### Admin login fails
- ✅ Verify email/password in Firebase Console
- ✅ Check admin document exists in `admins` collection
- ✅ Ensure `enabled: true` and `role: 'admin'`

### Kiosk not loading
- ✅ Check `kiosks/KIOSK_001` document exists
- ✅ Verify console logs for auth success
- ✅ Check Firebase project ID in `.env.local`

---

## Summary Checklist

- [ ] Enable Anonymous Authentication
- [ ] Enable Email/Password Authentication
- [ ] Create admin user in Authentication
- [ ] Update Firestore rules
- [ ] Create kiosk document (`kiosks/KIOSK_001`)
- [ ] Create admin document (`admins/{uid}`)
- [ ] Create test print job (optional)
- [ ] Restart dev server
- [ ] Test kiosk operations
- [ ] Test admin login

---

**All done! Your kiosk now has secure dual authentication** 🎉

Public users can print → Admins can control remotely

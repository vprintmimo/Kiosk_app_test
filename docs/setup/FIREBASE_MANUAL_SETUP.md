# Firebase Manual Setup Guide

## ✅ Completed Steps
- [x] Firestore Rules deployed
- [x] Firebase CLI configured

## 🔧 Remaining Steps (Do in Firebase Console)

### Step 1: Enable Authentication

1. **Open Firebase Console**: https://console.firebase.google.com/project/visionprinttt-1fb8a/authentication
2. Click **"Get Started"** (if first time)
3. Go to **"Sign-in method"** tab

#### Enable Anonymous Auth:
- Find **"Anonymous"** provider
- Click to expand
- Toggle **"Enable"**
- Click **"Save"**

#### Enable Email/Password Auth:
- Find **"Email/Password"** provider  
- Click to expand
- Toggle **"Enable"** for Email/Password
- Click **"Save"**

---

### Step 2: Create Admin User

1. Stay in **Authentication** section
2. Click **"Users"** tab
3. Click **"Add user"** button
4. Enter:
   - **Email**: `kiosk1.visionprinttt@gmail.com`
   - **Password**: `[Choose a strong password and SAVE IT]`
5. Click **"Add user"**
6. **Copy the UID** (you'll need this next!)

---

### Step 3: Create Firestore Collections

#### 3.1 Create Kiosk Document

1. Go to **Firestore Database**: https://console.firebase.google.com/project/visionprinttt-1fb8a/firestore
2. Click **"Start collection"**
3. Collection ID: `kiosks`
4. Click **"Next"**
5. Document ID: `KIOSK_001`
6. Add fields (click "Add field" for each):

| Field Name | Type | Value |
|------------|------|-------|
| `id` | string | `KIOSK_001` |
| `name` | string | `Library Kiosk 1` |
| `location` | string | `Main Library` |
| `printerStatus` | string | `ready` |
| `printerModel` | string | `Brother HL-L5210DN` |
| `isActive` | boolean | `true` |
| `lastMaintenance` | timestamp | Click calendar icon → Now |
| `createdAt` | timestamp | Click calendar icon → Now |
| `enabledAt` | timestamp | Click calendar icon → Now |
| `advertisements` | array | (leave empty) |

7. Add **Map** field `statistics`:
   - Field: `statistics`
   - Type: **map**
   - Click the **+** icon next to it to add sub-fields:

| Sub-field | Type | Value |
|-----------|------|-------|
| `totalPrintJobs` | number | `0` |
| `successfulPrints` | number | `0` |
| `failedPrints` | number | `0` |
| `totalRevenue` | number | `0` |
| `averagePrintTime` | number | `0` |
| `uptime` | number | `0` |
| `paperJams` | number | `0` |
| `maintenanceCount` | number | `0` |

8. Click **"Save"**

---

#### 3.2 Create Admin Document

1. In Firestore Database, click **"Start collection"**
2. Collection ID: `admins`
3. Document ID: **[Paste the UID you copied from Step 2]**
4. Add fields:

| Field Name | Type | Value |
|------------|------|-------|
| `email` | string | `kiosk1.visionprinttt@gmail.com` |
| `role` | string | `admin` |
| `enabled` | boolean | `true` |
| `createdAt` | timestamp | Click calendar icon → Now |

5. Click **"Save"**

---

#### 3.3 Create Test Print Job (Optional)

1. Click **"Start collection"** (or add to existing)
2. Collection ID: `printJobs`
3. Document ID: **Auto-ID** (click auto-generate)
4. Add fields:

| Field Name | Type | Value |
|------------|------|-------|
| `token` | string | `123456` |
| `qrCode` | string | `TEST-QR-001` |
| `documentUrl` | string | `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf` |
| `documentName` | string | `test.pdf` |
| `status` | string | `pending` |
| `userId` | string | `test-user` |
| `paymentStatus` | string | `completed` |
| `amount` | number | `5` |
| `createdAt` | timestamp | Now |

5. Add **Map** field `printSettings`:

| Sub-field | Type | Value |
|-----------|------|-------|
| `copies` | number | `1` |
| `color` | boolean | `false` |
| `duplex` | boolean | `false` |
| `paperSize` | string | `A4` |
| `orientation` | string | `portrait` |

6. Click **"Save"**

---

### Step 4: Verify Setup

Check that you have created:
- [x] Anonymous auth enabled
- [x] Email/Password auth enabled
- [x] Admin user created
- [x] `kiosks/KIOSK_001` document
- [x] `admins/{uid}` document
- [x] `printJobs/[test-job]` document (optional)

---

### Step 5: Test Your App

1. **Start dev server**:
   ```bash
   npm run dev
   ```

2. **Check browser console** - Should see:
   ```
   ✅ [AuthService] anonymous:signin:success
   ✅ [KioskService] getKioskSettings:start
   ```

3. **Test token entry**:
   - Enter token: `123456`
   - Should display test print job

4. **Test admin login**:
   - Tap bottom-left corner 5 times
   - Enter credentials
   - Should see admin dashboard

---

## 📋 Quick Checklist

### Authentication:
- [ ] Anonymous enabled
- [ ] Email/Password enabled
- [ ] Admin user created (save password!)
- [ ] UID copied

### Firestore:
- [ ] `kiosks` collection → `KIOSK_001` document
- [ ] `admins` collection → `{uid}` document
- [ ] `printJobs` collection → test document

### Testing:
- [ ] `npm run dev` runs without errors
- [ ] Anonymous signin in console
- [ ] Kiosk settings load
- [ ] Token `123456` works
- [ ] Admin login works

---

## 🎉 Once Complete

Your kiosk will have:
- ✅ Anonymous authentication for public users
- ✅ Email/Password authentication for admins
- ✅ Secure Firestore rules deployed
- ✅ Kiosk document ready
- ✅ Test print job for verification

**Ready to print!** 🖨️

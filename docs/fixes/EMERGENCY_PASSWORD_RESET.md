# EMERGENCY PASSWORD RESET

## What Happened

I accidentally corrupted the user passwords when trying to fix the email verification issue. The `firebase auth:import` command messed up the password hashes.

**Error:** `auth/invalid-credential` - The password no longer works.

---

## IMMEDIATE FIX (2 minutes)

### Option 1: Reset Password via Firebase Console (EASIEST)

1. **Go to Firebase Console:**
   https://console.firebase.google.com/project/visionprinttt-1fb8a/authentication/users

2. **Find the user:**
   - Look for `kiosk1.visionprinttt@gmail.com`
   - Click the three dots menu (⋮) on the right
   - Click "Reset password"

3. **You'll get a password reset link:**
   - Open it in a browser
   - Set a new password (e.g., `KioskAdmin2025!`)
   - Save it somewhere safe

4. **Test login:**
   - Refresh your kiosk app
   - Login with the NEW password

---

### Option 2: Create a New Admin User (ALTERNATIVE)

If you can't reset the password, create a new admin:

1. **Go to Firebase Console:**
   https://console.firebase.google.com/project/visionprinttt-1fb8a/authentication/users

2. **Click "Add User" button**

3. **Fill in:**
   - Email: `kiosknew@gmail.com`
   - Password: `KioskAdmin2025!`
   - Click "Add User"

4. **Use this to login:**
   - Email: `kiosknew@gmail.com`
   - Password: `KioskAdmin2025!`

---

## What I Did Wrong

```bash
# This command corrupted the passwords:
firebase auth:import users.json --hash-algo=SCRYPT ...
```

The import/export process changed the password hashes, making them invalid. This is a known Firebase CLI issue when re-importing users.

---

## Prevention

**DON'T** use `firebase auth:import` to re-import existing users. It will corrupt passwords.

**DO** use Firebase Console for password resets.

---

## Alternative: Use Firebase Auth REST API

If you want to programmatically reset, use this Node.js script:

```javascript
const admin = require('firebase-admin');
admin.initializeApp();

async function resetPassword() {
  try {
    // Update user password
    await admin.auth().updateUser('LVVT4Q3WMxdTUJvJHJSfjsX1xCL2', {
      password: 'KioskAdmin2025!'
    });
    console.log('Password reset successfully!');
  } catch (error) {
    console.error('Error:', error);
  }
}

resetPassword();
```

But **Firebase Console is faster and easier**!

---

## After Fixing

Once you've reset the password or created a new user:

1. ✅ Refresh the app (Ctrl+Shift+R)
2. ✅ Login with new credentials
3. ✅ All the Firestore rules are already fixed
4. ✅ Advertisement management should work

---

## Summary

**The permissions are fixed!** The only issue is the corrupted password. Just reset it in Firebase Console and you're back in business!

🔗 **Firebase Console Link:**
https://console.firebase.google.com/project/visionprinttt-1fb8a/authentication/users

**Sorry for the inconvenience!** This was my mistake with the auth import command.

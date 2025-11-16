# Vercel Deployment - Quick Start 🚀

## Step-by-Step Instructions

### 1. Go to Vercel
👉 **https://vercel.com/new**

### 2. Import GitHub Repository
- Click **"Import Git Repository"**
- Select: **`Gowthamnitro5/printing_kiosk2`**
- Click **"Import"**

### 3. Configure Project Settings

**Keep these defaults (auto-detected):**
- Framework: **Next.js**
- Root Directory: `./`
- Build Command: `npm run build`
- Output Directory: `.next`
- Install Command: `npm install`

### 4. Add Environment Variables

Click **"Environment Variables"** and add these **10 variables**:

```env
NEXT_PUBLIC_FIREBASE_API_KEY
AIzaSyDL9QsGpgFgnGHxOBU9mqcZDGTGBRG--_I

NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
visionprinttt-1fb8a.firebaseapp.com

NEXT_PUBLIC_FIREBASE_PROJECT_ID
visionprinttt-1fb8a

NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
visionprinttt-1fb8a.firebasestorage.app

NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
171540706123

NEXT_PUBLIC_FIREBASE_APP_ID
1:171540706123:web:3b8d9b5e8578d86e1e6ece

NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
G-ZHSHQXK8PZ

NEXT_PUBLIC_KIOSK_ID
KIOSK_001

NEXT_PUBLIC_ADMIN_EMAILS
kiosk1.visionprinttt@gmail.com

NEXT_PUBLIC_DEBUG_LOGS
true
```

**For each variable:**
- ✅ Check: **Production**
- ✅ Check: **Preview** 
- ✅ Check: **Development**

### 5. Deploy!
Click **"Deploy"** button

Wait 2-3 minutes for build to complete...

---

## After Deployment

### Your App URL:
```
https://printing-kiosk2-[random].vercel.app
```

### ⚠️ IMPORTANT: Update Firebase
Add your Vercel URL to Firebase authorized domains:

1. Go to: https://console.firebase.google.com/project/visionprinttt-1fb8a/authentication/settings
2. Scroll to **"Authorized domains"**
3. Click **"Add domain"**
4. Enter: `printing-kiosk2-[your-random-id].vercel.app`
5. Click **"Add"**

Without this, Firebase Auth won't work on production!

---

## Test Your Deployment

1. ✅ Open your Vercel URL
2. ✅ Check if the kiosk interface loads
3. ✅ Try admin login: `workingadmin@gmail.com`
4. ✅ Test token entry with: `836960`

---

## Automatic Deployments

Every time you push to GitHub, Vercel automatically deploys:

```bash
git add .
git commit -m "Update feature"
git push
# ✨ Auto-deploys to Vercel!
```

---

## Troubleshooting

### Build Failed?
- Check all 10 environment variables are added
- View logs in Vercel dashboard
- Verify GitHub repo is accessible

### Firebase Auth Error?
- Did you add Vercel domain to Firebase authorized domains?
- Check environment variables are correct

### 404 Error?
- Clear browser cache
- Check if build completed successfully
- Verify URL is correct

---

## Need Help?

View full deployment guide: `VERCEL_DEPLOYMENT.md`

Your repository: https://github.com/Gowthamnitro5/printing_kiosk2

Good luck! 🎉

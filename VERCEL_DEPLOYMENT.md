# Vercel Deployment Guide

## Quick Deploy via Dashboard (EASIEST)

### Step 1: Go to Vercel Dashboard
👉 https://vercel.com/new

### Step 2: Import Your GitHub Repository
1. Click "Add New..." → "Project"
2. Select "Import Git Repository"
3. Choose: `Gowthamnitro5/printing_kiosk2`
4. Click "Import"

### Step 3: Configure Project
- **Framework Preset:** Next.js (auto-detected)
- **Root Directory:** `./`
- **Build Command:** `npm run build` (auto-detected)
- **Output Directory:** `.next` (auto-detected)
- **Install Command:** `npm install` (auto-detected)

### Step 4: Add Environment Variables
Click "Environment Variables" and add these:

```
NEXT_PUBLIC_FIREBASE_API_KEY = AIzaSyDL9QsGpgFgnGHxOBU9mqcZDGTGBRG--_I
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = visionprinttt-1fb8a.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID = visionprinttt-1fb8a
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = visionprinttt-1fb8a.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = 171540706123
NEXT_PUBLIC_FIREBASE_APP_ID = 1:171540706123:web:3b8d9b5e8578d86e1e6ece
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID = G-ZHSHQXK8PZ
NEXT_PUBLIC_KIOSK_ID = KIOSK_001
NEXT_PUBLIC_ADMIN_EMAILS = kiosk1.visionprinttt@gmail.com
NEXT_PUBLIC_DEBUG_LOGS = true
```

**Environment:** Select "Production, Preview, and Development" for all

### Step 5: Deploy
Click "Deploy" and wait ~2-3 minutes

---

## Alternative: Deploy via CLI

If you prefer command line:

```bash
# Already done: vercel project linked
vercel --prod
```

But you still need to add environment variables via dashboard first.

---

## After Deployment

### Your App Will Be Live At:
```
https://vprint-kiosk-[random-id].vercel.app
```

### Custom Domain (Optional):
1. Go to Project Settings → Domains
2. Add your custom domain
3. Update DNS records as instructed

---

## Automatic Deployments

Once set up, every push to `main` branch will automatically deploy to production!

```bash
git add .
git commit -m "Update feature"
git push
# Vercel automatically deploys!
```

---

## Environment Variables Already Set

The Vercel CLI has already been run once, so your project is linked. Now:

1. **Go to:** https://vercel.com/dashboard
2. **Find project:** `vprint-kiosk`
3. **Go to:** Settings → Environment Variables
4. **Add all variables** listed in Step 4 above
5. **Redeploy** from the Deployments tab

---

## Firebase Domain Configuration

After deployment, add your Vercel domain to Firebase:

1. **Go to:** https://console.firebase.google.com/project/visionprinttt-1fb8a/authentication/settings
2. **Authorized domains** section
3. **Add domain:** `vprint-kiosk-[your-id].vercel.app`
4. Click "Add"

This allows Firebase Auth to work on your deployed site.

---

## Monitoring & Logs

View deployment logs and errors:
- **Dashboard:** https://vercel.com/dashboard
- **Project:** vprint-kiosk
- **Tab:** Deployments → Click any deployment → View logs

---

## Troubleshooting

### Build Fails
- Check environment variables are set correctly
- View build logs in Vercel dashboard
- Ensure all dependencies are in package.json

### Firebase Auth Not Working
- Add Vercel domain to Firebase authorized domains
- Check NEXT_PUBLIC_* environment variables are set

### 404 Errors
- Verify pages exist in `app/` directory
- Check Next.js routing configuration

---

## Production Checklist

✅ Environment variables added  
✅ Firebase domain authorized  
✅ Custom domain configured (optional)  
✅ HTTPS enabled (automatic)  
✅ Automatic deployments enabled  

Your VPrint Kiosk is now live! 🎉

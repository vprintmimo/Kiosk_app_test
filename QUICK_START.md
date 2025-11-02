# Quick Start Guide - VPrint Kiosk

Get your printing kiosk up and running in 30 minutes!

## 📋 Prerequisites Checklist

Before starting, ensure you have:
- [ ] Node.js 18+ installed
- [ ] Firebase account created
- [ ] Brother HL-L5210DN printer (or compatible)
- [ ] Touchscreen monitor (recommended)
- [ ] Webcam for QR scanning
- [ ] Internet connection
- [ ] Domain/hosting (for production)

## 🚀 5-Step Setup

### Step 1: Install Dependencies (5 min)

```bash
# Navigate to project directory
cd "printing kiosk lockdown"

# Install dependencies
npm install
```

### Step 2: Configure Firebase (10 min)

1. **Create Firebase Project**
   - Go to https://console.firebase.google.com
   - Click "Add project"
   - Name it "vprint-kiosk"
   - Follow the wizard

2. **Set up Authentication**
   - Enable Email/Password authentication
   - Create admin user

3. **Create Firestore Collections**
   
   Create `kiosks/KIOSK_001`:
   ```json
   {
     "name": "Test Kiosk",
     "location": "Main Campus",
     "printerModel": "Brother HL-L5210DN",
     "printerStatus": "ready",
     "isActive": true,
     "createdAt": [timestamp],
     "enabledAt": [timestamp],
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

   Create test `printJobs` document:
   ```json
   {
     "token": "123456",
     "qrCode": "TEST-QR-001",
     "documentUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
     "documentName": "test.pdf",
     "status": "pending",
     "printSettings": {
       "copies": 1,
       "color": false,
       "duplex": false,
       "paperSize": "A4",
       "orientation": "portrait"
     },
     "createdAt": [timestamp],
     "userId": "test_user",
     "paymentStatus": "completed",
     "amount": 5.00
   }
   ```

4. **Configure Environment**
   
   Create `.env.local`:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   
   NEXT_PUBLIC_KIOSK_ID=KIOSK_001
   NEXT_PUBLIC_ADMIN_SECRET_SEQUENCE=5
   NEXT_PUBLIC_IDLE_TIMEOUT=60000
   ```

### Step 3: Set Up Printer (10 min)

1. **Connect Brother HL-L5210DN to network**
   - Plug in Ethernet cable
   - Power on printer
   - Note IP address from configuration page

2. **Install on your system**
   
   Windows:
   ```powershell
   Add-Printer -Name "Brother HL-L5210DN" -DriverName "Brother HL-L5210DN series" -PortName "IP_192.168.1.50"
   ```
   
   Linux:
   ```bash
   sudo apt-get install cups
   # Add printer via http://localhost:631
   ```

3. **Set as default printer**

### Step 4: Run Development Server (2 min)

```bash
npm run dev
```

Open http://localhost:3000

### Step 5: Test Everything (3 min)

#### Test Token Entry
1. Click "Enter Token"
2. Type: `123456`
3. Should fetch test print job

#### Test QR Scanner
1. Click "Scan QR Code"
2. Allow camera access
3. Scan QR code with "TEST-QR-001"

#### Test Admin Panel
1. Tap bottom-left corner 5 times quickly
2. Login with admin credentials
3. Explore dashboard, settings, statistics

## 🎯 Common First-Time Issues

### Issue: Firebase connection error
**Solution:**
- Double-check `.env.local` values
- Ensure Firebase project is active
- Check Firestore security rules

### Issue: Camera not working
**Solution:**
- Use HTTPS (localhost is OK)
- Allow camera permissions
- Check if camera is being used by other apps

### Issue: Print not working
**Solution:**
- Verify printer is online
- Check printer is set as default
- Ensure document URL is accessible
- Check browser console for errors

### Issue: Admin panel won't open
**Solution:**
- Tap corner exactly 5 times
- Check NEXT_PUBLIC_ADMIN_SECRET_SEQUENCE in .env.local
- Clear browser cache

## 📊 Understanding the Admin Panel

### Dashboard Tab
- **Overview:** Quick stats and kiosk status
- **Quick Actions:** Change printer status, refresh
- **Uptime:** Shows how long kiosk has been running

### Statistics Tab
- **Detailed Stats:** Filter by date range
- **Export Data:** Download stats as JSON
- **Performance Metrics:** Success rates, revenue

### Settings Tab
- **Kiosk Info:** Name, location, ID
- **Printer Config:** Model, status, maintenance
- **System Info:** Enable time, created date

### Advertisements Tab
- **Add Ads:** Upload images or videos
- **Manage:** Enable/disable, edit, delete
- **Preview:** See how ads will appear

### Logs Tab
- **Activity Monitor:** All kiosk activities
- **Filter:** By type (info, success, warning, error)
- **Export:** Download logs for analysis

## 🔧 Essential Configuration

### Kiosk Settings (Admin Panel → Settings)

1. **Set Kiosk Name**
   - Example: "Library Kiosk 1"
   
2. **Set Location**
   - Example: "Main Library, 2nd Floor"

3. **Configure Printer**
   - Model: Brother HL-L5210DN
   - Status: ready

4. **Save Settings**

### Add Advertisements (Admin Panel → Ads)

1. Click "Add New"
2. Upload image or video
3. Set duration (5-10 seconds recommended)
4. Add title
5. Save

## 📱 For Production Deployment

### Quick Deploy to Vercel (Easiest)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Add environment variables in Vercel dashboard
# Deploy to production
vercel --prod
```

### Kiosk Mode Setup

Windows (Edge):
```powershell
msedge --kiosk https://your-domain.com --edge-kiosk-type=fullscreen
```

Linux (Chrome):
```bash
chromium-browser --kiosk https://your-domain.com
```

## 📚 Next Steps

Once basic setup is complete:

1. **Read Full Documentation**
   - [Firebase Setup](./FIREBASE_SETUP.md) - Detailed Firebase config
   - [Brother Printer Setup](./BROTHER_PRINTER_SETUP.md) - Printer optimization
   - [Kiosk Setup Guide](./KIOSK_SETUP_GUIDE.md) - Hardware setup
   - [Deployment Guide](./DEPLOYMENT.md) - Production deployment

2. **Customize Your Kiosk**
   - Update colors in `tailwind.config.js`
   - Modify branding in components
   - Add custom advertisements

3. **Set Up Monitoring**
   - Enable Firebase Analytics
   - Set up error logging
   - Configure uptime monitoring

4. **Train Staff**
   - How to access admin panel
   - How to handle printer issues
   - How to add/remove advertisements
   - How to view statistics

## 🆘 Getting Help

### Documentation
- README.md - Main documentation
- FIREBASE_SETUP.md - Firebase details
- BROTHER_PRINTER_SETUP.md - Printer specifics
- PROJECT_STRUCTURE.md - Code architecture

### Support
- Check browser console for errors
- Review Firebase console for data issues
- Test with the sample print job
- Verify all environment variables

## ✅ Launch Checklist

Before going live:
- [ ] All environment variables set
- [ ] Firebase collections created
- [ ] Admin user created and tested
- [ ] Printer connected and working
- [ ] Test print job successful
- [ ] Camera permissions granted
- [ ] Advertisements added
- [ ] Kiosk settings configured
- [ ] Admin panel accessible
- [ ] Statistics tracking working
- [ ] Idle screen tested
- [ ] Error handling tested
- [ ] Backup plan in place

## 🎉 You're Ready!

Your VPrint Kiosk is now configured and ready to use!

**Default Test Credentials:**
- Token: `123456`
- QR Code: `TEST-QR-001`

**Admin Access:**
- Tap bottom-left corner 5 times
- Use your Firebase admin credentials

**Need Help?**
Refer to the detailed documentation files or check the troubleshooting sections.

---

**Happy Printing! 🖨️**


# 🚀 One-Command Setup Script

## Copy-Paste Commands for Quick Setup

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Create Environment File

**Copy this and fill in your Firebase values:**

```bash
# Create .env.local file
cat > .env.local << 'EOF'
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key_here
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Kiosk Configuration
NEXT_PUBLIC_KIOSK_ID=KIOSK_001
NEXT_PUBLIC_ADMIN_SECRET_SEQUENCE=5
NEXT_PUBLIC_IDLE_TIMEOUT=60000
EOF
```

### Step 3: Run Development Server

```bash
npm run dev
```

That's it! Open http://localhost:3000

## 📝 Test Data for Firebase

### Create Kiosk Document

**Collection:** `kiosks`  
**Document ID:** `KIOSK_001`

```json
{
  "name": "Main Library Kiosk",
  "location": "Main Library, 2nd Floor",
  "printerModel": "Brother HL-L5210DN",
  "printerStatus": "ready",
  "isActive": true,
  "createdAt": "TIMESTAMP",
  "enabledAt": "TIMESTAMP",
  "lastMaintenance": "TIMESTAMP",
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

### Create Test Print Job

**Collection:** `printJobs`  
**Document ID:** Auto-generated

```json
{
  "token": "123456",
  "qrCode": "VPRINT-TEST-001",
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
  "createdAt": "TIMESTAMP",
  "userId": "test_user_001",
  "paymentStatus": "completed",
  "amount": 5.00
}
```

## 🔑 Testing Credentials

### Default Test Token
```
Token: 123456
QR Code: VPRINT-TEST-001
```

### Admin Access
```
1. Tap bottom-left corner 5 times
2. Login with your Firebase admin credentials
```

## ✅ Verification Checklist

Run through these tests:

```bash
# 1. Check if app runs
npm run dev

# 2. Visit http://localhost:3000
# Should see: Main kiosk interface with ad carousel

# 3. Test Token Input
# Enter: 123456
# Should: Fetch and display test print job

# 4. Test QR Scanner
# Click: "Scan QR Code"
# Should: Activate camera

# 5. Test Admin Panel
# Tap: Bottom-left corner 5 times
# Should: Open admin login

# 6. Test Admin Login
# Use: Your Firebase admin credentials
# Should: Show admin dashboard

# 7. Verify all admin tabs
# Dashboard → Statistics → Settings → Ads → Logs
# All should load without errors
```

## 🏗️ Build for Production

```bash
# Build application
npm run build

# Test production build
npm start

# Deploy to Vercel
npm install -g vercel
vercel
```

## 🖨️ Brother Printer Quick Setup

### Windows
```powershell
# Add printer (replace IP with your printer's IP)
Add-Printer -Name "Brother HL-L5210DN" -DriverName "Brother HL-L5210DN series" -PortName "IP_192.168.1.50"

# Set as default
$printer = Get-Printer -Name "Brother HL-L5210DN"
Set-Printer -Name $printer.Name -SetDefault
```

### Linux
```bash
# Install CUPS
sudo apt-get update && sudo apt-get install cups

# Access CUPS web interface
xdg-open http://localhost:631

# Add printer through web interface
# Select: AppSocket/HP JetDirect
# Connection: socket://PRINTER_IP:9100
```

## 🎯 Common Commands

```bash
# Development
npm run dev

# Build
npm run build

# Start production server
npm start

# Lint code
npm run lint

# Clear cache and reinstall
rm -rf node_modules .next
npm install
```

## 📱 Launch in Kiosk Mode

### Windows (Edge)
```powershell
# Create desktop shortcut
$url = "http://localhost:3000"
$WshShell = New-Object -comObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$Home\Desktop\VPrint-Kiosk.lnk")
$Shortcut.TargetPath = "msedge.exe"
$Shortcut.Arguments = "--kiosk $url --edge-kiosk-type=fullscreen"
$Shortcut.Save()
```

### Linux (Chrome)
```bash
# Create launcher script
cat > ~/start-kiosk.sh << 'EOF'
#!/bin/bash
chromium-browser --kiosk http://localhost:3000 --disable-infobars --disable-session-crashed-bubble
EOF

chmod +x ~/start-kiosk.sh
./start-kiosk.sh
```

## 🔧 Troubleshooting Commands

```bash
# Check Node version (should be 18+)
node --version

# Check npm version
npm --version

# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check for port conflicts
# Windows
netstat -ano | findstr :3000

# Linux/Mac
lsof -i :3000
```

## 📊 Health Check

```bash
# Check if all dependencies are installed
npm ls

# Check for outdated packages
npm outdated

# Run type checking
npx tsc --noEmit

# Check build
npm run build
```

## 🎉 You're Done!

If all commands ran successfully, your kiosk is ready!

**Next:** Open http://localhost:3000 and test everything!

## 📚 Need More Help?

- **Quick Start:** See `QUICK_START.md`
- **Firebase:** See `FIREBASE_SETUP.md`
- **Printer:** See `BROTHER_PRINTER_SETUP.md`
- **Full Docs:** See `README.md`
- **Summary:** See `PROJECT_SUMMARY.md`

---

**Questions?** Check the documentation or review browser console for errors.


# Capacitor Android Setup Guide

This guide covers the complete setup process for the VPrint Kiosk native Android app using Capacitor.

## Prerequisites

- Node.js 18+ installed
- Android Studio installed
- Java JDK 17+ installed
- Physical Android device or emulator

## 1. Build the Web App

```bash
# Set environment variable for Capacitor build
$env:BUILD_MODE = "capacitor"  # PowerShell
# or
export BUILD_MODE=capacitor     # Linux/Mac

# Build Next.js for static export
npm run build
```

This creates the `out` folder with your static web app.

## 2. Sync with Android Platform

```bash
# Sync web assets to Android
npx cap sync android
```

This copies the `out` folder to `android/app/src/main/assets/public/`

## 3. Open in Android Studio

```bash
npx cap open android
```

This opens the Android project in Android Studio.

## 4. Configure Android Build

### Update `android/app/build.gradle`

No special permissions needed for printing, but ensure these settings:

```gradle
android {
    compileSdk 34
    
    defaultConfig {
        applicationId "com.vprint.kiosk"
        minSdk 23
        targetSdk 34
        versionCode 1
        versionName "1.0"
    }
    
    buildTypes {
        release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
```

### Permissions (AndroidManifest.xml)

The following permission is already included:

```xml
<uses-permission android:name="android.permission.INTERNET" />
```

**Note:** Android printing uses the system Print Service and doesn't require additional permissions.

## 5. Build APK

### Debug Build (for testing)

```bash
cd android
./gradlew assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`

### Release Build (for production)

1. Create keystore:

```bash
keytool -genkey -v -keystore vprint-release.keystore -alias vprint -keyalg RSA -keysize 2048 -validity 10000
```

2. Update `android/app/build.gradle`:

```gradle
android {
    signingConfigs {
        release {
            storeFile file('../../vprint-release.keystore')
            storePassword 'YOUR_STORE_PASSWORD'
            keyAlias 'vprint'
            keyPassword 'YOUR_KEY_PASSWORD'
        }
    }
    
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
```

3. Build release APK:

```bash
cd android
./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release.apk`

## 6. Install on Device

### Via USB (ADB)

```bash
# Debug build
adb install android/app/build/outputs/apk/debug/app-debug.apk

# Release build
adb install android/app/build/outputs/apk/release/app-release.apk
```

### Via Android Studio

1. Connect device via USB
2. Enable USB debugging on device
3. Click "Run" in Android Studio

### Direct Install

1. Transfer APK to device
2. Enable "Install from unknown sources" in Settings
3. Tap APK file to install

## 7. Configure for Kiosk Mode

### Option A: Fully Kiosk Browser (Recommended)

1. Install Fully Kiosk Browser from Play Store
2. Configure kiosk settings:
   - **Start URL:** Use the APK (not web URL)
   - **Kiosk Mode:** Enable
   - **Movement Detection:** Enable for auto-wake
   - **Remote Admin:** Optional

### Option B: Native Android Kiosk Mode

1. Go to **Settings → Security → Screen Pinning**
2. Enable Screen Pinning
3. Open VPrint Kiosk app
4. Tap Overview button (square)
5. Tap pin icon on VPrint app

### Option C: Device Owner Mode (Best for Production)

Requires factory reset:

```bash
# 1. Factory reset device
# 2. During setup, skip all accounts
# 3. Enable USB debugging
# 4. Connect to computer

# 5. Set device owner
adb shell dpm set-device-owner com.vprint.kiosk/.AdminReceiver

# 6. Configure lock task mode in app
```

## 8. Configure Firebase

Update your Firebase config:

```typescript
// .env.local
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_KIOSK_ID=ANDROID_TAB_001
```

**Important:** Rebuild the app after changing environment variables:

```bash
$env:BUILD_MODE = "capacitor"
npm run build
npx cap sync android
```

## 9. Connect Printer

### Brother HL-L5210DN Setup

1. **Connect to Same WiFi:**
   - Tablet: Settings → WiFi → Connect to your network
   - Printer: Print network config sheet to verify

2. **Add Printer:**
   - Android Settings → Connected devices → Connection preferences → Printing
   - Tap "Add service" if needed
   - Brother printer should auto-discover

3. **Test Print:**
   - Open any document
   - Tap Share → Print
   - Select Brother printer
   - Verify it prints

4. **Configure in VPrint App:**
   - Launch VPrint Kiosk app
   - Scan QR code
   - Tap "Print Now"
   - Print dialog will show with Brother printer
   - Select printer and confirm

## 10. Print Settings

The app supports these print settings:

- **Copies:** 1-99
- **Orientation:** Portrait, Landscape
- **Color:** Color, Grayscale
- **Duplex:** Off, Long Edge
- **Paper Size:** A4, Letter

Settings are configured during payment and automatically applied.

## 11. Silent Printing

### How It Works

1. App detects native Android platform
2. Uses Capacitor Print Plugin instead of browser print
3. Plugin uses Android Print Service API
4. System print dialog appears (required by Android)
5. User selects printer and confirms
6. Print job sent directly to printer

### True Silent Printing (No Dialog)

Android security requires user confirmation for printing. To bypass:

**Option 1: Custom Print Service**

Create a custom Print Service that auto-confirms:

```java
// Requires user to install and enable your print service
// Settings → Connected devices → Printing → Your Service
```

**Option 2: Accessibility Service**

Use Accessibility Service to auto-tap "Print" button:

```java
// Requires BIND_ACCESSIBILITY_SERVICE permission
// User must enable in Settings → Accessibility
```

**Option 3: Device Owner Mode**

With Device Owner, you can silently print:

```java
// Requires device owner status
// See Option C in section 7
```

## 12. Troubleshooting

### App Won't Build

```bash
# Clean and rebuild
cd android
./gradlew clean
./gradlew build
```

### Print Plugin Not Found

```bash
# Ensure plugin is registered in MainActivity.java
# Check android/app/src/main/java/com/vprint/kiosk/MainActivity.java
```

### Printer Not Showing

1. Verify WiFi connection
2. Check printer is on same network
3. Go to Settings → Printing → Refresh
4. Try manual IP: Add printer by IP address

### APK Too Large

1. Enable ProGuard in release build
2. Remove unused dependencies
3. Enable code splitting

### Web Assets Not Updating

```bash
# Force sync
npx cap sync android --force
```

## 13. Development Workflow

1. Make changes to web app
2. Build for Capacitor: `BUILD_MODE=capacitor npm run build`
3. Sync: `npx cap sync android`
4. Test in Android Studio or device

### Live Reload (Development)

```bash
# 1. Start Next.js dev server
npm run dev

# 2. Update capacitor.config.ts
server: {
  url: 'http://192.168.1.100:3000',  // Your computer's IP
  cleartext: true
}

# 3. Sync and run
npx cap sync android
npx cap run android
```

## 14. Production Checklist

- [ ] Build release APK with signing
- [ ] Test on actual Lenovo Tab M9
- [ ] Verify Brother printer connection
- [ ] Test all print settings (copies, orientation, etc)
- [ ] Configure kiosk mode
- [ ] Set up auto-start on boot
- [ ] Test QR code scanning
- [ ] Verify Firebase connectivity
- [ ] Test offline behavior
- [ ] Configure tablet power settings (no sleep)
- [ ] Physically secure tablet
- [ ] Document printer IP address
- [ ] Back up keystore file

## 15. Updates & Maintenance

### Push New Version

1. Build new release APK with incremented version
2. Transfer to tablet via USB/cloud
3. Uninstall old version (or upgrade in place)
4. Install new APK
5. Reconfigure kiosk mode if needed

### Remote Update (Advanced)

Use Google Play Console or Firebase App Distribution:

- Upload APK to internal testing
- Install Play Store on tablet
- Updates download automatically

## Support

For issues:
1. Check Android Studio Logcat
2. Enable Chrome DevTools: chrome://inspect
3. Review Firebase logs
4. Check printer network connectivity

---

## Next Steps

1. Complete this setup
2. Test printing thoroughly
3. Deploy to production tablet
4. Monitor for any issues






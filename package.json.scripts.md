# Updated package.json Scripts

Add these scripts to your `package.json`:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "build:capacitor": "BUILD_MODE=capacitor npm run build",
    "build:vercel": "BUILD_MODE=vercel npm run build",
    "start": "next start",
    "lint": "next lint",
    "cap:sync": "npx cap sync",
    "cap:android": "npx cap open android",
    "cap:build": "npm run build:capacitor && npx cap sync android",
    "android:dev": "npm run build:capacitor && npx cap sync android && npx cap run android",
    "android:build": "cd android && ./gradlew assembleDebug",
    "android:release": "cd android && ./gradlew assembleRelease",
    "android:install": "adb install android/app/build/outputs/apk/debug/app-debug.apk"
  }
}
```

## Usage

```bash
# Development
npm run dev                    # Next.js dev server

# Build for Capacitor
npm run build:capacitor        # Build for Android

# Capacitor commands
npm run cap:sync               # Sync web assets to Android
npm run cap:android            # Open in Android Studio
npm run cap:build              # Build and sync

# Android development
npm run android:dev            # Build, sync, and run on device
npm run android:build          # Build debug APK
npm run android:release        # Build release APK
npm run android:install        # Install APK on connected device
```






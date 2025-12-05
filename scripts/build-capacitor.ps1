# Build script for Capacitor
# Temporarily moves API routes out of the way since they're not needed for static export

Write-Host "Building Capacitor app..." -ForegroundColor Cyan

# Check if API routes directory exists
$apiDir = "app\api"
$apiBackupDir = "api.backup.temp"

if (Test-Path $apiDir) {
    Write-Host "Temporarily moving API routes (not needed for Capacitor)..." -ForegroundColor Yellow
    if (Test-Path $apiBackupDir) {
        Remove-Item -Recurse -Force $apiBackupDir
    }
    Move-Item -Path $apiDir -Destination $apiBackupDir
}

try {
    # Clean build cache
    Write-Host "Cleaning build cache..." -ForegroundColor Yellow
    if (Test-Path ".next") {
        Remove-Item -Recurse -Force ".next"
    }
    
    # Set build mode and build
    $env:BUILD_MODE = "capacitor"
    Write-Host "Running Next.js build..." -ForegroundColor Cyan
    npm run build
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Build successful!" -ForegroundColor Green
        
        # Sync to Capacitor
        Write-Host "Syncing to Capacitor..." -ForegroundColor Cyan
        npx cap sync android
        
        Write-Host "Capacitor sync complete!" -ForegroundColor Green
        Write-Host "Ready to build Android APK!" -ForegroundColor Green
    } else {
        Write-Host "Build failed!" -ForegroundColor Red
        exit 1
    }
} finally {
    # Restore API routes
    if (Test-Path $apiBackupDir) {
        Write-Host "Restoring API routes..." -ForegroundColor Yellow
        if (Test-Path $apiDir) {
            Remove-Item -Recurse -Force $apiDir
        }
        Move-Item -Path $apiBackupDir -Destination $apiDir
    }
}

# Responsive Testing Script
# Opens the app in development mode with helpful testing information

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "VPrint Kiosk - Responsive Testing" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if Node.js is installed
try {
    $nodeVersion = node --version
    Write-Host "Node.js version: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "Error: Node.js is not installed or not in PATH" -ForegroundColor Red
    exit 1
}

# Check if npm is installed
try {
    $npmVersion = npm --version
    Write-Host "npm version: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "Error: npm is not installed or not in PATH" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Starting development server..." -ForegroundColor Yellow
Write-Host ""
Write-Host "Testing Instructions:" -ForegroundColor Cyan
Write-Host "1. Open browser DevTools (F12)" -ForegroundColor White
Write-Host "2. Press Ctrl+Shift+M (or Cmd+Shift+M on Mac) to toggle device toolbar" -ForegroundColor White
Write-Host "3. Select a device preset or enter custom dimensions" -ForegroundColor White
Write-Host "4. Use the ResponsiveTester component (bottom-right button) for quick presets" -ForegroundColor White
Write-Host ""
Write-Host "Recommended Test Sizes:" -ForegroundColor Cyan
Write-Host "  Mobile: 375x667, 390x844, 428x926" -ForegroundColor White
Write-Host "  Tablet: 768x1024 (portrait), 1024x768 (landscape)" -ForegroundColor White
Write-Host "  Desktop: 1280x720, 1920x1080, 2560x1440" -ForegroundColor White
Write-Host "  Kiosk: 1080x1920 (portrait), 1920x1080 (landscape)" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Yellow
Write-Host ""

# Set NODE_ENV to development
$env:NODE_ENV = "development"

# Start the development server
npm run dev




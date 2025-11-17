# Simple PowerShell script to view Android logcat logs
# This script properly handles logcat output to prevent parser errors

# Clear logcat buffer
adb logcat -c

Write-Host "Starting logcat viewer..." -ForegroundColor Green
Write-Host "Press Ctrl+C to stop" -ForegroundColor Gray
Write-Host ""

# The key fix: Use ForEach-Object to process each line
# This prevents PowerShell from trying to parse log lines as commands
adb logcat | ForEach-Object {
    # Simply output each line without parsing
    Write-Output $_
}


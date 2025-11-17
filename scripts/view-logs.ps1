# PowerShell script to view Android logcat logs without parser errors
# Usage: .\scripts\view-logs.ps1 [filter]

param(
    [string]$Filter = ""
)

# Clear previous logcat buffer
Write-Host "Clearing logcat buffer..." -ForegroundColor Yellow
adb logcat -c

# Check if filter is provided
if ($Filter) {
    Write-Host "Viewing logs filtered by: $Filter" -ForegroundColor Green
    Write-Host "Press Ctrl+C to stop" -ForegroundColor Gray
    Write-Host ""
    
    # Use adb logcat with filter
    # The key is to use ForEach-Object to prevent PowerShell from parsing lines as commands
    adb logcat | ForEach-Object -Process {
        $line = $_
        if ($line -match $Filter) {
            Write-Output $line
        }
    }
} else {
    Write-Host "Viewing all logs..." -ForegroundColor Green
    Write-Host "Press Ctrl+C to stop" -ForegroundColor Gray
    Write-Host ""
    
    # View all logs - use ForEach-Object to prevent PowerShell from parsing lines as commands
    adb logcat | ForEach-Object -Process {
        Write-Output $_
    }
}


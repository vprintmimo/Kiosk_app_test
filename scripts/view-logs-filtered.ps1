# PowerShell script to view Android logcat logs with common filters
# Usage: .\scripts\view-logs-filtered.ps1 [vprint|gpuaux|all]

param(
    [string]$Type = "vprint"
)

# Clear previous logcat buffer
Write-Host "Clearing logcat buffer..." -ForegroundColor Yellow
adb logcat -c

# Define filters based on type
$filters = @{
    "vprint" = "com.vprint.kiosk"
    "gpuaux" = "GPUAUX"
    "print" = "PrintPlugin|PrintService|PrintAccessibility"
    "all" = ""
}

$filter = if ($filters.ContainsKey($Type.ToLower())) {
    $filters[$Type.ToLower()]
} else {
    $Type  # Use provided string as filter
}

Write-Host "Viewing logs for: $Type" -ForegroundColor Green
if ($filter) {
    Write-Host "Filter: $filter" -ForegroundColor Cyan
}
Write-Host "Press Ctrl+C to stop" -ForegroundColor Gray
Write-Host ""

# Use adb logcat with proper PowerShell handling
# This prevents PowerShell from trying to parse log lines as commands
if ($filter) {
    # Use adb logcat's built-in filtering for better performance
    $patterns = $filter -split '\|'
    adb logcat | ForEach-Object -Process {
        $line = $_
        # Check if line matches any of the filter patterns
        foreach ($pattern in $patterns) {
            if ($line -match $pattern) {
                Write-Output $line
                break
            }
        }
    }
} else {
    # View all logs - use Write-Output instead of Write-Host for better performance
    adb logcat | ForEach-Object -Process {
        Write-Output $_
    }
}


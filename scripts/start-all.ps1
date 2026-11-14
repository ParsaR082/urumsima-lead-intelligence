# UrumSima Lead Intelligence - All-in-One Startup Script (PowerShell)
param(
    [switch]$Prod
)

Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host "🚀 Launching UrumSima Lead Intelligence Services..." -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Cyan

$WorkspaceRoot = "D:\Projects\lead"
Set-Location $WorkspaceRoot

if ($Prod) {
    npm run start:all
} else {
    npm run dev:all
}

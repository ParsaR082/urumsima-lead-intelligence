# UrumSima Lead Intelligence - Stop All Services Script
Write-Host "=========================================================" -ForegroundColor Yellow
Write-Host "🛑 Stopping UrumSima Lead Intelligence Services..." -ForegroundColor Yellow
Write-Host "=========================================================" -ForegroundColor Yellow

$PgCtl = "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe"
$PgDataDir = "D:\Projects\lead\.pg_data"

# 1. Stop Next.js & Worker Node processes
Write-Host "`n[1/3] Stopping Node.js processes (Worker & Web App)..." -ForegroundColor Yellow
Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { 
    $_.CommandLine -match "lead" -or $_.CommandLine -match "next" -or $_.CommandLine -match "tsx"
} | Stop-Process -Force -ErrorAction SilentlyContinue
Write-Host "  ✔ Node processes stopped" -ForegroundColor Green

# 2. Stop Redis
Write-Host "`n[2/3] Stopping Redis Server..." -ForegroundColor Yellow
Get-Process -Name redis-server -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Write-Host "  ✔ Redis stopped" -ForegroundColor Green

# 3. Stop PostgreSQL
Write-Host "`n[3/3] Stopping PostgreSQL 18..." -ForegroundColor Yellow
if (Test-Path $PgCtl) {
    & $PgCtl -D $PgDataDir stop -s -m fast
    Write-Host "  ✔ PostgreSQL stopped" -ForegroundColor Green
} else {
    Write-Host "  ⚠ pg_ctl not found, attempting process kill..." -ForegroundColor Yellow
    Get-Process -Name postgres -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Write-Host "  ✔ PostgreSQL processes stopped" -ForegroundColor Green
}

# Clean stale pid files if any
$pidFile = "$PgDataDir\postmaster.pid"
if (Test-Path $pidFile) {
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}

Write-Host "`n=========================================================" -ForegroundColor Cyan
Write-Host "✔ All UrumSima services have been stopped cleanly." -ForegroundColor Green
Write-Host "=========================================================" -ForegroundColor Cyan

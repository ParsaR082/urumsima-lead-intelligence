# UrumSima Lead Intelligence - Root Launcher (PowerShell)
param(
    [switch]$Prod
)

$WorkspaceRoot = $PSScriptRoot
Set-Location $WorkspaceRoot

if ($Prod) {
    npm run start:all
} else {
    npm run dev:all
}


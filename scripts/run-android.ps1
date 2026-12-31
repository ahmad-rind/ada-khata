# Run Ada Khata on Android.
# Default: development build via `npx expo run:android` (needed because the app
# uses native modules Expo Go may not bundle).
# -StartOnly: just start Metro for an already-installed dev build.
param([switch]$StartOnly)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

& "$PSScriptRoot\check-env.ps1"
if ($LASTEXITCODE -ne 0) { throw "Environment check failed - see SETUP_WINDOWS.md" }

if (-not (Test-Path "node_modules")) {
    Write-Host "node_modules missing - running npm install first..."
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed" }
}

if ($StartOnly) {
    Write-Host "Starting Expo dev server (open the Ada Khata dev build on your device)..."
    npx expo start
} else {
    Write-Host "Building and installing development build (first run takes a while)..."
    npx expo run:android
}

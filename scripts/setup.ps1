# Ada Khata project setup - installs project dependencies only.
# No system software, no admin rights, no global changes.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

Write-Host "Installing project dependencies (npm install)..."
npm install
if ($LASTEXITCODE -ne 0) { throw "npm install failed" }

Write-Host "Typecheck..."
npm run typecheck
if ($LASTEXITCODE -ne 0) { throw "typecheck failed" }

Write-Host "Tests..."
npm test
if ($LASTEXITCODE -ne 0) { throw "tests failed" }

Write-Host ""
Write-Host "Setup complete. Guest mode needs no .env file."
Write-Host "Next: .\scripts\run-android.ps1   (device/emulator build)"
Write-Host "  or: npx expo start             (dev server for an installed dev build)"

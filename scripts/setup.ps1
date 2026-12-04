# One-time setup: restores and builds the backend, installs the frontend packages.
# Run from the repository root:  .\scripts\setup.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

foreach ($tool in 'dotnet', 'node') {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        throw "'$tool' was not found. Install the .NET 10 SDK and Node.js 20+ first (see README.md)."
    }
}

Write-Host "`n[1/2] Building the backend..." -ForegroundColor Cyan
Push-Location (Join-Path $root 'backend')
dotnet build MediCore.sln
if ($LASTEXITCODE -ne 0) { Pop-Location; throw 'Backend build failed - see the errors above.' }
Pop-Location

Write-Host "`n[2/2] Installing frontend packages..." -ForegroundColor Cyan
Push-Location (Join-Path $root 'frontend')
npm.cmd install
if ($LASTEXITCODE -ne 0) { Pop-Location; throw 'npm install failed - see the errors above.' }
Pop-Location

Write-Host "`nDone. Start everything with:  .\scripts\start-all.ps1" -ForegroundColor Green

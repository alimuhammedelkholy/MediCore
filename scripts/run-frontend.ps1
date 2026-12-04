# Starts the Angular dev server on http://localhost:4200 (API calls are proxied to port 5180).
$root = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $root 'frontend')
npm.cmd start

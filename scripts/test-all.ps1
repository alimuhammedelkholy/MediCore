# Runs the backend tests and the frontend unit tests once.
$root = Split-Path -Parent $PSScriptRoot
Push-Location (Join-Path $root 'backend'); dotnet test MediCore.sln; Pop-Location
Push-Location (Join-Path $root 'frontend'); npm.cmd test -- --watch=false --browsers=ChromeHeadless; Pop-Location

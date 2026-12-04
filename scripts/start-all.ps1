# Opens the backend and the frontend, each in its own PowerShell window.
$here = $PSScriptRoot
Start-Process powershell -ArgumentList '-NoExit', '-File', (Join-Path $here 'run-backend.ps1')
Start-Sleep -Seconds 3
Start-Process powershell -ArgumentList '-NoExit', '-File', (Join-Path $here 'run-frontend.ps1')
Write-Host 'Backend:  http://localhost:5180/swagger'
Write-Host 'Frontend: http://localhost:4200  (wait until the second window says "Local: http://localhost:4200/")'

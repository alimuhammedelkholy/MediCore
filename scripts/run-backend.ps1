# Starts the API on http://localhost:5180 (Swagger at /swagger).
# The database (LocalDB "MediCore") is created and filled with demo data on the first start.
$root = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $root 'backend\src\MediCore.API')
dotnet run --launch-profile http

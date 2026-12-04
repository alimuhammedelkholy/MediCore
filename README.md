# MediCore

A hospital management system for a small clinic: staff sign in, manage departments, doctors and patients,
book appointments, and see the day at a glance on a dashboard. English and Arabic (right-to-left), light and dark theme.

- **Backend:** .NET 10, Clean Architecture (Domain / Application / Infrastructure / API), EF Core + SQL Server LocalDB, JWT auth with rotating refresh tokens, role-based permissions, Swagger.
- **Frontend:** Angular 20 (standalone components, signals), Transloco for i18n, no UI library.

## What you can do

| Role | Can do |
| --- | --- |
| Admin | Everything, including departments and doctors |
| Receptionist | Register and edit patients, book and manage appointments |
| Doctor | View patients, work with appointments |

Demo accounts (created on first start of the API in Development):

| Email | Password |
| --- | --- |
| admin@medicore.local | Admin#12345 |
| reception@medicore.local | Reception#12345 |
| doctor@medicore.local | Doctor#12345 |

## Run it on Windows

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download), [Node.js 20+](https://nodejs.org) and SQL Server LocalDB (it comes with Visual Studio, or install "SQL Server Express LocalDB").

```powershell
cd "D:\My Projects\MediCore"      # the folder that contains backend, frontend, scripts
.\scripts\setup.ps1               # once: builds the backend, installs npm packages
.\scripts\start-all.ps1           # opens API (5180) and web app (4200)
```

Then open http://localhost:4200 and use one of the demo buttons on the login page.
If PowerShell blocks the scripts: `Set-ExecutionPolicy -Scope Process Bypass`.

Or by hand, in two terminals:

```powershell
cd backend\src\MediCore.API ; dotnet run --launch-profile http
cd frontend ; npm.cmd install ; npm.cmd start
```

Ports: API `5180` (Swagger at http://localhost:5180/swagger), web `4200`. Change the API address for the web app with `$env:API_URL="http://localhost:XXXX"` before `npm.cmd start`.

## Test every endpoint

With the API running:

```powershell
.\scripts\smoke-test.ps1
```

It signs in, creates and deletes a department, doctor, patient and appointments, tries every status change,
register / forgot password / reset password / change password, token refresh and logout, and prints PASS or FAIL for each call.
(In Development the API allows 200 sign-in calls per minute instead of 10, so the script is not rate limited.)

## Accounts

- **Register:** `/register` page, or `POST /api/v1/auth/register`. New accounts are Receptionists. Turn it off with `Auth:AllowSelfRegistration=false`.
- **Forgot password:** `/forgot-password` page. There is no mail server yet: in Development the page shows the reset link, and the API console prints the e-mail. Plug a real sender into `IEmailSender` for production.
- **Change password:** click your name at the bottom of the sidebar.

## Database

The database `MediCore` is created automatically on first start (LocalDB) and filled with demo data
(6 departments, 9 doctors, 24 patients and appointments around today). To start over, drop it:

```powershell
sqllocaldb start MSSQLLocalDB
sqlcmd -S "(localdb)\MSSQLLocalDB" -Q "DROP DATABASE MediCore"
```

Prefer real EF migrations? From `backend`:
`dotnet tool install --global dotnet-ef --version 10.*` then
`dotnet ef migrations add Initial -p src/MediCore.Infrastructure -s src/MediCore.API -o Persistence/Migrations`.
The API applies migrations automatically when they exist.

## Tests

```powershell
.\scripts\test-all.ps1
```

## Project layout

```
backend/   .NET solution (src/ and tests/)
frontend/  Angular app
docs/      API.md - the contract between the two
scripts/   setup, run and test helpers
```

## Put it on GitHub

```powershell
cd "D:\My Projects\MediCore"
git init -b main
git add .
git commit -m "MediCore: initial version"
git remote add origin https://github.com/<your-user>/medicore.git
git push -u origin main
```

Create the empty `medicore` repository on github.com first (no README, no .gitignore). `bin`, `obj` and `node_modules` are ignored.

## Production notes

Set `Jwt:SigningKey` (32+ characters) through an environment variable or secret store - the development key lives only in `appsettings.Development.json`. Demo data and auto-creation of the database run in Development only.

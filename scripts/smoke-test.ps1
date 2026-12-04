# Calls every API endpoint once, in a sensible order, and reports PASS/FAIL for each.
# Start the API first (scripts\run-backend.ps1), then run:  .\scripts\smoke-test.ps1
# It creates and removes its own test data (names start with "Smoke"), plus one test user account.
param([string]$BaseUrl = 'http://localhost:5180')

$ErrorActionPreference = 'Stop'
$api = "$BaseUrl/api/v1"
$script:passed = 0
$script:failed = 0
$run = Get-Random -Minimum 10000 -Maximum 99999

function Call([string]$Method, [string]$Path, $Body = $null, [string]$Token = $null) {
    $headers = @{}
    if ($Token) { $headers['Authorization'] = "Bearer $Token" }
    $req = @{ Uri = "$api$Path"; Method = $Method; Headers = $headers; UseBasicParsing = $true; ContentType = 'application/json' }
    if ($null -ne $Body) { $req['Body'] = ($Body | ConvertTo-Json -Depth 6) }
    try {
        $response = Invoke-WebRequest @req
        $status = [int]$response.StatusCode
        $text = $response.Content
    } catch {
        if ($null -eq $_.Exception.Response) { throw "Cannot reach $BaseUrl - is the API running? ($($_.Exception.Message))" }
        $status = [int]$_.Exception.Response.StatusCode
        $text = ''
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $text = $reader.ReadToEnd()
        } catch { }
    }
    $json = $null
    if ($text) { try { $json = $text | ConvertFrom-Json } catch { } }
    return [pscustomobject]@{ Status = $status; Body = $json }
}

function Check([string]$Name, $Result, [int]$Expected) {
    if ($Result.Status -eq $Expected) {
        $script:passed++
        Write-Host ("  PASS  {0}  ({1})" -f $Name, $Result.Status) -ForegroundColor Green
    } else {
        $script:failed++
        $detail = ''
        if ($Result.Body -and $Result.Body.detail) { $detail = " - " + $Result.Body.detail }
        Write-Host ("  FAIL  {0}  expected {1}, got {2}{3}" -f $Name, $Expected, $Result.Status, $detail) -ForegroundColor Red
    }
}

function Section([string]$Title) { Write-Host "`n$Title" -ForegroundColor Cyan }

function When([int]$DaysAhead, [int]$Hour) {
    return (Get-Date).ToUniversalTime().Date.AddDays($DaysAhead).AddHours($Hour).ToString('o')
}

# ---------------------------------------------------------------- health and sign-in
Section 'Health and sign-in'
Check 'GET  /health' (Call GET '/health') 200

$wrong = Call POST '/auth/login' @{ email = 'admin@medicore.local'; password = 'wrong-password' }
Check 'POST /auth/login (wrong password -> 401)' $wrong 401

$admin = Call POST '/auth/login' @{ email = 'admin@medicore.local'; password = 'Admin#12345' }
Check 'POST /auth/login (admin)' $admin 200
if ($admin.Status -ne 200) { throw 'Cannot sign in as admin. Is the database seeded? (API must run in Development)' }
$token = $admin.Body.accessToken

Check 'GET  /auth/me' (Call GET '/auth/me' $null $token) 200
Check 'GET  /patients without token -> 401' (Call GET '/patients') 401

# ---------------------------------------------------------------- dashboard
Section 'Dashboard'
Check 'GET  /dashboard' (Call GET '/dashboard' $null $token) 200

# ---------------------------------------------------------------- departments
Section 'Departments'
$dept = Call POST '/departments' @{ name = "Smoke Dept $run"; code = "SM$run"; capacity = 5; description = 'Created by smoke-test' } $token
Check 'POST /departments' $dept 201
$deptId = $dept.Body.id
Check 'POST /departments (duplicate code -> 409)' (Call POST '/departments' @{ name = 'Again'; code = "SM$run"; capacity = 1 } $token) 409
Check 'POST /departments (empty name -> 400)' (Call POST '/departments' @{ name = ''; code = "X$run"; capacity = 1 } $token) 400
Check 'GET  /departments' (Call GET '/departments?page=1&pageSize=5&search=Smoke' $null $token) 200
Check 'GET  /departments/lookup' (Call GET '/departments/lookup' $null $token) 200
Check 'GET  /departments/{id}' (Call GET "/departments/$deptId" $null $token) 200
Check 'PUT  /departments/{id}' (Call PUT "/departments/$deptId" @{ name = "Smoke Dept $run B"; capacity = 8; description = 'Updated'; isActive = $true } $token) 200
Check 'GET  /departments/{random id} -> 404' (Call GET "/departments/$([guid]::NewGuid())" $null $token) 404

# ---------------------------------------------------------------- doctors
Section 'Doctors'
$doctor = Call POST '/doctors' @{
    firstName = 'Smoke'; lastName = "Doctor$run"; email = "smoke.doctor$run@medicore.local"; phone = '01000000000'
    specialty = 'Tester'; licenseNumber = "SMOKE-$run"; departmentId = $deptId; consultationFee = 250; bio = 'Smoke test'
} $token
Check 'POST /doctors' $doctor 201
$doctorId = $doctor.Body.id
Check 'GET  /doctors' (Call GET '/doctors?page=1&pageSize=5&search=Smoke' $null $token) 200
Check 'GET  /doctors/lookup' (Call GET "/doctors/lookup?departmentId=$deptId" $null $token) 200
Check 'GET  /doctors/{id}' (Call GET "/doctors/$doctorId" $null $token) 200
Check 'PUT  /doctors/{id}' (Call PUT "/doctors/$doctorId" @{
    firstName = 'Smoke'; lastName = "Doctor$run"; email = "smoke.doctor$run@medicore.local"; phone = '01000000001'
    specialty = 'Senior Tester'; licenseNumber = "SMOKE-$run"; departmentId = $deptId; consultationFee = 300; bio = 'Updated'; isActive = $true
} $token) 200
Check 'DELETE /departments/{id} while it has a doctor -> 409' (Call DELETE "/departments/$deptId" $null $token) 409

# ---------------------------------------------------------------- patients
Section 'Patients'
$patient = Call POST '/patients' @{
    firstName = 'Smoke'; lastName = "Patient$run"; dateOfBirth = '1990-05-17'; gender = 'Male'; phone = '01011111111'
    email = "smoke.patient$run@example.com"; bloodType = 'O+'; address = 'Cairo'
} $token
Check 'POST /patients' $patient 201
$patientId = $patient.Body.id
Check 'POST /patients (birth date in the future -> 400)' (Call POST '/patients' @{
    firstName = 'Future'; lastName = 'Baby'; dateOfBirth = '2999-01-01'; gender = 'Female'; phone = '01022222222' } $token) 400
Check 'GET  /patients' (Call GET '/patients?page=1&pageSize=5&search=Smoke' $null $token) 200
Check 'GET  /patients/lookup' (Call GET '/patients/lookup?search=Smoke' $null $token) 200
Check 'GET  /patients/{id}' (Call GET "/patients/$patientId" $null $token) 200
Check 'PUT  /patients/{id}' (Call PUT "/patients/$patientId" @{
    firstName = 'Smoke'; lastName = "Patient$run"; dateOfBirth = '1990-05-17'; gender = 'Male'; phone = '01033333333'
    email = "smoke.patient$run@example.com"; bloodType = 'A+'; address = 'Giza'; isActive = $true
} $token) 200

# ---------------------------------------------------------------- appointments
Section 'Appointments'
function NewAppointment([int]$days, [int]$hour) {
    return Call POST '/appointments' @{ patientId = $patientId; doctorId = $doctorId; startsAt = (When $days $hour); durationMinutes = 30; reason = 'Smoke test visit' } $token
}
$a1 = NewAppointment 30 9
Check 'POST /appointments' $a1 201
$a1Id = $a1.Body.id
Check 'POST /appointments (same time -> 422 doctor busy)' (NewAppointment 30 9) 422
Check 'POST /appointments (in the past -> 422)' (Call POST '/appointments' @{ patientId = $patientId; doctorId = $doctorId; startsAt = (When -2 9); durationMinutes = 30; reason = 'Past' } $token) 422
Check 'GET  /appointments' (Call GET "/appointments?page=1&pageSize=5&patientId=$patientId" $null $token) 200
Check 'GET  /appointments/{id}' (Call GET "/appointments/$a1Id" $null $token) 200
Check 'PUT  /appointments/{id}' (Call PUT "/appointments/$a1Id" @{ patientId = $patientId; doctorId = $doctorId; startsAt = (When 30 10); durationMinutes = 45; reason = 'Moved' } $token) 200
Check 'POST /appointments/{id}/confirm' (Call POST "/appointments/$a1Id/confirm" $null $token) 200
Check 'POST /appointments/{id}/confirm again -> 422' (Call POST "/appointments/$a1Id/confirm" $null $token) 422

$a2 = NewAppointment 31 9
Check 'POST /appointments (second)' $a2 201
Check 'POST /appointments/{id}/cancel (no reason -> 400)' (Call POST "/appointments/$($a2.Body.id)/cancel" @{ reason = '' } $token) 400
Check 'POST /appointments/{id}/cancel' (Call POST "/appointments/$($a2.Body.id)/cancel" @{ reason = 'Smoke test' } $token) 200

$a3 = NewAppointment 32 9
Check 'POST /appointments (third)' $a3 201
Check 'POST /appointments/{id}/no-show' (Call POST "/appointments/$($a3.Body.id)/no-show" $null $token) 200

$a4 = NewAppointment 33 9
Check 'POST /appointments (fourth)' $a4 201
Check 'POST /appointments/{id}/complete' (Call POST "/appointments/$($a4.Body.id)/complete" $null $token) 200

# ---------------------------------------------------------------- permissions
Section 'Roles and permissions'
$rec = Call POST '/auth/login' @{ email = 'reception@medicore.local'; password = 'Reception#12345' }
Check 'POST /auth/login (receptionist)' $rec 200
$recToken = $rec.Body.accessToken
Check 'GET  /doctors as receptionist' (Call GET '/doctors' $null $recToken) 200
Check 'POST /departments as receptionist -> 403' (Call POST '/departments' @{ name = 'No'; code = 'NO'; capacity = 1 } $recToken) 403

# ---------------------------------------------------------------- accounts
Section 'Register, forgot password, reset, change password'
$email = "smoke.user$run@medicore.local"
$pw1 = 'Smoke#Pass1'
$pw2 = 'Smoke#Pass2'
$pw3 = 'Smoke#Pass3'

Check 'POST /auth/register (weak password -> 400)' (Call POST '/auth/register' @{ fullName = 'Smoke User'; email = $email; password = 'weak' }) 400
$reg = Call POST '/auth/register' @{ fullName = 'Smoke User'; email = $email; password = $pw1 }
Check 'POST /auth/register' $reg 201
Check 'POST /auth/register (same email -> 409)' (Call POST '/auth/register' @{ fullName = 'Smoke User'; email = $email; password = $pw1 }) 409

$forgot = Call POST '/auth/forgot-password' @{ email = $email }
Check 'POST /auth/forgot-password' $forgot 200
Check 'POST /auth/forgot-password (unknown email, same answer)' (Call POST '/auth/forgot-password' @{ email = "nobody$run@medicore.local" }) 200
$resetToken = $forgot.Body.resetToken
if ($resetToken) {
    Check 'POST /auth/reset-password (wrong token -> 401)' (Call POST '/auth/reset-password' @{ email = $email; token = 'not-the-token'; newPassword = $pw2 }) 401
    Check 'POST /auth/reset-password' (Call POST '/auth/reset-password' @{ email = $email; token = $resetToken; newPassword = $pw2 }) 204
    Check 'POST /auth/reset-password (token used twice -> 401)' (Call POST '/auth/reset-password' @{ email = $email; token = $resetToken; newPassword = $pw3 }) 401
    Check 'POST /auth/login (old password -> 401)' (Call POST '/auth/login' @{ email = $email; password = $pw1 }) 401
} else {
    Write-Host '  SKIP  reset-password: the API did not return resetToken (run it in Development).' -ForegroundColor Yellow
    $pw2 = $pw1
}

$user = Call POST '/auth/login' @{ email = $email; password = $pw2 }
Check 'POST /auth/login (new password)' $user 200
$userToken = $user.Body.accessToken
Check 'POST /auth/change-password (wrong current -> 422)' (Call POST '/auth/change-password' @{ currentPassword = 'Wrong#Pass1'; newPassword = $pw3 } $userToken) 422
Check 'POST /auth/change-password' (Call POST '/auth/change-password' @{ currentPassword = $pw2; newPassword = $pw3 } $userToken) 204
Check 'POST /auth/change-password without token -> 401' (Call POST '/auth/change-password' @{ currentPassword = $pw2; newPassword = $pw3 }) 401

# ---------------------------------------------------------------- tokens
Section 'Refresh and logout'
$again = Call POST '/auth/login' @{ email = $email; password = $pw3 }
Check 'POST /auth/login (after change-password)' $again 200
$oldRefresh = $again.Body.refreshToken
$refreshed = Call POST '/auth/refresh' @{ refreshToken = $oldRefresh }
Check 'POST /auth/refresh' $refreshed 200
Check 'POST /auth/refresh (used token again -> 401)' (Call POST '/auth/refresh' @{ refreshToken = $oldRefresh }) 401
$newRefresh = $refreshed.Body.refreshToken
Check 'POST /auth/logout' (Call POST '/auth/logout' @{ refreshToken = $newRefresh }) 204

# ---------------------------------------------------------------- clean up (also tests the delete rules)
Section 'Delete (and clean up)'
Check 'DELETE /patients/{id} with an open appointment -> 409' (Call DELETE "/patients/$patientId" $null $token) 409
Check 'DELETE /doctors/{id} with an open appointment -> 409' (Call DELETE "/doctors/$doctorId" $null $token) 409
Check 'POST /appointments/{id}/cancel (first one)' (Call POST "/appointments/$a1Id/cancel" @{ reason = 'Clean up' } $token) 200
Check 'DELETE /patients/{id}' (Call DELETE "/patients/$patientId" $null $token) 204
Check 'DELETE /doctors/{id}' (Call DELETE "/doctors/$doctorId" $null $token) 204
Check 'DELETE /departments/{id}' (Call DELETE "/departments/$deptId" $null $token) 204
Check 'GET  /patients/{id} after delete -> 404' (Call GET "/patients/$patientId" $null $token) 404

Write-Host "`n------------------------------------------------"
$color = 'Green'
if ($script:failed -gt 0) { $color = 'Red' }
Write-Host ("Passed: {0}   Failed: {1}" -f $script:passed, $script:failed) -ForegroundColor $color
if ($script:failed -gt 0) { exit 1 }

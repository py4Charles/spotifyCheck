#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Connects this repo to the hosted Supabase project and turns on phone OTP auth.

.DESCRIPTION
  One-shot, idempotent provisioning for the Spoticheck backend:
    1. Verifies the project and reads its API keys from the Management API.
    2. Writes SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY back into backend/.env.
    3. Pushes every file in supabase/migrations to the remote database.
    4. Installs the Edge Function secrets (Supabase, reminder cron, mNotify, hook).
    5. Deploys send-reminders and send-sms-hook.
    6. Enables the phone provider and points the Send SMS hook at send-sms-hook.

  Required in backend/.env:
    SUPABASE_ACCESS_TOKEN  (https://supabase.com/dashboard/account/tokens)
    MNOTIFY_API_KEY        (https://mnotify.com)

  Generated automatically when missing:
    REMINDER_CRON_SECRET, SEND_SMS_HOOK_SECRET

.PARAMETER ProjectRef
  Supabase project reference. Defaults to the project the frontend already uses.

.PARAMETER TestPhone
  Phone number (country code, no +) allowed to sign in with a fixed OTP.

.PARAMETER TestOtp
  Fixed OTP for TestPhone. Matches EXPO_PUBLIC_DEV_OTP in frontend/.env.

.PARAMETER TestAuth
  After provisioning, send and verify a real OTP request for the test number.

.EXAMPLE
  pwsh ./scripts/provision.ps1 -TestAuth
#>
[CmdletBinding()]
param(
  [string]$ProjectRef = 'xvjrepvnhhooaeqoliyk',
  [string]$TestPhone = '233530871515',
  [string]$TestOtp = '111222',
  [switch]$SkipMigrations,
  [switch]$SkipFunctions,
  [switch]$SkipAuth,
  [switch]$TestAuth
)

$ErrorActionPreference = 'Stop'

$BackendDir = Split-Path -Parent $PSScriptRoot
$EnvPath = Join-Path $BackendDir '.env'
$ApiBase = 'https://api.supabase.com'

function Read-DotEnv {
  param([string]$Path)

  $values = @{}
  if (-not (Test-Path $Path)) { return $values }

  foreach ($line in Get-Content $Path) {
    if ($line -match '^\s*([^#][^=]*)=(.*)$') {
      $values[$matches[1].Trim()] = $matches[2].Trim()
    }
  }

  return $values
}

function Set-DotEnvValue {
  param(
    [string]$Path,
    [string]$Key,
    [string]$Value
  )

  $lines = @()
  if (Test-Path $Path) { $lines = @(Get-Content $Path) }

  $found = $false
  $updated = foreach ($line in $lines) {
    if ($line -match ('^\s*' + [regex]::Escape($Key) + '=')) {
      $found = $true
      "$Key=$Value"
    } else {
      $line
    }
  }

  if (-not $found) { $updated = @($updated) + "$Key=$Value" }
  Set-Content -Path $Path -Value $updated -Encoding utf8
}

function New-HexSecret {
  $bytes = New-Object byte[] 32
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  return -join ($bytes | ForEach-Object { $_.ToString('x2') })
}

function New-HookSecret {
  $bytes = New-Object byte[] 32
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  return 'v1,whsec_' + [Convert]::ToBase64String($bytes)
}

function Invoke-ManagementApi {
  param(
    [ValidateSet('GET', 'POST', 'PATCH', 'PUT', 'DELETE')]
    [string]$Method,
    [string]$Path,
    [object]$Body
  )

  $params = @{
    Uri         = "$ApiBase$Path"
    Method      = $Method
    Headers     = @{ Authorization = "Bearer $script:AccessToken" }
    ErrorAction = 'Stop'
  }

  if ($null -ne $Body) {
    $params.Body = ($Body | ConvertTo-Json -Depth 10 -Compress)
    $params.ContentType = 'application/json'
  }

  return Invoke-RestMethod @params
}

function Invoke-Cli {
  param([string[]]$Arguments)

  Write-Host "  > supabase $($Arguments -join ' ')"
  & npx --yes supabase@latest @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "supabase $($Arguments[0]) failed with exit code $LASTEXITCODE."
  }
}

function Get-ProjectKey {
  param(
    [object[]]$Keys,
    [string]$Type,
    [string]$NamePattern
  )

  # Invoke-RestMethod returns a JSON array as a single object; unwrap it.
  if ($Keys.Count -eq 1 -and $Keys[0] -is [array]) { $Keys = $Keys[0] }

  $match = $Keys | Where-Object { $_.type -eq $Type } | Select-Object -First 1
  if (-not $match) {
    $match = $Keys | Where-Object { $_.name -match $NamePattern } | Select-Object -First 1
  }
  if (-not $match) { return $null }

  if ($match.api_key) { return $match.api_key }
  if ($match.apiKey) { return $match.apiKey }
  if ($match.key) { return $match.key }
  return $null
}

# ---------------------------------------------------------------------------
# 0. Credentials
# ---------------------------------------------------------------------------

$config = Read-DotEnv -Path $EnvPath
$script:AccessToken = $config['SUPABASE_ACCESS_TOKEN']

if ([string]::IsNullOrWhiteSpace($script:AccessToken)) {
  throw @'
Missing SUPABASE_ACCESS_TOKEN in backend/.env.

Create one at https://supabase.com/dashboard/account/tokens
and add this line to backend/.env:

  SUPABASE_ACCESS_TOKEN=sbp_...
'@
}

if ([string]::IsNullOrWhiteSpace($config['MNOTIFY_API_KEY'])) {
  throw @'
Missing MNOTIFY_API_KEY in backend/.env.

Get it from https://mnotify.com and add this line to backend/.env:

  MNOTIFY_API_KEY=...
'@
}

$env:SUPABASE_ACCESS_TOKEN = $script:AccessToken

Write-Host "Provisioning Supabase project $ProjectRef" -ForegroundColor Cyan

# ---------------------------------------------------------------------------
# 1. Project + keys
# ---------------------------------------------------------------------------

$project = Invoke-ManagementApi -Method GET -Path "/v1/projects/$ProjectRef"
Write-Host "  project: $($project.name) ($($project.region))"

$keys = Invoke-ManagementApi -Method GET -Path "/v1/projects/$ProjectRef/api-keys?reveal=true"
$secretKey = Get-ProjectKey -Keys $keys -Type 'secret' -NamePattern 'service_role|secret'
$publishableKey = Get-ProjectKey -Keys $keys -Type 'publishable' -NamePattern 'anon|publishable'
$legacyServiceKey = ($keys | Where-Object { $_.name -eq 'service_role' }).api_key

if ([string]::IsNullOrWhiteSpace($secretKey)) {
  throw 'Could not read the project secret key from the Management API.'
}

$supabaseUrl = "https://$ProjectRef.supabase.co"

# ---------------------------------------------------------------------------
# 2. Local env
# ---------------------------------------------------------------------------

$reminderSecret = $config['REMINDER_CRON_SECRET']
if ([string]::IsNullOrWhiteSpace($reminderSecret)) {
  $reminderSecret = New-HexSecret
  Set-DotEnvValue -Path $EnvPath -Key 'REMINDER_CRON_SECRET' -Value $reminderSecret
  Write-Host '  generated REMINDER_CRON_SECRET'
}

$hookSecret = $config['SEND_SMS_HOOK_SECRET']
if ([string]::IsNullOrWhiteSpace($hookSecret) -or $hookSecret -notmatch '^v1,whsec_[A-Za-z0-9+/=]{32,88}$') {
  $hookSecret = New-HookSecret
  Write-Host '  generated SEND_SMS_HOOK_SECRET'
}

$senderId = $config['MNOTIFY_SENDER_ID']
if ([string]::IsNullOrWhiteSpace($senderId)) { $senderId = 'Spoticheck' }

Set-DotEnvValue -Path $EnvPath -Key 'SUPABASE_URL' -Value $supabaseUrl
Set-DotEnvValue -Path $EnvPath -Key 'SUPABASE_SERVICE_ROLE_KEY' -Value $secretKey
Set-DotEnvValue -Path $EnvPath -Key 'MNOTIFY_SENDER_ID' -Value $senderId
Set-DotEnvValue -Path $EnvPath -Key 'SEND_SMS_HOOK_SECRET' -Value $hookSecret
Write-Host '  updated backend/.env'

# Keep the frontend pointed at the same project.
$FrontendEnvPath = Join-Path (Split-Path -Parent $BackendDir) 'frontend/.env'
if ((Test-Path $FrontendEnvPath) -and $publishableKey) {
  $frontendConfig = Read-DotEnv -Path $FrontendEnvPath
  if ($frontendConfig['EXPO_PUBLIC_SUPABASE_URL'] -ne $supabaseUrl) {
    Set-DotEnvValue -Path $FrontendEnvPath -Key 'EXPO_PUBLIC_SUPABASE_URL' -Value $supabaseUrl
    Write-Host '  updated frontend/.env URL'
  }
  if ($frontendConfig['EXPO_PUBLIC_SUPABASE_ANON_KEY'] -ne $publishableKey) {
    Set-DotEnvValue -Path $FrontendEnvPath -Key 'EXPO_PUBLIC_SUPABASE_ANON_KEY' -Value $publishableKey
    Write-Host '  updated frontend/.env publishable key'
  }
}

# ---------------------------------------------------------------------------
# 3. Database migrations
# ---------------------------------------------------------------------------

if (-not $SkipMigrations) {
  Write-Host 'Applying migrations...'
  Push-Location $BackendDir
  try {
    Invoke-Cli -Arguments @('db', 'push', "--remote=$ProjectRef", '--yes')
  } finally {
    Pop-Location
  }
}

# ---------------------------------------------------------------------------
# 4. Edge Function secrets
# ---------------------------------------------------------------------------

Write-Host 'Installing Edge Function secrets...'
# SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are reserved: the platform injects
# them into every function, so only app-specific secrets are uploaded here.
$secretPayload = @(
  @{ name = 'REMINDER_CRON_SECRET'; value = $reminderSecret },
  @{ name = 'MNOTIFY_API_KEY'; value = $config['MNOTIFY_API_KEY'] },
  @{ name = 'MNOTIFY_SENDER_ID'; value = $senderId },
  @{ name = 'SEND_SMS_HOOK_SECRET'; value = $hookSecret }
)
Invoke-ManagementApi -Method POST -Path "/v1/projects/$ProjectRef/secrets" -Body $secretPayload | Out-Null
Write-Host '  secrets installed'

# ---------------------------------------------------------------------------
# 5. Edge Functions
# ---------------------------------------------------------------------------

if (-not $SkipFunctions) {
  Write-Host 'Deploying Edge Functions...'
  Push-Location $BackendDir
  try {
    Invoke-Cli -Arguments @(
      'functions', 'deploy', 'send-reminders', 'send-sms-hook',
      "--project-ref=$ProjectRef", '--no-verify-jwt', '--yes'
    )
  } finally {
    Pop-Location
  }
}

# ---------------------------------------------------------------------------
# 6. Phone auth + Send SMS hook
# ---------------------------------------------------------------------------

if (-not $SkipAuth) {
  Write-Host 'Enabling phone OTP and the mNotify Send SMS hook...'

  $validUntil = (Get-Date).ToUniversalTime().AddYears(2).ToString('yyyy-MM-ddTHH:mm:ssZ')
  $authConfig = @{
    external_phone_enabled = $true
    sms_autoconfirm       = $false
    sms_otp_length        = 6
    sms_otp_exp           = 600
    hook_send_sms_enabled = $true
    hook_send_sms_uri     = "$supabaseUrl/functions/v1/send-sms-hook"
    hook_send_sms_secrets = $hookSecret
    sms_test_otp          = "$TestPhone=$TestOtp"
    sms_test_otp_valid_until = $validUntil
  }

  Invoke-ManagementApi -Method PATCH -Path "/v1/projects/$ProjectRef/config/auth" -Body $authConfig | Out-Null
  Write-Host "  phone auth on; test OTP $TestPhone=$TestOtp valid until $validUntil"
}

# ---------------------------------------------------------------------------
# 7. Verification
# ---------------------------------------------------------------------------

Write-Host 'Verifying...'
$anonKey = $publishableKey
if (-not $anonKey) {
  $anonKey = (Read-DotEnv -Path $FrontendEnvPath)['EXPO_PUBLIC_SUPABASE_ANON_KEY']
}

$settings = Invoke-RestMethod -Uri "$supabaseUrl/auth/v1/settings" -Headers @{ apikey = $anonKey }
$phoneEnabled = $settings.external.phone
$autoconfirm = $settings.phone_autoconfirm
Write-Host "  auth: phone=$phoneEnabled autoconfirm=$autoconfirm"

# Use the legacy service-role JWT for verification: the new sb_secret_ keys are
# rejected when the request looks like a browser (PowerShell's default UA).
$verifyKey = $legacyServiceKey
if (-not $verifyKey) { $verifyKey = $secretKey }

# -UseBasicParsing is required: Windows PowerShell 5.1 otherwise invokes the IE
# DOM parser, which throws "NonInteractive mode" outside a desktop session.
function Invoke-Probe {
  param(
    [string]$Uri,
    [string]$Method = 'GET',
    [hashtable]$Headers = @{},
    [string]$Body
  )

  $params = @{
    Uri             = $Uri
    Method          = $Method
    Headers         = $Headers
    UseBasicParsing = $true
    TimeoutSec      = 30
  }
  if ($Body) { $params.Body = $Body }

  try {
    $response = Invoke-WebRequest @params
    return [pscustomobject]@{
      StatusCode = [int]$response.StatusCode
      Content    = $response.Content
      Error      = $null
    }
  } catch {
    $status = 0
    if ($_.Exception.Response) {
      $status = [int]$_.Exception.Response.StatusCode
    }
    $detail = ''
    if ($_.ErrorDetails) { $detail = $_.ErrorDetails.Message }
    if (-not $detail -and $_.Exception.Response) {
      try {
        $reader = New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())
        $detail = $reader.ReadToEnd()
      } catch { }
    }
    if (-not $detail) { $detail = $_.Exception.Message }
    return [pscustomobject]@{
      StatusCode = $status
      Content    = $null
      Error      = $detail
    }
  }
}

foreach ($table in @('profiles', 'groups', 'group_members', 'invites', 'billing_cycles', 'dues', 'push_tokens', 'reminder_log')) {
  $result = Invoke-Probe -Uri "$supabaseUrl/rest/v1/$table`?select=id&limit=1" -Headers @{
    apikey        = $verifyKey
    Authorization = "Bearer $verifyKey"
    'User-Agent'  = 'spoticheck-provision/1.0'
  }
  if ($result.StatusCode -ne 200) {
    throw "Table '$table' is not available (HTTP $($result.StatusCode)). $($result.Error)"
  }
  Write-Host "  table $table : HTTP $($result.StatusCode)"
}

foreach ($function in @('send-reminders', 'send-sms-hook')) {
  $result = Invoke-Probe -Uri "$supabaseUrl/functions/v1/$function" -Method Options `
    -Headers @{ apikey = $anonKey; Authorization = "Bearer $anonKey" }
  # A deployed function answers OPTIONS with 2xx or 405; 404 means it is missing.
  if ($result.StatusCode -eq 0 -or $result.StatusCode -eq 404) {
    throw "Function '$function' is not reachable (HTTP $($result.StatusCode)). $($result.Error)"
  }
  Write-Host "  function $function : HTTP $($result.StatusCode)"
}

if ($TestAuth) {
  Write-Host 'Testing phone OTP end-to-end...'
  $otpBody = @{ phone = "+$TestPhone"; create_user = $true } | ConvertTo-Json
  $otpResult = Invoke-Probe -Uri "$supabaseUrl/auth/v1/otp" -Method Post `
    -Headers @{ apikey = $anonKey; 'Content-Type' = 'application/json' } -Body $otpBody
  if ($otpResult.StatusCode -lt 200 -or $otpResult.StatusCode -ge 300) {
    throw "OTP request failed (HTTP $($otpResult.StatusCode)). $($otpResult.Error)"
  }
  Write-Host "  OTP request: HTTP $($otpResult.StatusCode) (SMS hook invoked; delivery depends on mNotify sender approval)"

  $verifyBody = @{ phone = "+$TestPhone"; token = $TestOtp; type = 'sms' } | ConvertTo-Json
  $verifyResult = Invoke-Probe -Uri "$supabaseUrl/auth/v1/verify" -Method Post `
    -Headers @{ apikey = $anonKey; 'Content-Type' = 'application/json' } -Body $verifyBody
  if ($verifyResult.StatusCode -lt 200 -or $verifyResult.StatusCode -ge 300) {
    throw "OTP verify failed (HTTP $($verifyResult.StatusCode)). $($verifyResult.Error)"
  }
  $session = $verifyResult.Content | ConvertFrom-Json
  Write-Host "  OTP verify: HTTP $($verifyResult.StatusCode); signed in as user $($session.user.id)"
  Write-Host "  session token issued: $([bool]$session.access_token)"
}

Write-Host ''
Write-Host 'Done. Backend is connected and phone OTP auth is enabled.' -ForegroundColor Green

# The CLI writes npm notices to stderr, which leaves a non-zero $LASTEXITCODE
# behind even on success; report success explicitly.
exit 0

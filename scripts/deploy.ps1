# VannieJay Content Studio - end-to-end deploy script
#
# What this does:
#   1. Verifies prerequisites (node, npm, firebase, gcloud, docker).
#   2. Authenticates you with Google (firebase login + gcloud auth login).
#   3. Creates / selects the Firebase project and links it to a GCP project.
#   4. Enables required GCP services.
#   5. Generates secrets (ENCRYPTION_KEY, RATE_LIMIT_*) and collects the
#      Firebase + Gemini credentials you provide.
#   6. Writes .env.local and mirrors secrets into GCP Secret Manager.
#   7. Deploys Firestore rules + indexes.
#   8. Builds & deploys to Cloud Run via Cloud Build, sets env + secrets,
#      deploys Firebase Hosting (which rewrites to Cloud Run).
#   9. Verifies the live endpoint.
#
# Usage (run on any machine where you have admin to install gcloud + Docker):
#   powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1
#
# Re-runs are safe: each step is idempotent.

[CmdletBinding()]
param(
    [string]$ProjectId = "",
    [string]$Region    = "us-central1",
    [string]$Service   = "vanniejay-studio"
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

function Step($title) { Write-Host "`n=== $title ===" -ForegroundColor Cyan }
function Note($msg)   { Write-Host $msg -ForegroundColor DarkGray }
function Warn($msg)   { Write-Host $msg -ForegroundColor Yellow }
function Ok($msg)     { Write-Host $msg -ForegroundColor Green }
function Ask($prompt, $default = "") {
    if ($default) { $prompt = "$prompt [$default]" }
    $v = Read-Host $prompt
    if (-not $v -and $default) { return $default }
    return $v
}

# ----------------------------------------------------------------------
# 0. Prerequisites
# ----------------------------------------------------------------------
Step "0/10  Checking prerequisites"

function Have-Cmd($name) { $null -ne (Get-Command $name -ErrorAction SilentlyContinue) }

$missing = @()
foreach ($c in @("node","npm","firebase","gcloud","docker")) {
    if (Have-Cmd $c) { Ok "$c present" }
    else { $missing += $c; Warn "$c missing" }
}
if ($missing.Count -gt 0) {
    Write-Host "`nInstall missing tools, then re-run." -ForegroundColor Red
    Write-Host "  node:    https://nodejs.org/  (>=20)" -ForegroundColor Red
    Write-Host "  firebase: npm i -g firebase-tools" -ForegroundColor Red
    Write-Host "  gcloud:  https://cloud.google.com/sdk/docs/install" -ForegroundColor Red
    Write-Host "  docker:  https://docs.docker.com/desktop/install/windowsinstall/" -ForegroundColor Red
    exit 1
}

$nodeMajor = [int](node -v).TrimStart('v').Split('.')[0]
if ($nodeMajor -lt 20) { Warn "Node 20+ recommended"; exit 1 }

# ----------------------------------------------------------------------
# 1. Authenticate
# ----------------------------------------------------------------------
Step "1/10  Authenticate with Google"

if (-not (Have-Cmd firebase) -or -not (Have-Cmd gcloud)) {
    Note "Run 'firebase login' and 'gcloud auth login' manually, then re-run this script."
    exit 1
}

# Detect existing firebase login
try {
    $null = firebase projects:list 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Note "Triggering 'firebase login' (browser-paste required)..."
        firebase login
    } else { Ok "Already logged in to firebase" }
} catch {
    firebase login
}

try {
    $null = gcloud auth list --filter=status:ACTIVE --format="value(account)" 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Note "Triggering 'gcloud auth login' (browser-paste required)..."
        gcloud auth login
    } else { Ok "Already logged in to gcloud" }
} catch {
    gcloud auth login
}
gcloud auth configure-docker --quiet | Out-Null

# ----------------------------------------------------------------------
# 2. Project
# ----------------------------------------------------------------------
Step "2/10  Create or select the Firebase project"

if (-not $ProjectId) { $ProjectId = Ask "Firebase/GCP project ID" "vanniejay-content-studio" }

$existing = firebase projects:list --json 2>$null | ConvertFrom-Json
$haveProj = $existing.results | Where-Object { $_.projectId -eq $ProjectId }
if (-not $haveProj) {
    Note "Creating project $ProjectId (requires billing to be attached in the console)"
    firebase projects:create $ProjectId --display-name "VannieJay Content Studio"
} else {
    Ok "Project $ProjectId already exists"
}
firebase use $ProjectId | Out-Null
gcloud config set project $ProjectId | Out-Null

# ----------------------------------------------------------------------
# 3. Enable services
# ----------------------------------------------------------------------
Step "3/10  Enable GCP services"
gcloud services enable `
    firebase.googleapis.com `
    firestore.googleapis.com `
    run.googleapis.com `
    cloudbuild.googleapis.com `
    artifactregistry.googleapis.com `
    secretmanager.googleapis.com `
    iam.googleapis.com 2>&1 | Out-Null
Ok "Services enabled"

# ----------------------------------------------------------------------
# 4. Enable Auth providers (one-time browser)
# ----------------------------------------------------------------------
Step "4/10  Enable Auth providers"
Write-Host "Open the Firebase Console for project $ProjectId and:" -ForegroundColor Yellow
Write-Host "   Authentication -> Sign-in method -> enable Email/Password + Google" -ForegroundColor Yellow
Write-Host "   Project settings -> General -> Your apps -> add a Web app; copy the config" -ForegroundColor Yellow
Read-Host "Press Enter when done"

# ----------------------------------------------------------------------
# 5. Collect credentials, write .env.local
# ----------------------------------------------------------------------
Step "5/10  Collect credentials"

$envPath = Join-Path $PSScriptRoot "..\\.env.local"
if (-not (Test-Path $envPath)) {
    Note "Creating .env.local from template"
    Copy-Item (Join-Path $PSScriptRoot "..\\.env.example") $envPath
}

function Read-Or-Default($key, $default = "") {
    $existing = (Select-String -Path $envPath -Pattern "^$key=" | Select-Object -First 1).Line
    if ($existing -and -not ($existing -match '""\s*$') -and -not ($existing -match '=$')) {
        return ($existing -replace "^$key=", "" -replace '^"|"$','')
    }
    $v = Ask "$key" $default
    $line = "$key=`"$v`""
    if ($existing) { (Get-Content $envPath) -replace [regex]::Escape($existing), $line | Set-Content $envPath -Encoding UTF8 }
    else { Add-Content -Path $envPath -Value $line -Encoding UTF8 }
    return $v
}

Note "Paste the Web-app config values from Firebase Console."
Read-Or-Default "NEXT_PUBLIC_FIREBASE_API_KEY"
Read-Or-Default "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN" "$($ProjectId).firebaseapp.com"
Read-Or-Default "NEXT_PUBLIC_FIREBASE_PROJECT_ID" $ProjectId
Read-Or-Default "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET" "$($ProjectId).appspot.com"
Read-Or-Default "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"
Read-Or-Default "NEXT_PUBLIC_FIREBASE_APP_ID"

Read-Or-Default "FIREBASE_PROJECT_ID" $ProjectId
Read-Or-Default "FIREBASE_CLIENT_EMAIL"
$rawKey = Read-Host "FIREBASE_PRIVATE_KEY (paste full JSON-escaped PEM; will be JSON-encoded)"
$privateKey = $rawKey.Replace('"','\\"').Replace([Environment]::NewLine,"\\n")
$privateKey = "`"$privateKey`""
$existing = (Select-String -Path $envPath -Pattern "^FIREBASE_PRIVATE_KEY=" | Select-Object -First 1).Line
$line = "FIREBASE_PRIVATE_KEY=$privateKey"
if ($existing) { (Get-Content $envPath) -replace [regex]::Escape($existing), $line | Set-Content $envPath -Encoding UTF8 }
else { Add-Content -Path $envPath -Value $line -Encoding UTF8 }

Read-Or-Default "GEMINI_API_KEY"
Read-Or-Default "GEMINI_MODEL" "gemini-2.5-flash"
Read-Or-Default "GEMINI_FALLBACK_MODELS" "gemini-2.0-flash,gemini-1.5-flash"

# Generate ENCRYPTION_KEY if blank
$ek = Read-Or-Default "ENCRYPTION_KEY"
if (-not $ek -or $ek -match '""\s*$' -or $ek -match '=$') {
    $ek = node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
    $existing = (Select-String -Path $envPath -Pattern "^ENCRYPTION_KEY=" | Select-Object -First 1).Line
    $line = "ENCRYPTION_KEY=`"$ek`""
    if ($existing) { (Get-Content $envPath) -replace [regex]::Escape($existing), $line | Set-Content $envPath -Encoding UTF8 }
    else { Add-Content -Path $envPath -Value $line -Encoding UTF8 }
    Ok "ENCRYPTION_KEY generated"
}

Read-Or-Default "RATE_LIMIT_WINDOW_MS" "900000"
Read-Or-Default "RATE_LIMIT_MAX" "100"

npm run validate-env | Out-Null
if ($LASTEXITCODE -ne 0) {
    Warn "validate-env reported issues; review .env.local and re-run if needed"
}

# ----------------------------------------------------------------------
# 6. Mirror secrets to GCP Secret Manager
# ----------------------------------------------------------------------
Step "6/10  Mirror secrets to GCP Secret Manager"

function New-Or-Update-Secret($name, $value) {
    $tmp = New-TemporaryFile
    Set-Content -Path $tmp -Value $value -NoNewline
    try {
        gcloud secrets describe $name --project=$ProjectId 2>$null | Out-Null
        if ($LASTEXITCODE -eq 0) {
            gcloud secrets versions add $name --data-file=$tmp --project=$ProjectId 2>&1 | Out-Null
            Ok "Updated secret $name"
        }
    } catch {
        gcloud secrets create $name --replication-policy=automatic --data-file=$tmp --project=$ProjectId 2>&1 | Out-Null
        Ok "Created secret $name"
    } finally {
        Remove-Item $tmp -Force
    }
}

$credJson = Ask "Path to downloaded Firebase service-account JSON" "keys/firebase-admin.json"
New-Or-Update-Secret "firebase-admin-json" (Get-Content -Raw $credJson)
New-Or-Update-Secret "firebase-private-key" (Read-Host "Paste FIREBASE_PRIVATE_KEY PEM")
New-Or-Update-Secret "gemini-api-key" $env:GEMINI_API_KEY
New-Or-Update-Secret "encryption-key" $ek

# Grant the default Cloud Run SA access to read secrets
$runSa = "$($ProjectId)@appspot.gserviceaccount.com"
foreach ($s in @("firebase-admin-json","firebase-private-key","gemini-api-key","encryption-key")) {
    gcloud secrets add-iam-policy-binding $s --member="serviceAccount:$runSa" --role="roles/secretmanager.secretAccessor" --project=$ProjectId 2>&1 | Out-Null
}
Ok "Secret IAM bindings applied"

# ----------------------------------------------------------------------
# 7. Firestore rules + indexes
# ----------------------------------------------------------------------
Step "7/10  Deploy Firestore rules + indexes"
firebase deploy --only firestore:rules,firestore:indexes
Ok "Firestore deployed"

# ----------------------------------------------------------------------
# 8. Build, push, deploy to Cloud Run + Firebase Hosting
# ----------------------------------------------------------------------
Step "8/10  Build & deploy (Cloud Build -> Cloud Run + Hosting)"
gcloud builds submit --config=cloudbuild.yaml --project=$ProjectId

# Attach runtime env + secrets to the Cloud Run service
$envVars = @(
    "NODE_ENV=production",
    "NEXT_PUBLIC_APP_ENV=production",
    "FIREBASE_PROJECT_ID=$ProjectId"
) -join ","
gcloud run services update $Service --region=$Region --project=$ProjectId `
    --set-env-vars=$envVars `
    --set-secrets="FIREBASE_CLIENT_EMAIL=firebase-client-email:latest,FIREBASE_PRIVATE_KEY=firebase-private-key:latest,GEMINI_API_KEY=gemini-api-key:latest,ENCRYPTION_KEY=encryption-key:latest" `
    --allow-unauthenticated | Out-Null

Ok "Cloud Run service $Service updated"

# Deploy Firebase Hosting (rewrites -> Cloud Run)
firebase deploy --only hosting
Ok "Firebase Hosting deployed"

# ----------------------------------------------------------------------
# 9. Custom domain (optional)
# ----------------------------------------------------------------------
Step "9/10  Custom domain (optional)"
$useDomain = Ask "Map a custom domain to the Cloud Run service? (y/N)" "N"
if ($useDomain -eq "y") {
    $domain = Ask "Domain (e.g. studio.vanniejay.com)"
    gcloud run domain-mappings create --service=$Service --domain=$domain --region=$Region --project=$ProjectId
    Write-Host "Add the A/CNAME records gcloud prints to your DNS, then re-run." -ForegroundColor Yellow
}

# ----------------------------------------------------------------------
# 10. Verify
# ----------------------------------------------------------------------
Step "10/10  Verify"
$url = (gcloud run services describe $Service --region=$Region --project=$ProjectId --format="value(status.url)" 2>$null).Trim()
if (-not $url) { $url = "https://$Service-$Region.a.run.app" }
Write-Host "Testing $url/api/health ..." -ForegroundColor Cyan
try {
    $h = Invoke-WebRequest -Uri "$url/api/health" -UseBasicParsing -TimeoutSec 30
    if ($h.StatusCode -eq 200) { Ok "HEALTH OK: $($h.Content)" }
    else { Warn "HEALTH returned $($h.StatusCode)" }
} catch { Warn "HEALTH request failed: $($_.Exception.Message)" }
Write-Host "Testing $url/auth/signin ..." -ForegroundColor Cyan
try {
    $s = Invoke-WebRequest -Uri "$url/auth/signin" -UseBasicParsing -TimeoutSec 30
    if ($s.StatusCode -eq 200) { Ok "SIGNIN OK ($($s.StatusCode))" }
    else { Warn "SIGNIN returned $($s.StatusCode)" }
} catch { Warn "SIGNIN request failed: $($_.Exception.Message)" }

Write-Host "`nDeployment complete. Live URL: $url" -ForegroundColor Green

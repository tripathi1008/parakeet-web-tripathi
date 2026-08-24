<#>
.SYNOPSIS
    ParakeetAI - Complete Build & Deploy Script for Windows
.DESCRIPTION
    Runs everything: install, test, build, docker, mobile prep
#>

$ErrorActionPreference = "Stop"

# Colors
$Red = [ConsoleColor]::Red
$Green = [ConsoleColor]::Green
$Yellow = [ConsoleColor]::Yellow
$Blue = [ConsoleColor]::Cyan
$Gray = [ConsoleColor]::Gray

function Write-Log($Message) { Write-Host "[$(Get-Date -Format 'HH:mm:ss')] $Message" -ForegroundColor $Blue }
function Write-Success($Message) { Write-Host "✓ $Message" -ForegroundColor $Green }
function Write-Warn($Message) { Write-Host "⚠ $Message" -ForegroundColor $Yellow }
function Write-Error($Message) { Write-Host "✗ $Message" -ForegroundColor $Red; exit 1 }

function Check-Command($Name) {
    try { & $Name --version 2>$null | Out-Null; Write-Success "$Name found"; return $true }
    catch { Write-Error "$Name not found. Please install $Name first."; return $false }
}

$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $ProjectDir

Write-Log "=== ParakeetAI Complete Build ==="

# 1. Prerequisites
Write-Log "Checking prerequisites..."
$AllGood = $true
$AllGood = (Check-Command "node") -and $AllGood
$AllGood = (Check-Command "npm") -and $AllGood
$AllGood = (Check-Command "python") -and $AllGood
$AllGood = (Check-Command "pip") -and $AllGood
$AllGood = (Check-Command "docker") -and $AllGood
if (-not $AllGood) { exit 1 }

# 2. Environment
if (-not (Test-Path ".env.local")) {
    Write-Warn ".env.local not found. Creating from template..."
    Copy-Item .env.example .env.local
    Write-Error "Please edit .env.local with NVIDIA_API_KEY and AUTH_SECRET, then re-run."
}

# 3. Install dependencies
Write-Log "Installing npm dependencies..."
npm ci

# 4. Generate Prisma client
Write-Log "Generating Prisma client..."
npx prisma generate

# 5. Push database schema
Write-Log "Pushing database schema..."
npx prisma db push

# 6. Run tests
Write-Log "Running unit tests..."
npx jest --ci

# 7. Build Next.js app
Write-Log "Building Next.js application..."
npm run build

# 8. Build Docker images
Write-Log "Building Docker images..."
docker compose build

# 8. Mobile preparation (if on macOS)
if ($IsMacOS) {
    Write-Log "Preparing mobile builds..."
    $env:NEXT_STATIC_EXPORT = "true"
    npm run build
    npx cap sync
    Write-Success "Mobile projects ready. Run 'npx cap open ios' or 'npx cap open android'"
}

# Summary
Write-Log "`n=== BUILD COMPLETE ==="
Write-Success "All done! 🚀"
Write-Host ""
Write-Host "Next steps:" -ForegroundColor $Blue
Write-Host "  1. Development:    .\start.ps1"
Write-Host "  2. Docker:         docker compose up -d"
Write-Host "  3. Mobile iOS:     npx cap open ios"
Write-Host "  4. Mobile Android: npx cap open android"
Write-Host "  5. Deploy:         git push origin main (triggers CI/CD)"
Write-Host ""
Write-Host "Health checks:" -ForegroundColor $Blue
Write-Host "  App:      http://localhost:3000/api/health"
Write-Host "  Sidecar:  http://localhost:8756/health"
Write-Host ""
Write-Success "All done! 🚀"
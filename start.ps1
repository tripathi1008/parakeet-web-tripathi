<#>
.SYNOPSIS
    ParakeetAI - Cross-platform startup script for Windows
.DESCRIPTION
    Starts the ParakeetAI application with transcription sidecar and Next.js app
    Works on Windows PowerShell 5.1+
#>

$ErrorActionPreference = "Stop"

# Colors for output
$Red = [ConsoleColor]::Red
$Green = [ConsoleColor]::Green
$Yellow = [ConsoleColor]::Yellow
$Blue = [ConsoleColor]::Cyan
$Gray = [ConsoleColor]::Gray

function Write-Color($Message, $Color) {
    Write-Host $Message -ForegroundColor $Color
}

$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $ProjectDir

Write-Color "=== ParakeetAI Startup ===" $Blue
Write-Color "Project directory: $ProjectDir" $Blue

# Check prerequisites
function Check-Command($Name, $Command) {
    try {
        & $Command --version 2>$null | Out-Null
        Write-Color "✓ $Name found" $Green
        return $true
    } catch {
        Write-Color "✗ $Name not found. Please install $Name first." $Red
        return $false
    }
}

Write-Color "`nChecking prerequisites..." $Blue
$AllGood = $true
$AllGood = (Check-Command "node" "node") -and $AllGood
$AllGood = (Check-Command "npm" "npm") -and $AllGood
$AllGood = (Check-Command "python" "python") -and $AllGood
$AllGood = (Check-Command "pip" "pip") -and $AllGood

if (-not $AllGood) { exit 1 }

# Check Node version
$NodeVersion = (node -v).TrimStart('v')
$RequiredNode = 20
if ([int]($NodeVersion.Split('.')[0]) -lt $RequiredNode) {
    Write-Color "⚠ Node version $NodeVersion < $RequiredNode. May cause issues." $Yellow
}

# Check Python version
$PythonVersion = python -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')"
$RequiredPython = "3.10"
if ([version]$PythonVersion -lt [version]$RequiredPython) {
    Write-Color "⚠ Python version $PythonVersion < $RequiredPython. May cause issues." $Yellow
}

# Install npm dependencies if needed
if (-not (Test-Path "node_modules") -or -not (Test-Path "node_modules/.package-lock.json")) {
    Write-Color "`nInstalling npm dependencies..." $Blue
    npm ci
}

# Generate Prisma client
Write-Color "`nGenerating Prisma client..." $Blue
npx prisma generate

# Push database schema
Write-Color "`nPushing database schema..." $Blue
npx prisma db push

# Seed database if empty
Write-Color "`nSeeding database..." $Blue
npm run db:seed 2>$null || $true

# Check if .env.local exists
if (-not (Test-Path ".env.local")) {
    Write-Color "`n⚠ .env.local not found. Creating from template..." $Yellow
    Copy-Item .env.example .env.local
    Write-Color "Please edit .env.local with your NVIDIA_API_KEY and AUTH_SECRET" $Red
    Write-Color "Generate AUTH_SECRET with: [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes(32) | ForEach-Object { '{0:x2}' -f $_ }" $Yellow
    exit 1
}

# Check required env vars
$EnvContent = Get-Content .env.local -Raw
if ($EnvContent -notmatch 'NVIDIA_API_KEY=') {
    Write-Color "`n✗ NVIDIA_API_KEY not set in .env.local" $Red
    Write-Color "Get your key from https://build.nvidia.com/" $Red
    exit 1
}

if ($EnvContent -notmatch 'AUTH_SECRET=' -or ($EnvContent -match 'AUTH_SECRET=(.+)' -and $matches[1].Length -lt 32)) {
    Write-Color "`n✗ AUTH_SECRET not set or too short (< 32 chars) in .env.local" $Red
    Write-Color "Generate with: [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes(32) | ForEach-Object { '{0:x2}' -f $_ }" $Yellow
    exit 1
}

Write-Color "`n✓ Environment validated" $Green

# Start sidecar in background
Write-Color "`nStarting transcription sidecar..." $Blue

# Kill any existing sidecar processes
Get-Process -Name python -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "*stt-sidecar*" } | Stop-Process -Force 2>$null
Start-Sleep -Seconds 1

# Set optimal settings
$env:STT_MODEL = "small.en"
$env:STT_DEVICE = "cpu"
$env:STT_COMPUTE_TYPE = "int8"
$env:STT_CPU_THREADS = [Environment]::ProcessorCount

# Start sidecar
$SidecarProcess = Start-Process python -ArgumentList "stt-sidecar/server.py" -PassThru
Write-Color "Sidecar started (PID: $($SidecarProcess.Id))" $Green

# Wait for sidecar to be ready
Write-Color "`nWaiting for sidecar model to load..." $Blue
$Ready = $false
for ($i = 1; $i -le 120; $i++) {
    try {
        $Response = Invoke-WebRequest -Uri "http://127.0.0.1:8756/health" -TimeoutSec 2 -UseBasicParsing
        if ($Response.Content -match '"loaded":true') {
            $Ready = $true
            break
        }
    } catch { }
    Write-Host "." -NoNewline -ForegroundColor $Gray
    Start-Sleep -Seconds 2
}

if (-not $Ready) {
    Write-Color "`n✗ Sidecar failed to start within 4 minutes" $Red
    Stop-Process -Id $SidecarProcess.Id -Force 2>$null
    exit 1
}
Write-Color "`n✓ Sidecar ready!" $Green

# Start Next.js app
Write-Color "`nStarting Next.js app..." $Blue
$NextProcess = Start-Process npm -ArgumentList "run dev" -PassThru

# Cleanup function
function Cleanup {
    Write-Color "`nShutting down..." $Yellow
    Stop-Process -Id $NextProcess.Id -Force -ErrorAction SilentlyContinue
    Stop-Process -Id $SidecarProcess.Id -Force -ErrorAction SilentlyContinue
    Get-Process -Name python -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "*stt-sidecar*" } | Stop-Process -Force -ErrorAction SilentlyContinue
    Write-Color "Done." $Green
    exit 0
}

# Register cleanup on exit
$global:SidecarPID = $SidecarProcess.Id
$global:NextPID = $NextProcess.Id

[System.Console]::CancelKeyPress += {
    Cleanup
}

Write-Color "`n=== ParakeetAI is running ===" $Green
Write-Color "App: http://localhost:3000" $Blue
Write-Color "Sidecar health: http://127.0.0.1:8756/health" $Blue
Write-Color "Press Ctrl+C to stop" $Yellow

# Keep script running
while ($true) { Start-Sleep -Seconds 10 }
# ParakeetAI - One-command startup (Optimized)
# Right-click this file → "Run with PowerShell"

Write-Host "=== ParakeetAI Startup (Optimized) ===" -ForegroundColor Cyan

# Kill any existing processes
Get-Process -Name python -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "*stt-sidecar*" } | Stop-Process -Force 2>$null
Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like "*next*" } | Stop-Process -Force 2>$null

# Check for GPU
$hasGpu = $false
if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
    try {
        nvidia-smi | Out-Null
        $hasGpu = $true
        Write-Host "GPU detected: Using CUDA acceleration" -ForegroundColor Green
    } catch {
        Write-Host "nvidia-smi found but failed, using CPU" -ForegroundColor Yellow
    }
} else {
    Write-Host "No GPU detected, using CPU (optimized)" -ForegroundColor Yellow
}

# Optimal settings for speed + accuracy on CPU
$model = "small.en"          # Best accuracy/speed balance
$device = if ($hasGpu) { "cuda" } else { "cpu" }
$compute = if ($hasGpu) { "float16" } else { "int8" }
$threads = [Environment]::ProcessorCount - 1

$python = "C:\opencode-nvidia\.venv\Scripts\python.exe"
$sidecarScript = "C:\opencode-nvidia\parakeet-web\stt-sidecar\server.py"

$env:STT_MODEL = $model
$env:STT_DEVICE = $device
$env:STT_COMPUTE_TYPE = $compute
$env:STT_CPU_THREADS = $threads

Write-Host "Starting transcription sidecar ($model on $device, $threads threads)..." -ForegroundColor Cyan

# Start sidecar in new window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd C:\opencode-nvidia\parakeet-web; `$env:STT_MODEL='$model'; `$env:STT_DEVICE='$device'; `$env:STT_COMPUTE_TYPE='$compute'; `$env:STT_CPU_THREADS='$threads'; & '$python' '$sidecarScript'"

# Wait for sidecar to be ready (pre-warmed model loads fast)
Write-Host "Waiting for sidecar to be ready..." -ForegroundColor Yellow
$ready = $false
for ($i = 0; $i -lt 90; $i++) {  # 3 minutes max
    try {
        $resp = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:8756/health" -TimeoutSec 3
        $data = $resp.Content | ConvertFrom-Json
        if ($data.loaded) {
            $ready = $true
            break
        }
        if ($i % 10 -eq 0) { Write-Host " [$i s]" -NoNewline -ForegroundColor Gray }
    } catch { 
        if ($i % 10 -eq 0) { Write-Host " ." -NoNewline -ForegroundColor Gray }
    }
    Start-Sleep -Seconds 2
}

if (-not $ready) {
    Write-Host "`nSidecar not ready. Check the sidecar window." -ForegroundColor Red
    return
}

Write-Host "`nSidecar ready! Starting Next.js app..." -ForegroundColor Green

# Start Next.js app
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd C:\opencode-nvidia\parakeet-web; npm run dev"

Write-Host "`n=== READY ===" -ForegroundColor Cyan
Write-Host "1. App: http://localhost:3000" -ForegroundColor White
Write-Host "2. Sign in: demo@parakeet.local / demo1234" -ForegroundColor White
Write-Host "3. Create session → Start → Share Chrome Tab + 'Also share tab audio'" -ForegroundColor White
Write-Host "4. Press Retry on 'Them' pill if needed" -ForegroundColor White
# CLOUD-03 Predictive Autoscaling - PowerShell Demo Launcher
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "      CLOUD-03: PREDICTIVE AUTOSCALING WITH LOAD FORECASTING" -ForegroundColor Green
Write-Host "                    LIVE PROJECT DEMONSTRATION" -ForegroundColor Green
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

Write-Host "[1/3] Starting FastAPI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Yellow
Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "cd '$root'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"

Start-Sleep -Seconds 3

Write-Host "[2/3] Starting Predictive Controller (Local Dry-Run) ..." -ForegroundColor Yellow
Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "cd '$root'; .\.venv\Scripts\python.exe controller\k8s_controller.py --model elasticnet --interval 5 --dry-run --app-url http://127.0.0.1:8000"

Start-Sleep -Seconds 2

Write-Host "[3/3] Launching React Dashboard on http://localhost:3000 ..." -ForegroundColor Yellow
Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm run dev"

Start-Sleep -Seconds 3

Write-Host "Opening Browser to Dashboard..." -ForegroundColor Green
Start-Process "http://127.0.0.1:8000"

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "All services started successfully!" -ForegroundColor Green
Write-Host "  - Main UI:          http://127.0.0.1:8000 (or http://localhost:8000)" -ForegroundColor White
Write-Host "  - Vite Dev UI:      http://localhost:3000" -ForegroundColor White
Write-Host "  - Swagger API Docs: http://127.0.0.1:8000/docs" -ForegroundColor White
Write-Host ""
Write-Host "To stop services, run: .\stop_demo.bat or close the opened windows." -ForegroundColor Yellow
Write-Host "=====================================================================" -ForegroundColor Cyan

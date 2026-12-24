@echo off
TITLE CLOUD-03 Predictive Autoscaling - Demo Launcher
COLOR 0A

echo =====================================================================
echo       CLOUD-03: PREDICTIVE AUTOSCALING WITH LOAD FORECASTING
echo                     LIVE PROJECT DEMONSTRATION
echo =====================================================================
echo.

cd /d "%~dp0"

echo [1/3] Starting FastAPI Workload & Dashboard Engine on http://127.0.0.1:8000 ...
start "CLOUD-03 FastAPI Backend" cmd /k "cd /d "%~dp0" && .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"

timeout /t 3 /nobreak >nul

echo [2/3] Starting Predictive Autoscaler Controller (Dry-Run / Local mode) ...
start "CLOUD-03 Controller" cmd /k "cd /d "%~dp0" && .\.venv\Scripts\python.exe controller\k8s_controller.py --model elasticnet --interval 5 --dry-run --app-url http://127.0.0.1:8000"

timeout /t 2 /nobreak >nul

echo [3/3] Launching React Development Server on http://localhost:3000 ...
start "CLOUD-03 Vite Frontend" cmd /k "cd /d "%~dp0\frontend" && npm run dev"

timeout /t 3 /nobreak >nul

echo Opening Browser to Dashboard...
start http://127.0.0.1:8000

echo.
echo =====================================================================
echo [SUCCESS] All services started!
echo.
echo Dashboard URLs:
echo   - Main UI:             http://127.0.0.1:8000  (or http://localhost:8000)
echo   - Vite Dev UI:         http://localhost:3000
echo   - Swagger API Docs:    http://127.0.0.1:8000/docs
echo   - Raw Metrics:         http://127.0.0.1:8000/metrics
echo.
echo If one port takes time to load, refresh or try http://127.0.0.1:8000 !
echo To stop all services, run stop_demo.bat
echo =====================================================================
pause

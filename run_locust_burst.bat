@echo off
TITLE CLOUD-03 - Locust Burst Load Generator
COLOR 0E

echo =====================================================================
echo          CLOUD-03: LOCUST 3-STAGE BURST WORKLOAD TEST
echo   Stage 1: Steady (15 Users) - Stage 2: BURST (80 Users) - Recovery
echo =====================================================================
echo.

cd /d "%~dp0"

echo Choose an execution mode:
echo [1] Run Automated 3-Stage Burst (Recommended - Runs directly in terminal)
echo [2] Launch Locust Web UI (http://127.0.0.1:8089)
echo.
set /p choice="Enter choice [1 or 2]: "

if "%choice%"=="2" goto webui
goto headless

:webui
echo Starting Locust Web UI on http://127.0.0.1:8089 ...
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://127.0.0.1:8089"
.\.venv\Scripts\locust.exe -f loadtest\locustfile.py --host http://127.0.0.1:8000 --web-host 0.0.0.0 --web-port 8089
goto end

:headless
echo Starting Automated Multi-Stage Burst targeting http://127.0.0.1:8000 ...
echo Watch your Dashboard at http://127.0.0.1:8000 react in real time!
.\.venv\Scripts\locust.exe -f loadtest\locustfile.py --host http://127.0.0.1:8000 --headless -t 210s
goto end

:end
pause

@echo off
TITLE CLOUD-03 - Stop Demo Services
echo Stopping all CLOUD-03 processes...

taskkill /FI "WINDOWTITLE eq CLOUD-03*" /F /T >nul 2>&1
taskkill /IM node.exe /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| find ":8000" ^| find "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| find ":3000" ^| find "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| find ":5173" ^| find "LISTENING"') do taskkill /F /PID %%a >nul 2>&1

echo All CLOUD-03 demonstration processes stopped successfully.
pause

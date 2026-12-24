@echo off
TITLE CLOUD-03 - Docker Compose Stack
COLOR 0B

echo =====================================================================
echo           CLOUD-03: DOCKER COMPOSE MULTI-CONTAINER STACK
echo =====================================================================
echo.

cd /d "%~dp0"

docker ps >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [INFO] Docker Desktop is not running yet.
    echo Launching Docker Desktop automatically...
    if exist "%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe" (
        start "" "%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe"
    ) else if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" (
        start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
    ) else (
        echo [ERROR] Please start Docker Desktop manually and re-run this script.
        pause
        exit /b 1
    )
    echo.
    echo Waiting for Docker engine to initialize (this takes 20-30 seconds)...
    
    :wait_loop
    timeout /t 5 /nobreak >nul
    docker ps >nul 2>&1
    if %ERRORLEVEL% NEQ 0 (
        echo ... waiting for Docker daemon to become ready ...
        goto wait_loop
    )
    echo [SUCCESS] Docker Desktop Engine is active!
)

echo.
echo Building and launching CLOUD-03 Docker containers...
docker compose up --build -d

if %ERRORLEVEL% EQU 0 (
    echo.
    echo =====================================================================
    echo [SUCCESS] All 4 Containers are UP and Running!
    echo   - React Frontend:    http://localhost:3000
    echo   - FastAPI Backend:   http://localhost:8000
    echo   - Prometheus:        http://localhost:9090
    echo =====================================================================
    timeout /t 3 >nul
    start http://localhost:3000
) else (
    echo [ERROR] Docker Compose build failed.
)

pause

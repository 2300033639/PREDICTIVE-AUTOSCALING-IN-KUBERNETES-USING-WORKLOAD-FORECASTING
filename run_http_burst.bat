@echo off
TITLE CLOUD-03 - Instant HTTP Burst Generator
COLOR 0C

cd /d "%~dp0"
.\.venv\Scripts\python.exe run_http_burst.py
pause

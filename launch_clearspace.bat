@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
    echo Virtual environment not found at .venv\Scripts\python.exe
    pause
    exit /b 1
)
start "" ".venv\Scripts\pythonw.exe" main.py %*
if errorlevel 1 (
    ".venv\Scripts\python.exe" main.py %*
    pause
)

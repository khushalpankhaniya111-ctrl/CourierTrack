@echo off
setlocal
set "BACKEND_DIR=%~dp0"
set "VENV_PYTHON=%BACKEND_DIR%venv\Scripts\python.exe"

if not exist "%VENV_PYTHON%" (
    echo Virtual environment not found at "%VENV_PYTHON%".
    exit /b 1
)

"%VENV_PYTHON%" "%BACKEND_DIR%run.py" %*

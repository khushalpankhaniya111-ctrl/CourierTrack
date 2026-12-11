$ErrorActionPreference = "Stop"
$BackendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$VenvPython = Join-Path $BackendDir "venv\Scripts\python.exe"
$RunScript = Join-Path $BackendDir "run.py"

if (-not (Test-Path $VenvPython)) {
    Write-Error "Virtual environment not found at $VenvPython. Create it with: python -m venv venv"
    exit 1
}

& $VenvPython $RunScript @args

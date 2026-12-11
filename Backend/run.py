import os
import subprocess
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
VENV_PYTHON = BASE_DIR / "venv" / "Scripts" / "python.exe"


def _ensure_venv() -> None:
    """Re-launch using Backend/venv automatically if invoked with system Python."""
    if VENV_PYTHON.exists():
        current = Path(sys.executable).resolve()
        target = VENV_PYTHON.resolve()
        if current != target:
            code = subprocess.call([str(target), str(Path(__file__).resolve()), *sys.argv[1:]])
            raise SystemExit(code)


def main() -> None:
    _ensure_venv()

    import uvicorn
    from dotenv import load_dotenv

    load_dotenv(BASE_DIR / ".env")
    host = os.getenv("BACKEND_HOST", "127.0.0.1")
    port = int(os.getenv("BACKEND_PORT", "8000"))
    reload_enabled = os.getenv("BACKEND_RELOAD", "true").lower() in {"1", "true", "yes"}

    uvicorn.run(
        "app.main:app",
        host=host,
        port=port,
        reload=reload_enabled,
        app_dir=str(BASE_DIR),
    )


if __name__ == "__main__":
    main()

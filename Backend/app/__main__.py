from pathlib import Path
import os
import uvicorn
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

uvicorn.run(
    "app.main:app",
    host=os.getenv("BACKEND_HOST", "127.0.0.1"),
    port=int(os.getenv("BACKEND_PORT", "8000")),
    reload=os.getenv("BACKEND_RELOAD", "true").lower() in {"1", "true", "yes"},
    app_dir=str(BASE_DIR),
)

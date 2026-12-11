# CourierTrack Backend (FastAPI + PostgreSQL)

FastAPI authentication backend with PostgreSQL (`users` table), bcrypt password hashing, JWT Access & Refresh token rotation, last-login tracking, and single-session enforcement.

## How to Start the Backend

Navigate to the `Backend` directory:

```powershell
cd Backend
```

Then run any one of these commands:

### Option 1: PowerShell (Recommended)

```powershell
.\start
```

*(or explicitly `.\start.ps1`)*

### Option 2: Command Prompt (CMD)

```bat
start.bat
```

### Option 3: Python

```powershell
python run.py
```

`run.py` automatically detects and re-launches with `Backend\venv\Scripts\python.exe` if you invoke it with system Python.

### Option 4: Module Execution (inside activated `venv`)

```powershell
.\venv\Scripts\python.exe -m app
```

Once running:
- **API Base URL:** `http://127.0.0.1:8000`
- **Health Check:** `http://127.0.0.1:8000/health`
- **Interactive Docs (Swagger):** `http://127.0.0.1:8000/docs`

## First-Time Setup (New Machine)

1. Create and populate the virtual environment:
   ```powershell
   cd Backend
   python -m venv venv
   .\venv\Scripts\pip.exe install -r requirements.txt
   ```
2. Copy `.env.example` to `.env` and set your PostgreSQL credentials and `JWT_SECRET_KEY`:
   ```env
   BACKEND_HOST=127.0.0.1
   BACKEND_PORT=8000
   BACKEND_RELOAD=true
   FRONTEND_ORIGIN=http://localhost:5173
   DATABASE_URL=postgresql+psycopg://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/couriertrack
   JWT_SECRET_KEY=your_jwt_secret_key_here
   JWT_ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=15
   REFRESH_TOKEN_EXPIRE_DAYS=7
   ```
   > If your PostgreSQL password contains `@`, URL-encode it as `%40` (note: `app/config.py` also handles unescaped `@` automatically).
3. Ensure the `couriertrack` database exists in PostgreSQL (see `setup.sql`). The `users` table and 4 demo role accounts are created automatically on startup.

## Authentication Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Checks API & PostgreSQL connectivity |
| `POST` | `/auth/register` | Public | Creates a user (`admin`, `rider`, `parcel_person`, `receiver`) and returns Access + Refresh tokens |
| `POST` | `/auth/login` | Public | Authenticates user, updates `last_login_at`, rotates `active_session_id`, returns Access + Refresh tokens |
| `POST` | `/auth/refresh` | Public (Refresh Token) | Rotates Refresh token and issues a new Access token |
| `GET` | `/auth/me` | Bearer Access Token | Verifies JWT signature & active session and returns current user |
| `POST` | `/auth/logout` | Access or Refresh Token | Revokes the active session in PostgreSQL |
| `GET` | `/auth/users` | Admin (`role=admin`) | Lists all registered users with roles and `last_login_at` |

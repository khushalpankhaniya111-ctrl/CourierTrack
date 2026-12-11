# CourierTrack

Role-based courier management platform built with **FastAPI + PostgreSQL** (Backend) and **React + TypeScript + Vite** (Frontend) using JWT Access & Refresh token authentication and single-tab active session enforcement.

## Project Structure

```text
CourierTrack/
├── Backend/    # FastAPI, SQLAlchemy, PostgreSQL, JWT Auth
└── Frontend/   # React + TypeScript (components, pages, context, services)
```

## Quick Start

### 1. Start the Backend

Open a terminal in the `Backend` folder:

```powershell
cd Backend
```

Start the FastAPI server using any of these single commands (no manual `venv` activation required):

- **PowerShell:**
  ```powershell
  .\start
  ```
- **Command Prompt (CMD):**
  ```bat
  start.bat
  ```
- **Python (auto-switches to `Backend/venv`):**
  ```powershell
  python run.py
  ```

The backend runs at `http://127.0.0.1:8000` (Swagger UI at `http://127.0.0.1:8000/docs`).

See [`Backend/README.md`](./Backend/README.md) for environment variables, PostgreSQL setup, and API endpoints.

### 2. Start the Frontend

Open a second terminal in the `Frontend` folder:

```powershell
cd Frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

See [`Frontend/README.md`](./Frontend/README.md) for frontend structure and client JWT store details.

## Roles & Demo Accounts

On first startup, the backend automatically creates the `users` table in PostgreSQL and seeds 4 demo accounts (all using password `Password@123`):

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| `admin` (Admin) | Aarav Mehta | `admin@couriertrack.com` | `Password@123` |
| `rider` (Rider) | Vikram Rao | `rider@couriertrack.com` | `Password@123` |
| `parcel_person` (Parcel Person) | Priya Nair | `parcel@couriertrack.com` | `Password@123` |
| `receiver` (Receiver) | Neha Kapoor | `receiver@couriertrack.com` | `Password@123` |

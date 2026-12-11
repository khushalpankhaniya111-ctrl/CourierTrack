# CourierTrack Frontend (React + TypeScript + Vite)

Structured React frontend with role-aware views (`Admin`, `Rider`, `Parcel Person`, `Receiver`), client-side JWT verification, automatic Access/Refresh token handling, and single-tab logout synchronization.

## How to Start the Frontend

```powershell
cd Frontend
npm install
npm run dev
```

App runs at `http://localhost:5173` (configured via `VITE_API_BASE_URL` in `Frontend/.env`, defaulting to `http://localhost:8000`).

### Build & Lint

```powershell
npm run build
npm run lint
```

## Folder Structure

```text
src/
├── components/
│   ├── auth/      # RoleBadge, SessionStatusCard
│   ├── common/    # AlertBanner
│   └── layout/    # Navbar, ProtectedRoute
├── context/       # AuthContext, authContextState, useAuth
├── pages/         # LoginPage, RegisterPage, DashboardPage, ProfilePage
├── services/      # apiClient, authService, tokenStore
├── types/         # auth.ts (roles, token & user interfaces)
└── utils/         # jwt.ts (local JWT decoding & expiry checks)
```

## Auth & Tab Sync Behavior

- **Client JWT Verification:** On reload and navigation, the app validates the access token locally in `sessionStorage` to display user name, role, and last login timestamp with **zero redundant `/auth/me` calls**.
- **Automatic Refresh:** When the access token expires, `apiClient.ts` exchanges the refresh token once via `POST /auth/refresh` (with in-flight deduplication).
- **Single-Tab Enforcement:** Logging in from one tab broadcasts a `NEW_LOGIN` event over `BroadcastChannel` + `localStorage`, immediately logging out every other parallel tab.

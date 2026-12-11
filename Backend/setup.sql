-- Step 1: Run this in pgAdmin Query Tool connected to the default "postgres" database
-- (Or right-click Databases -> Create -> Database -> Name: couriertrack)
CREATE DATABASE couriertrack;

-- Step 2: Optional — FastAPI automatically creates the users table and seeds 4 demo
-- role accounts on startup. If you prefer creating the table manually in pgAdmin,
-- connect to the "couriertrack" database and run the SQL below:

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(32),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('admin', 'rider', 'parcel_person', 'receiver')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    active_session_id VARCHAR(64),
    refresh_token_hash VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_users_email ON users (email);
CREATE INDEX IF NOT EXISTS ix_users_role ON users (role);

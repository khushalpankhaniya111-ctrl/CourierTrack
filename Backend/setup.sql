-- Step 1: Run this in pgAdmin Query Tool connected to the default "postgres" database
-- (Or right-click Databases -> Create -> Database -> Name: couriertrack)
CREATE DATABASE couriertrack;

-- Step 2: Optional — FastAPI automatically creates this table and inserts 3 sample
-- rows on startup. If you prefer creating them manually in pgAdmin, connect to the
-- "couriertrack" database and run the SQL below:

CREATE TABLE IF NOT EXISTS parcels (
    id SERIAL PRIMARY KEY,
    tracking_id VARCHAR(32) UNIQUE NOT NULL,
    sender_name VARCHAR(120) NOT NULL,
    receiver_name VARCHAR(120) NOT NULL,
    delivery_address VARCHAR(255) NOT NULL,
    weight_kg DOUBLE PRECISION NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'BOOKED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO parcels (tracking_id, sender_name, receiver_name, delivery_address, weight_kg, status)
VALUES
    ('CT-000001', 'Apex Electronics', 'Aarav Sharma', '14 MG Road, Indiranagar, Bengaluru', 1.5, 'OUT_FOR_DELIVERY'),
    ('CT-000002', 'GreenLeaf Books', 'Priya Patel', '22B Link Road, Bandra West, Mumbai', 0.8, 'ASSIGNED'),
    ('CT-000003', 'Metro Pharmacy', 'Rohan Verma', '88 Park Street, Salt Lake, Kolkata', 0.4, 'BOOKED')
ON CONFLICT (tracking_id) DO NOTHING;

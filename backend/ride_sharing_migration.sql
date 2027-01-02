-- =============================================================================
-- BSH TAXI SERVICES — RIDE SHARING DATABASE MIGRATION (PostgreSQL)
-- Matches existing BSH multi-tenant architecture (company_key = 'BSH').
-- Adjust the user FK reference (users.id) if your auth table uses a different name.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Ride Creator / Driver & Vehicle Verification Profile
CREATE TABLE IF NOT EXISTS ride_creator_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_key TEXT NOT NULL DEFAULT 'BSH',
  user_id UUID NOT NULL UNIQUE,
  driving_license_number TEXT NOT NULL,
  aadhaar_last4 CHAR(4),
  aadhaar_hash TEXT, -- store salted SHA-256 hash only; never store plain Aadhaar
  vehicle_type TEXT NOT NULL,
  vehicle_model TEXT NOT NULL,
  vehicle_registration TEXT NOT NULL,
  seating_capacity INTEGER NOT NULL CHECK (seating_capacity BETWEEN 2 AND 30),
  rc_number TEXT,
  insurance_number TEXT,
  commercial_permit_number TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  rating NUMERIC(3,2),
  reviews_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ride_creator_company ON ride_creator_profiles (company_key, verification_status);

-- 2. Shared Trips
CREATE TABLE IF NOT EXISTS shared_trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_key TEXT NOT NULL DEFAULT 'BSH',
  trip_code TEXT NOT NULL UNIQUE, -- e.g. BSH7842
  creator_id UUID NOT NULL,
  pickup_location TEXT NOT NULL,
  destination_location TEXT NOT NULL,
  via_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
  travel_date DATE NOT NULL,
  departure_time TIME NOT NULL,
  vehicle_type TEXT NOT NULL,
  vehicle_model TEXT NOT NULL,
  vehicle_registration TEXT NOT NULL,
  total_seats INTEGER NOT NULL CHECK (total_seats BETWEEN 2 AND 30),
  shared_seats INTEGER NOT NULL CHECK (shared_seats >= 1),
  available_seats INTEGER NOT NULL CHECK (available_seats >= 0),
  total_fare NUMERIC(10,2) NOT NULL CHECK (total_fare > 0),
  fare_per_person NUMERIC(10,2) NOT NULL CHECK (fare_per_person > 0),
  instructions TEXT,
  trip_mode TEXT NOT NULL DEFAULT 'one_way'
    CHECK (trip_mode IN ('one_way', 'round_trip')),
  amenities JSONB NOT NULL DEFAULT '["AC"]'::jsonb,
  arrival_time TIME,
  duration_label TEXT,
  distance_km NUMERIC(7,1),
  eta_label TEXT,
  live_lat NUMERIC(9,6),
  live_lng NUMERIC(9,6),
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'full', 'in_progress', 'completed', 'cancelled')),
  cancel_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_shared_le_total CHECK (shared_seats <= total_seats),
  CONSTRAINT chk_available_le_shared CHECK (available_seats <= shared_seats),
  CONSTRAINT chk_distinct_route CHECK (LOWER(TRIM(pickup_location)) <> LOWER(TRIM(destination_location)))
);

CREATE INDEX IF NOT EXISTS idx_shared_trips_search
  ON shared_trips (company_key, status, travel_date, departure_time);
CREATE INDEX IF NOT EXISTS idx_shared_trips_creator
  ON shared_trips (company_key, creator_id, created_at DESC);

-- 3. Join Requests
CREATE TABLE IF NOT EXISTS ride_join_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_key TEXT NOT NULL DEFAULT 'BSH',
  trip_id UUID NOT NULL REFERENCES shared_trips(id) ON DELETE CASCADE,
  passenger_id UUID NOT NULL,
  pickup_location TEXT NOT NULL,
  destination_location TEXT NOT NULL,
  seats_requested INTEGER NOT NULL CHECK (seats_requested >= 1),
  fare_per_person NUMERIC(10,2) NOT NULL CHECK (fare_per_person > 0),
  total_fare NUMERIC(10,2) NOT NULL CHECK (total_fare > 0),
  notes TEXT,
  response_note TEXT,
  booking_code TEXT UNIQUE, -- assigned when accepted (e.g. RSB-48219)
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate active (pending or accepted) join requests by the same passenger for the same trip
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_join_request
  ON ride_join_requests (trip_id, passenger_id)
  WHERE status IN ('pending', 'accepted');

CREATE INDEX IF NOT EXISTS idx_join_requests_trip ON ride_join_requests (trip_id, status);
CREATE INDEX IF NOT EXISTS idx_join_requests_passenger ON ride_join_requests (passenger_id, created_at DESC);

-- 4. Confirmed Passenger Booking Records
CREATE TABLE IF NOT EXISTS ride_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_key TEXT NOT NULL DEFAULT 'BSH',
  booking_code TEXT NOT NULL UNIQUE,
  trip_id UUID NOT NULL REFERENCES shared_trips(id) ON DELETE CASCADE,
  request_id UUID NOT NULL UNIQUE REFERENCES ride_join_requests(id) ON DELETE CASCADE,
  passenger_id UUID NOT NULL,
  creator_id UUID NOT NULL,
  seats_booked INTEGER NOT NULL CHECK (seats_booked >= 1),
  fare_per_person NUMERIC(10,2) NOT NULL CHECK (fare_per_person > 0),
  total_fare NUMERIC(10,2) NOT NULL CHECK (total_fare > 0),
  status TEXT NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('confirmed', 'completed', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'refunded')),
  seat_labels JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ride_bookings_passenger ON ride_bookings (passenger_id, status);
CREATE INDEX IF NOT EXISTS idx_ride_bookings_creator ON ride_bookings (creator_id, status);

-- 5. Ratings & Feedback
CREATE TABLE IF NOT EXISTS ride_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_key TEXT NOT NULL DEFAULT 'BSH',
  trip_id UUID NOT NULL REFERENCES shared_trips(id) ON DELETE CASCADE,
  rater_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (trip_id, rater_id)
);

-- 6. Creator Payouts
CREATE TABLE IF NOT EXISTS ride_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_key TEXT NOT NULL DEFAULT 'BSH',
  creator_id UUID NOT NULL,
  reference TEXT NOT NULL UNIQUE,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'paid')),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ride_payouts_creator ON ride_payouts (creator_id, created_at DESC);

-- 7. Notifications
CREATE TABLE IF NOT EXISTS ride_sharing_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_key TEXT NOT NULL DEFAULT 'BSH',
  user_id UUID NOT NULL,
  type TEXT NOT NULL, -- request_received | request_accepted | request_rejected | trip_cancelled | trip_completed | request_cancelled
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  trip_id UUID REFERENCES shared_trips(id) ON DELETE SET NULL,
  request_id UUID REFERENCES ride_join_requests(id) ON DELETE SET NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ride_notif_user ON ride_sharing_notifications (user_id, is_read, created_at DESC);

-- Helper: updated_at trigger
CREATE OR REPLACE FUNCTION set_ride_sharing_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ride_creator_profiles_updated ON ride_creator_profiles;
CREATE TRIGGER trg_ride_creator_profiles_updated BEFORE UPDATE ON ride_creator_profiles
  FOR EACH ROW EXECUTE FUNCTION set_ride_sharing_updated_at();

DROP TRIGGER IF EXISTS trg_shared_trips_updated ON shared_trips;
CREATE TRIGGER trg_shared_trips_updated BEFORE UPDATE ON shared_trips
  FOR EACH ROW EXECUTE FUNCTION set_ride_sharing_updated_at();

DROP TRIGGER IF EXISTS trg_ride_join_requests_updated ON ride_join_requests;
CREATE TRIGGER trg_ride_join_requests_updated BEFORE UPDATE ON ride_join_requests
  FOR EACH ROW EXECUTE FUNCTION set_ride_sharing_updated_at();

DROP TRIGGER IF EXISTS trg_ride_bookings_updated ON ride_bookings;
CREATE TRIGGER trg_ride_bookings_updated BEFORE UPDATE ON ride_bookings
  FOR EACH ROW EXECUTE FUNCTION set_ride_sharing_updated_at();

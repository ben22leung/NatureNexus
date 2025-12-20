-- Setup script for Render PostgreSQL (no database creation/switching)

CREATE TABLE IF NOT EXISTS USERS(
    id SERIAL PRIMARY KEY,
    username VARCHAR(50),
    password VARCHAR(256)
);

CREATE TABLE IF NOT EXISTS USER_TRIPS (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES USERS(id) ON DELETE CASCADE,
    trip_name VARCHAR(100) NOT NULL,
    start_date DATE,
    end_date DATE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS TRIP_HOTELS (
    id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES USER_TRIPS(id) ON DELETE CASCADE,
    hotel_api_id VARCHAR(100) NOT NULL,
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS TRIP_CAR_RENTALS (
    id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES USER_TRIPS(id) ON DELETE CASCADE,
    rental_api_id VARCHAR(100) NOT NULL,
    pickup_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
    dropoff_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
    pickup_location_ref VARCHAR(100),
    dropoff_location_ref VARCHAR(100),
    notes TEXT
);

CREATE TABLE IF NOT EXISTS TRIP_PARK_VISITS (
    id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES USER_TRIPS(id) ON DELETE CASCADE,
    park_api_code VARCHAR(20) NOT NULL,
    visit_date DATE NOT NULL,
    notes TEXT 
);

CREATE TABLE IF NOT EXISTS TRIP_TRAILS (
    id SERIAL PRIMARY KEY,
    park_visit_id INT NOT NULL REFERENCES TRIP_PARK_VISITS(id) ON DELETE CASCADE,
    trail_api_id VARCHAR(100) NOT NULL, 
    hike_date DATE,
    notes TEXT 
);

CREATE TABLE IF NOT EXISTS TRIP_WEATHER_LOCATIONS (
    id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES USER_TRIPS(id) ON DELETE CASCADE,
    location_name VARCHAR(100) NOT NULL, 
    latitude DECIMAL(9, 6) NOT NULL,
    longitude DECIMAL(9, 6) NOT NULL,
    date_of_interest DATE
);

CREATE TABLE IF NOT EXISTS itineraries (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    park_code VARCHAR(10) NOT NULL,
    start_date DATE,
    end_date DATE,
    saved_trails JSONB,
    saved_hotels JSONB,
    saved_cars JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);


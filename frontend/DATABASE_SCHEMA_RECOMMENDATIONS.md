# Database Schema Recommendations for NatureNexus

## Overview

This document outlines the recommended database schema for storing trip data from various APIs. The approach is to store snapshots of all displayed data for faster loading, offline access, and historical accuracy.

---

## Design Philosophy

**Snapshot Storage**: We store full snapshots of data that users see when planning trips, rather than just API IDs. This ensures:
- Faster page loads without repeated API calls
- Offline access to trip details
- Historical accuracy (prices, descriptions won't change retroactively)
- Reduced dependency on external API availability

**Real-time Data**: Weather forecasts are always fetched in real-time using stored coordinates, as weather data is time-sensitive and not suitable for storage.

---

## Schema Changes by Table

### 1. USER_TRIPS Table
**Status**: No changes needed - already complete

Current fields adequately support trip organization:
- `id`, `user_id`, `trip_name`, `start_date`, `end_date`, `description`, `created_at`

---

### 2. TRIP_PARK_VISITS Table

**Current Schema**:
```sql
CREATE TABLE TRIP_PARK_VISITS (
    id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES USER_TRIPS(id) ON DELETE CASCADE,
    park_api_code VARCHAR(20) NOT NULL,
    visit_date DATE NOT NULL,
    notes TEXT 
);
```

**Recommended Additional Fields**:

| Field | Type | Explanation |
|-------|------|-------------|
| `park_full_name` | VARCHAR(200) | so that we can display the park name without re-fetching from API |
| `park_description` | TEXT | so that we can show trip details offline and maintain historical accuracy of what users saw when planning |
| `park_image_url` | TEXT | so that we can display the park image in trip summaries and saved itineraries |
| `park_image_alt_text` | TEXT | so that we can provide accessible image descriptions for screen readers |
| `latitude` | DECIMAL(9,6) | so that we can show the park location on maps and fetch real-time weather data |
| `longitude` | DECIMAL(9,6) | so that we can show the park location on maps and fetch real-time weather data |
| `city` | VARCHAR(100) | so that we can display the location in trip lists without parsing address objects |
| `state_code` | VARCHAR(2) | so that we can show the state in trip summaries and filter by region |
| `postal_code` | VARCHAR(20) | so that we can search for nearby hotels using the Amadeus API |

**Data Source**: National Park Service (NPS) API - `/api/parks` endpoint

**When Stored**: When user clicks "Start Itinerary" on ParkInfoPage.jsx

---

### 3. TRIP_TRAILS Table

**Current Schema**:
```sql
CREATE TABLE TRIP_TRAILS (
    id SERIAL PRIMARY KEY,
    park_visit_id INT NOT NULL REFERENCES TRIP_PARK_VISITS(id) ON DELETE CASCADE,
    trail_api_id VARCHAR(100) NOT NULL, 
    hike_date DATE,
    notes TEXT 
);
```

**Recommended Additional Fields**:

| Field | Type | Explanation |
|-------|------|-------------|
| `trail_title` | VARCHAR(200) | so that we can display trail names without making API calls on every itinerary load |
| `trail_description` | TEXT | so that we can show what users planned to hike and remind them of trail details |
| `trail_url` | TEXT | so that we can link to official NPS trail information for detailed planning |
| `latitude` | DECIMAL(9,6) | so that we can display trails on interactive maps alongside the park location |
| `longitude` | DECIMAL(9,6) | so that we can display trails on interactive maps alongside the park location |

**Data Source**: National Park Service (NPS) API - `/api/thingstodo` endpoint (filtered for trails)

**When Stored**: When user clicks "Save" on a trail in AddTrailsPage.jsx

---

### 4. TRIP_HOTELS Table

**Current Schema**:
```sql
CREATE TABLE TRIP_HOTELS (
    id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES USER_TRIPS(id) ON DELETE CASCADE,
    hotel_api_id VARCHAR(100) NOT NULL,
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL
);
```

**Recommended Additional Fields**:

| Field | Type | Explanation |
|-------|------|-------------|
| `hotel_name` | VARCHAR(200) | so that we can display the hotel name in itineraries without API lookups |
| `hotel_address` | TEXT | so that we can show users where they're staying and help with navigation |
| `latitude` | DECIMAL(9,6) | so that we can show hotel location on maps relative to the park and trails |
| `longitude` | DECIMAL(9,6) | so that we can show hotel location on maps relative to the park and trails |
| `hotel_rating` | DECIMAL(3,1) | so that we can display the quality rating users saw when they selected this hotel |
| `nightly_rate` | DECIMAL(10,2) | so that we can show the price snapshot at time of planning for budgeting purposes |
| `currency` | VARCHAR(3) DEFAULT 'USD' | so that we can properly format pricing display for international users |

**Data Source**: Amadeus Hotel API - `/api/hotels/search` endpoint

**When Stored**: When user clicks "Save hotel" button in AddHotelPage.jsx

---

### 5. TRIP_CAR_RENTALS Table

**Current Schema**:
```sql
CREATE TABLE TRIP_CAR_RENTALS (
    id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES USER_TRIPS(id) ON DELETE CASCADE,
    rental_api_id VARCHAR(100) NOT NULL,
    pickup_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
    dropoff_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
    pickup_location_ref VARCHAR(100),
    dropoff_location_ref VARCHAR(100),
    notes TEXT
);
```

**Status**: Current schema is adequate for MVP

**Note**: Car rental functionality is currently commented out (coming soon) in AddCarRentalPage.jsx. When implemented, we may want to add:
- `company_name` - so that we can display which rental company
- `vehicle_type` - so that we can show what vehicle was selected
- `estimated_cost` - so that we can track trip budget

---

### 6. TRIP_WEATHER_LOCATIONS Table

**Recommendation**: **Will not be stored**

**Rationale**: 
- Weather data is always fetched in real-time based on trip dates, so that we can show accurate current forecasts
- Park coordinates (latitude/longitude) from TRIP_PARK_VISITS table are sufficient for weather API calls
- Weather data is time-sensitive and storing it would quickly become outdated and misleading
- Current implementation in WeatherModal.jsx already fetches weather on-demand using park coordinates

---

## Complete Updated Schema

### Updated TRIP_PARK_VISITS
```sql
CREATE TABLE TRIP_PARK_VISITS (
    id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES USER_TRIPS(id) ON DELETE CASCADE,
    park_api_code VARCHAR(20) NOT NULL,
    park_full_name VARCHAR(200),
    park_description TEXT,
    park_image_url TEXT,
    park_image_alt_text TEXT,
    latitude DECIMAL(9,6),
    longitude DECIMAL(9,6),
    city VARCHAR(100),
    state_code VARCHAR(2),
    postal_code VARCHAR(20),
    visit_date DATE NOT NULL,
    notes TEXT
);
```

### Updated TRIP_TRAILS
```sql
CREATE TABLE TRIP_TRAILS (
    id SERIAL PRIMARY KEY,
    park_visit_id INT NOT NULL REFERENCES TRIP_PARK_VISITS(id) ON DELETE CASCADE,
    trail_api_id VARCHAR(100) NOT NULL,
    trail_title VARCHAR(200),
    trail_description TEXT,
    trail_url TEXT,
    latitude DECIMAL(9,6),
    longitude DECIMAL(9,6),
    hike_date DATE,
    notes TEXT
);
```

### Updated TRIP_HOTELS
```sql
CREATE TABLE TRIP_HOTELS (
    id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES USER_TRIPS(id) ON DELETE CASCADE,
    hotel_api_id VARCHAR(100) NOT NULL,
    hotel_name VARCHAR(200),
    hotel_address TEXT,
    latitude DECIMAL(9,6),
    longitude DECIMAL(9,6),
    hotel_rating DECIMAL(3,1),
    nightly_rate DECIMAL(10,2),
    currency VARCHAR(3) DEFAULT 'USD',
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL
);
```



## Data Flow Documentation

### When Data is Captured (Snapshot Storage)

1. **Park Data**: Captured when user clicks "Start Itinerary" on ParkInfoPage
   - Source: `parkData` object passed from ParkInfoPage.jsx
   - Fields: parkCode, fullName, description, images[0].url, images[0].altText, latitude, longitude, addresses
   - Storage: TRIP_PARK_VISITS table

2. **Trail Data**: Captured when user clicks "Save" on a trail in AddTrailsPage
   - Source: Individual trail objects from `thingsToDo` API response
   - Fields: id, title, shortDescription, url, latitude, longitude
   - Storage: TRIP_TRAILS table

3. **Hotel Data**: Captured when user clicks "Save hotel" in AddHotelPage
   - Source: Individual hotel objects from hotels API response
   - Fields: hotelid, hotelname, address, latitude, longitude, rating, rate
   - Storage: TRIP_HOTELS table

4. **Car Rental Data**: To be captured when user saves rental (not yet implemented)
   - Source: Rental API response
   - Storage: TRIP_CAR_RENTALS table

### When Data is Fetched Fresh (Real-time)

1. **Weather Forecasts**: Always fetched in real-time
   - Trigger: User clicks weather button in ItineraryPage
   - Source: `/api/weather/forecast` endpoint
   - Parameters: latitude/longitude from saved park data, selected dates
   - Component: WeatherModal.jsx
   - Rationale: Weather is time-sensitive and must reflect current conditions

2. **Current API Availability**: When searching (not when viewing saved trips)
   - Hotel availability and current prices when searching in AddHotelPage
   - Trail information when browsing in AddTrailsPage
   - Car rental availability when implemented

---

## Field Mapping Reference

### From NPS Parks API (`parkData` object)
```javascript
{
  parkCode: "acad",                    // → park_api_code
  fullName: "Acadia National Park",    // → park_full_name
  description: "...",                   // → park_description
  latitude: "44.409286",               // → latitude
  longitude: "-68.247501",             // → longitude
  images: [{
    url: "https://...",                // → park_image_url
    altText: "..."                     // → park_image_alt_text
  }],
  addresses: [{
    city: "Bar Harbor",                // → city
    stateCode: "ME",                   // → state_code
    postalCode: "04609"                // → postal_code
  }]
}
```

### From NPS Things To Do API (`trail` object)
```javascript
{
  id: "trail-123",                     // → trail_api_id
  title: "Ocean Path Trail",          // → trail_title
  shortDescription: "...",            // → trail_description
  url: "https://...",                 // → trail_url
  latitude: "44.123",                 // → latitude
  longitude: "-68.456"                // → longitude
}
```

### From Amadeus Hotels API (`hotel` object)
```javascript
{
  hotelid: "hotel-456",               // → hotel_api_id
  hotelname: "Seaside Inn",           // → hotel_name
  address: "123 Main St",             // → hotel_address
  latitude: "44.234",                 // → latitude
  longitude: "-68.567",               // → longitude
  rating: "4.5",                      // → hotel_rating
  rate: "199.99"                      // → nightly_rate
}
```

---

## Implementation Checklist

- [ ] Run SQL migration script on database
- [ ] Update backend API routes to accept and store additional fields
- [ ] Modify frontend save functions to include all snapshot data
- [ ] Update ItineraryPage to display saved trip data from database
- [ ] Remove weather storage logic (use real-time fetching only)
- [ ] Add data validation to ensure required fields are captured
- [ ] Test offline functionality with saved trip data
- [ ] Add error handling for missing API data during save

---

## Future Considerations

1. **Data Refresh**: Consider adding a "Refresh" button to update stored data with current API information
2. **Version Control**: May want to track when data was last updated (`updated_at` timestamp)
3. **Currency Conversion**: If supporting international users, store both original and converted prices
4. **Image Storage**: Consider downloading and hosting images locally to prevent broken links
5. **Audit Trail**: Track changes to trip data for user history and rollback capability

---

*Last Updated: November 23, 2025*


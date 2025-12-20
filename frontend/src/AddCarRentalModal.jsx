import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from './config.js';

const getTodayDate = () => new Date().toISOString().split('T')[0];
const getTomorrowDate = () => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split('T')[0];
};

function formatParkLocation(parkData) {
  if (!parkData) return null;
  const address = parkData.addresses?.find((a) => a.type === 'Physical') ?? parkData.addresses?.[0];
  const city = address?.city ?? null;
  const state = address?.stateCode ?? null;
  if (city && state) return { city, state, full: `${city}, ${state}` };
  if (city) return { city, state: null, full: city };
  return null;
}

function AddCarRentalModal({ parkData, selectedCars, setSelectedCars }) {
  // Location state
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [locationsError, setLocationsError] = useState(null);

  // Search state
  const [rentals, setRentals] = useState([]);
  const [rentalsLoading, setRentalsLoading] = useState(false);
  const [rentalsError, setRentalsError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Form state
  const [pickupDate, setPickupDate] = useState(getTodayDate());
  const [pickupTime, setPickupTime] = useState('10:00');
  const [dropoffDate, setDropoffDate] = useState(getTomorrowDate());
  const [dropoffTime, setDropoffTime] = useState('10:00');

  // Get park location info
  const parkLocation = formatParkLocation(parkData);

  // Search for locations when modal opens
  useEffect(() => {
    if (parkLocation?.city) {
      searchLocations(parkLocation.city);
    }
  }, [parkData]);

  const searchLocations = async (query) => {
    if (!query) return;

    setLocationsLoading(true);
    setLocationsError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/api/rentals/locations?query=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();
      
      const locationData = json.data || [];
      setLocations(locationData);
      
      // Auto-select first location if available
      if (locationData.length > 0) {
        setSelectedLocation(locationData[0]);
      }
    } catch (err) {
      console.error('Failed to fetch locations:', err);
      setLocationsError(err.message || 'Failed to fetch locations');
    } finally {
      setLocationsLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setRentals([]);
    setRentalsError(null);
    setHasSearched(true);

    if (!selectedLocation) {
      setRentalsError('Please select a pickup location first.');
      return;
    }

    if (!pickupDate || !dropoffDate) {
      setRentalsError('Please choose both pickup and return dates.');
      return;
    }

    try {
      setRentalsLoading(true);

      // Format datetime strings (YYYY-MM-DD HH:MM)
      const dateTimePickup = `${pickupDate} ${pickupTime}`;
      const dateTimeReturn = `${dropoffDate} ${dropoffTime}`;

      // Get location ID from selected location
      const locationId = getLocationId(selectedLocation);

      const params = new URLSearchParams({
        location_pickup: locationId,
        location_return: locationId,
        date_time_pickup: dateTimePickup,
        date_time_return: dateTimeReturn
      }).toString();

      const res = await fetch(`${API_BASE_URL}/api/rentals/search?${params}`);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || `HTTP error! status: ${res.status}`);
      }
      
      const json = await res.json();
      setRentals(Array.isArray(json.data) ? json.data : []);
    } catch (err) {
      console.error('Failed to fetch rentals:', err);
      setRentalsError(err.message || 'Failed to fetch rentals');
    } finally {
      setRentalsLoading(false);
    }
  };

  const handleSaveCar = (carToAdd) => {
    if (!selectedCars.some(c => c.id === carToAdd.id)) {
      setSelectedCars((prev) => [...prev, carToAdd]);
    }
  };

  const formatPrice = (rental) => {
    const amount = Number(rental.priceTotal || 0);
    const currency = rental.currency || 'USD';
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
    } catch {
      return `${amount.toFixed(2)} ${currency}`;
    }
  };

  const getLocationDisplayName = (loc) => {
    if (!loc) return '';
    // Handle various response formats from API and fallback
    if (loc.displayName) return loc.displayName;
    if (loc.name) return loc.name;
    if (loc.city && loc.type) return `${loc.city} - ${loc.type}`;
    if (loc.city) return loc.city;
    if (loc.label) return loc.label;
    return `Location ${loc.id}`;
  };

  const getLocationId = (loc) => {
    if (!loc) return null;
    return loc.id || loc.cityId || loc.locationId || loc.code;
  };

  if (!parkData) {
    return (
      <div className="empty-state">
        <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🚗</div>
        <p>No park data found. Please select a park first.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Location Selection */}
      <div className="modal-search-controls" style={{ marginBottom: '16px' }}>
        <div className="form-group" style={{ flex: 1 }}>
          <label>Search Location</label>
          <input
            type="text"
            placeholder="City or airport code..."
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                searchLocations(e.target.value);
              }
            }}
            defaultValue={parkLocation?.city || ''}
          />
        </div>
        
        <button 
          className="btn btn-tertiary"
          onClick={(e) => {
            const input = e.target.parentElement.querySelector('input');
            if (input?.value) searchLocations(input.value);
          }}
          disabled={locationsLoading}
          style={{ alignSelf: 'flex-end', height: '44px' }}
        >
          {locationsLoading ? '...' : '🔍'}
        </button>

        <div className="form-group" style={{ flex: 2 }}>
          <label>Pickup Location</label>
          {locationsLoading ? (
            <select disabled style={{ width: '100%' }}>
              <option>Searching...</option>
            </select>
          ) : locations.length > 0 ? (
            <select
              value={selectedLocation ? JSON.stringify(selectedLocation) : ''}
              onChange={(e) => setSelectedLocation(e.target.value ? JSON.parse(e.target.value) : null)}
              style={{ width: '100%' }}
            >
              <option value="">Select a location...</option>
              {locations.map((loc, idx) => (
                <option key={getLocationId(loc) || idx} value={JSON.stringify(loc)}>
                  {getLocationDisplayName(loc)}
                </option>
              ))}
            </select>
          ) : (
            <select disabled style={{ width: '100%' }}>
              <option>No locations found</option>
            </select>
          )}
        </div>
      </div>

      {/* Date/Time Selection */}
      <form onSubmit={handleSearch} className="modal-search-controls">
        <div className="form-group">
          <label>Pickup Date</label>
          <input
            type="date"
            value={pickupDate}
            onChange={(e) => setPickupDate(e.target.value)}
            min={getTodayDate()}
          />
        </div>
        <div className="form-group">
          <label>Pickup Time</label>
          <input
            type="time"
            value={pickupTime}
            onChange={(e) => setPickupTime(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Return Date</label>
          <input
            type="date"
            value={dropoffDate}
            onChange={(e) => setDropoffDate(e.target.value)}
            min={pickupDate}
          />
        </div>
        <div className="form-group">
          <label>Return Time</label>
          <input
            type="time"
            value={dropoffTime}
            onChange={(e) => setDropoffTime(e.target.value)}
          />
        </div>
        <button 
          className="btn btn-secondary" 
          type="submit"
          disabled={rentalsLoading || !selectedLocation}
          style={{ marginRight: 0, height: '44px', alignSelf: 'flex-end' }}
        >
          {rentalsLoading ? "Searching..." : "🔍 Search Cars"}
        </button>
      </form>

      {/* Results */}
      <h3 style={{ marginTop: '24px' }}>
        {rentals.length > 0 ? `${rentals.length} Vehicles Available` : 'Available Vehicles'}
      </h3>

      {rentalsLoading && (
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Finding rental cars...</p>
        </div>
      )}
      
      {rentalsError && (
        <div className="status-message status-error">
          <p>{rentalsError}</p>
        </div>
      )}

      {!rentalsLoading && !rentalsError && rentals.length > 0 && (
        <div className="results-grid" style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '16px'
        }}>
          {rentals.map((r, i) => {
            const isSaved = selectedCars.some(c => c.id === r.id);
            
            return (
              <article key={r.id ?? i} className="result-item">
                <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                  {r.imageUrl && (
                    <img 
                      src={r.imageUrl} 
                      alt={r.model} 
                      style={{ width: '100px', height: '70px', objectFit: 'cover', borderRadius: '6px' }} 
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: 0, marginBottom: '4px' }}>{r.vehicleClass} – {r.model}</h4>
                    <p style={{ margin: '4px 0', fontSize: '0.85rem', color: 'var(--mist-dark)' }}>
                      Provider: <strong>{r.provider}</strong>
                    </p>
                    {r.freeCancellation && (
                      <span className="badge badge-success">Free Cancellation</span>
                    )}
                  </div>
                </div>
                
                {r.features && (
                  <div style={{ 
                    display: 'flex', 
                    gap: '12px', 
                    fontSize: '0.8rem', 
                    color: 'var(--mist-dark)',
                    marginBottom: '12px',
                    flexWrap: 'wrap'
                  }}>
                    {r.features.seats && <span>👤 {r.features.seats} seats</span>}
                    {r.features.doors && <span>🚪 {r.features.doors} doors</span>}
                    {r.features.transmission && <span>⚙️ {r.features.transmission}</span>}
                    {r.features.bags && <span>🧳 {r.features.bags} bags</span>}
                  </div>
                )}
                
                <div style={{ 
                  background: 'var(--cream)', 
                  padding: '10px', 
                  borderRadius: '6px',
                  marginBottom: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--mist-dark)' }}>
                    📍 {r.pickupLocation}
                  </div>
                  <div style={{ fontWeight: '700', color: 'var(--forest-deep)', fontSize: '1.1rem' }}>
                    {formatPrice(r)}
                  </div>
                </div>

                <button
                  className={isSaved ? "btn btn-tertiary" : "btn btn-secondary"}
                  style={{ width: '100%', marginRight: 0 }}
                  type="button"
                  onClick={() => handleSaveCar(r)}
                  disabled={isSaved} 
                >
                  {isSaved ? "✓ Added" : "Add to Itinerary"}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {!rentalsLoading && !rentalsError && rentals.length === 0 && (
        <div className="empty-state">
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🚗</div>
          <p>
            {hasSearched
              ? "No rental cars found for these dates and location. Try different dates or location."
              : selectedLocation 
                ? "Select your dates and click 'Search Cars' to find available rentals."
                : "Select a pickup location above, then choose your dates to search for cars."
            }
          </p>
        </div>
      )}
    </div>
  );
}

export default AddCarRentalModal;

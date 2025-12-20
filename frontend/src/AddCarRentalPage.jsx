import { useState } from 'react';
import "./index.css";
import "./App.css";
import { API_BASE_URL } from './config.js';

const getTodayDate = () => {
  const today = new Date();
  // Add 7 days to ensure we're always searching future dates
  today.setDate(today.getDate() + 7);
  return today.toISOString().split('T')[0];
};

const getTomorrowDate = () => {
  const today = new Date();
  // Add 14 days (7 days pickup + 7 days rental)
  today.setDate(today.getDate() + 14);
  return today.toISOString().split('T')[0];
};

function formatParkLocation(parkData) {
  if (!parkData) return 'park coordinates';

  const address =
    parkData.addresses?.find((a) => a.type === 'Physical') ?? parkData.addresses?.[0];
  const city = address?.city ?? null;
  const state = address?.stateCode ?? null;
  
  if (city && state) return `${city}, ${state}`;
  if (city) return city;
  return 'park coordinates';
}

function AddCarRentalPage({ parkData, onBackToItinerary, selectedCars, setSelectedCars }) {

  const [rentals, setRentals] = useState([]);
  const [rentalsLoading, setRentalsLoading] = useState(false);
  const [rentalsError, setRentalsError] = useState(null);
  const [pickupDate, setPickupDate] = useState(getTodayDate());
  const [pickupTime, setPickupTime] = useState('10:00');
  const [dropoffDate, setDropoffDate] = useState(getTomorrowDate());
  const [dropoffTime, setDropoffTime] = useState('10:00');
  const [hasSearched, setHasSearched] = useState(false);
  const [searchCity, setSearchCity] = useState(null);

  if (!parkData) {
    return (
      <div className="page-container" style={{ 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '40px'
      }}>
        <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🚗</div>
        <p style={{ fontSize: '1.2rem', marginBottom: '20px' }}>No park data found. Please select a park first.</p>
      </div>
    );
  }

  const handleSearch = async (e) => {
    e.preventDefault();
    setRentals([]);
    setRentalsError(null);
    setHasSearched(true);
    setSearchCity(null);

    const lat = Number(parkData.latitude);
    const lon = Number(parkData.longitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      setRentalsError('This park is missing valid coordinates.');
      return;
    }

    if (!pickupDate || !dropoffDate) {
      setRentalsError('Please choose both pickup and drop-off dates.');
      return;
    }

    try {
      setRentalsLoading(true);

      // Extract state code from park data
      // Parks can be in multiple states, so we'll use the first one
      const stateCode = parkData.states?.split(',')[0]?.trim() || '';

      console.log('=== CAR RENTAL SEARCH DEBUG ===');
      console.log('Park:', parkData.fullName);
      console.log('Park Code:', parkData.parkCode);
      console.log('States:', parkData.states);
      console.log('Extracted State Code:', stateCode);
      console.log('Pickup Date:', pickupDate);
      console.log('Dropoff Date:', dropoffDate);

      const params = new URLSearchParams({
        lat: String(lat),
        lon: String(lon),
        pickupDate,
        pickupTime,
        dropoffDate,
        dropoffTime,
        parkCode: parkData.parkCode || '',
        stateCode: stateCode // Pass state code to search in major city
      }).toString();

      const url = `${API_BASE_URL}/api/rentals?${params}`;
      console.log('Full URL:', url);
      console.log('==============================');
      
      const res = await fetch(url);

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const json = await res.json();
      
      // Check if we got a search city from the backend
      if (json.meta?.searchCity) {
        setSearchCity(json.meta.searchCity);
        console.log(`Searching in: ${json.meta.searchCity}`);
      }
      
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
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
      }).format(amount);
    } catch {
      return `${amount.toFixed(2)} ${currency}`;
    }
  };

  return (
    <div className="page-container">
      <header className="page-header" style={{ textAlign: 'center', position: 'relative' }}>
        <div style={{ paddingTop: '16px' }}>
          <span className="badge badge-success" style={{ marginBottom: '8px' }}>🚗 Car Rentals</span>
          <h1 style={{ marginBottom: '8px' }}>Find Car Rentals</h1>
          <p style={{ color: 'var(--mist-dark)' }}>
            Near {parkData.fullName}
          </p>
          <p style={{ fontSize: '0.9rem', color: 'var(--mist-medium)' }}>
            Searching near: {formatParkLocation(parkData)}
          </p>
        </div>
      </header>

      <main style={{ maxWidth: '900px', margin: '0 auto', padding: '24px' }}>
        {/* Search Form */}
        <form onSubmit={handleSearch} className="section-card" style={{ marginBottom: '24px' }}>
          <h2 style={{ borderBottom: 'none', marginBottom: '20px', textAlign: 'center' }}>
            Search Options
          </h2>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '20px',
            marginBottom: '24px'
          }}>
            <div className="form-group">
              <label>Pickup Date</label>
              <input
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            <div className="form-group">
              <label>Pickup Time</label>
              <input
                type="time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            <div className="form-group">
              <label>Drop-off Date</label>
              <input
                type="date"
                value={dropoffDate}
                onChange={(e) => setDropoffDate(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            <div className="form-group">
              <label>Drop-off Time</label>
              <input
                type="time"
                value={dropoffTime}
                onChange={(e) => setDropoffTime(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <button 
              className="btn btn-secondary" 
              type="submit"
              disabled={rentalsLoading}
              style={{ minWidth: '200px', marginRight: 0 }}
            >
              {rentalsLoading ? "Searching..." : "🔍 Search Car Rentals"}
            </button>
          </div>
        </form>

        {/* Search City Info Banner */}
        {searchCity && rentals.length > 0 && (
          <div style={{
            padding: '12px 16px',
            background: 'var(--sky-light)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            border: '2px solid var(--sky-medium)'
          }}>
            <span style={{ fontSize: '1.5rem' }}>📍</span>
            <div style={{ flex: 1 }}>
              <strong style={{ color: 'var(--forest-deep)' }}>Showing rentals from: {searchCity}</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.9rem', color: 'var(--mist-dark)' }}>
                Pick up your rental car in the city, then drive to {parkData.fullName}. 
                This gives you the most rental options and best prices!
              </p>
            </div>
          </div>
        )}

        {/* Results */}
        <section className="section-card">
          <h2>
            {rentals.length > 0 
              ? `${rentals.length} Vehicles Available`
              : 'Available Vehicles'
            }
          </h2>

          {rentalsLoading && (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p>Finding rental cars near the park...</p>
            </div>
          )}
          
          {rentalsError && (
            <div className="status-message status-error">
              <p>{rentalsError}</p>
            </div>
          )}

          {!rentalsLoading && !rentalsError && rentals.length > 0 && (
            <div className="results-grid">
              {rentals.map((r, i) => {
                const isSaved = selectedCars.some(c => c.id === r.id);
                
                return (
                  <article
                    key={r.id ?? i}
                    className="result-item"
                  >
                    <div style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
                      {r.imageUrl && (
                        <img 
                          src={r.imageUrl} 
                          alt={r.model} 
                          style={{ 
                            width: '140px', 
                            height: '90px', 
                            objectFit: 'cover', 
                            borderRadius: 'var(--radius-sm)' 
                          }} 
                        />
                      )}
                      <div style={{ flex: 1 }}>
                        <h3 style={{ margin: 0, marginBottom: '4px' }}>{r.vehicleClass} — {r.model}</h3>
                        <p style={{ margin: '4px 0', fontSize: '0.9rem', color: 'var(--mist-dark)' }}>
                          Provider: <strong style={{ color: 'var(--forest-deep)' }}>{r.provider}</strong>
                        </p>
                        {r.freeCancellation && (
                          <span className="badge badge-success" style={{ marginTop: '8px' }}>
                            Free Cancellation
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div style={{ 
                      background: 'var(--cream)', 
                      padding: '12px', 
                      borderRadius: 'var(--radius-sm)',
                      marginBottom: '12px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.85rem', color: 'var(--mist-dark)' }}>
                          <div>📍 Pickup: {r.pickupLocation}</div>
                          <div>📍 Drop-off: {r.dropoffLocation}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '1.3rem', fontWeight: '700', color: 'var(--forest-deep)' }}>
                            {formatPrice(r)}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--mist-dark)' }}>total</div>
                        </div>
                      </div>
                    </div>

                    <button
                      className={isSaved ? "btn btn-tertiary" : "btn btn-secondary"}
                      style={{ width: '100%', marginRight: 0 }}
                      type="button"
                      onClick={() => handleSaveCar(r)}
                      disabled={isSaved} 
                    >
                      {isSaved ? "✓ Added to Itinerary" : "Add to Itinerary"}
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
                  ? "No rental cars found for this location and dates."
                  : "Enter your dates above and click search to find rental cars."
                }
              </p>
              {hasSearched && (
                <div style={{ 
                  marginTop: '20px', 
                  padding: '16px', 
                  background: 'var(--cream)',
                  borderRadius: 'var(--radius-md)',
                  maxWidth: '500px',
                  margin: '20px auto'
                }}>
                  <h4 style={{ marginTop: 0 }}>💡 Tips</h4>
                  <p style={{ fontSize: '0.95rem', color: 'var(--mist-dark)' }}>
                    • Try different dates<br/>
                    • National parks in remote areas may have limited car rental availability<br/>
                    • Consider checking nearby cities or airports
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AddCarRentalPage;
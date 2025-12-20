import React, { useState, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./index.css";
import "./App.css";
import { API_BASE_URL } from './config.js';

// Function used to fit all pinpoints in Map 
function FitMapToBounds({ parkData, hotels }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !parkData) return;
    const bounds = [];

    if (parkData.latitude && parkData.longitude) {
      bounds.push([parseFloat(parkData.latitude), parseFloat(parkData.longitude)]);
    }

    hotels.forEach(h => {
      const lat = h.location?.latitude;
      const lon = h.location?.longitude;
      if (lat && lon) bounds.push([parseFloat(lat), parseFloat(lon)]);
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [map, parkData, hotels]);

  return null;
}

const getTomorrowDate = () => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split('T')[0];
};

function AddHotelPage({ 
  parkData, 
  onBackToItinerary, 
  selectedHotels, 
  setSelectedHotels
}) {

  const [checkIn, setCheckIn] = useState(new Date().toISOString().split('T')[0]);
  const [checkOut, setCheckOut] = useState(getTomorrowDate());
  const [numRooms, setNumRooms] = useState(1);
  const [hotels, setHotels] = useState([]);
  const [hotelsLoading, setHotelsLoading] = useState(false);
  const [hotelsError, setHotelsError] = useState(null);

  const handleSaveHotel = (hotelToAdd) => {
    if (!selectedHotels.find(h => h.hotelId === hotelToAdd.hotelId)) {
      setSelectedHotels(prev => [...prev, hotelToAdd]);
    }
  };

  const parkCity = useMemo(() => {
    if (!parkData?.addresses || parkData.addresses.length === 0) return null;
    const physical = parkData.addresses.find(a => a.type === 'Physical');
    const address = physical || parkData.addresses[0];
    return address?.city || null;
  }, [parkData]);

  const handleSearchHotels = () => {
    if (!parkCity) {
      setHotelsError('Park location (city) not found.');
      return;
    }

    setHotelsLoading(true);
    setHotelsError(null);
    setHotels([]);

    const params = new URLSearchParams({
      city: parkCity,
      check_in: checkIn,
      check_out: checkOut,
      rooms_number: numRooms 
    }).toString();

    const url = `${API_BASE_URL}/api/hotels/search-by-park?${params}`;

    fetch(url)
      .then(res => {
        if (!res.ok) {
          return res.json().then(err => { 
            throw new Error(err.error || `HTTP error ${res.status}`); 
          });
        }
        return res.json();
      })
      .then(result => setHotels(result.data || []))
      .catch(err => {
        console.error('Hotel fetch error:', err);
        setHotelsError(err.message);
      })
      .finally(() => setHotelsLoading(false));
  };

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
        <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🏨</div>
        <p style={{ fontSize: '1.2rem', marginBottom: '20px' }}>No park data found. Please select a park first.</p>
      </div>
    );
  }

  const hotelIcon = new L.Icon({
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  });

  const parkIcon = new L.Icon({
    iconUrl: "https://maps.google.com/mapfiles/ms/icons/red-dot.png",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });

  return (
    <div className="page-container">
      <header className="page-header" style={{ textAlign: 'center', position: 'relative' }}>
        <div style={{ paddingTop: '16px' }}>
          <span className="badge badge-success" style={{ marginBottom: '8px' }}>🏨 Hotels</span>
          <h1 style={{ marginBottom: '8px' }}>Find Hotels</h1>
          <p style={{ color: 'var(--mist-dark)' }}>
            Near {parkData.fullName}
          </p>
        </div>
      </header>

      <main style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px' }}>
        {/* Search Controls */}
        <div className="row-container" style={{ marginBottom: '24px' }}>
          <div className="row-item">
            <label htmlFor="checkIn">Check-in Date</label>
            <input 
              id="checkIn" 
              type="date" 
              value={checkIn} 
              onChange={(e) => setCheckIn(e.target.value)} 
            />
          </div>
          <div className="row-item">
            <label htmlFor="checkOut">Check-out Date</label>
            <input 
              id="checkOut" 
              type="date" 
              value={checkOut} 
              onChange={(e) => setCheckOut(e.target.value)} 
            />
          </div>
          <div className="row-item">
            <label htmlFor="numberRange">Rooms</label>
            <select
              id="numberRange"
              name="numberRange"
              style={{ minWidth: '80px' }}
              value={numRooms}
              onChange={(e) => setNumRooms(e.target.value)}
            >
              {[...Array(8)].map((_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </div>
          <button 
            className="btn btn-secondary" 
            onClick={handleSearchHotels} 
            disabled={hotelsLoading}
            style={{ marginRight: 0, height: '44px' }}
          >
            {hotelsLoading ? "Searching..." : "🔍 Find Hotels"}
          </button>
        </div>

        {/* Hotel Results and Map */}
        <div id="results-container" style={{ gap: '24px' }}>
          {/* LEFT COLUMN: Hotel list */}
          <section
            id="hotels"
            className="data-section"
            style={{
              flex: 1,
              overflowY: "auto",
              maxHeight: "80vh",
              paddingRight: "16px",
            }}
          >
            <h2>
              {hotels.length > 0 
                ? `${hotels.filter(h => h.name?.trim() !== "").length} Hotels Found`
                : 'Available Hotels'
              }
            </h2>
            
            {hotelsError && (
              <div className="status-message status-error">
                <p>Error: {hotelsError}</p>
              </div>
            )}
            
            {hotelsLoading && (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p>Finding hotels near the park...</p>
              </div>
            )}
            
            {!hotelsLoading && !hotelsError && hotels.length === 0 && (
              <div className="empty-state">
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏨</div>
                <p>No hotels found yet. Enter your dates and search.</p>
              </div>
            )}
            
            <div className="results-grid">
              {hotels
                .filter(h => h.name?.trim() !== "")
                .map(hotel => {
                  const isSaved = selectedHotels.some(h => h.hotelId === hotel.hotelId);
                  return (
                    <article key={hotel.hotelId} className="result-item">
                      <div style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
                        {hotel.thumbnailUrl && (
                          <img
                            src={hotel.thumbnailUrl}
                            alt={hotel.name}
                            style={{ 
                              width: '120px', 
                              height: '90px',
                              objectFit: 'cover',
                              borderRadius: 'var(--radius-sm)'
                            }}
                          />
                        )}
                        <div style={{ flex: 1 }}>
                          <h4 style={{ marginBottom: '4px' }}>{hotel.name}</h4>
                          {hotel.badges?.[0]?.description && (
                            <span className="badge badge-warning" style={{ marginBottom: '8px', display: 'inline-block' }}>
                              {hotel.badges[0].description}
                            </span>
                          )}
                          <p style={{ fontSize: '0.85rem', margin: '4px 0', color: 'var(--mist-dark)' }}>
                            {hotel.location.address.addressLine1}, {hotel.location.address.cityName}
                          </p>
                        </div>
                      </div>
                      
                      <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        padding: '12px 0',
                        borderTop: '1px solid var(--stone)',
                        marginBottom: '12px'
                      }}>
                        <div>
                          <span style={{ color: 'var(--sunset-gold)', marginRight: '8px' }}>
                            {'★'.repeat(Math.floor(hotel.starRating))}
                          </span>
                          <span style={{ fontSize: '0.9rem', color: 'var(--mist-dark)' }}>
                            Rating: {hotel.overallGuestRating} ({hotel.totalReviewCount} reviews)
                          </span>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--forest-deep)' }}>
                            {hotel.ratesSummary.minPrice} {hotel.ratesSummary.minCurrencyCode}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--mist-dark)' }}>per night</div>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => handleSaveHotel(hotel)}
                        disabled={isSaved}
                        className={isSaved ? "btn btn-tertiary" : "btn btn-secondary"}
                        style={{ width: '100%', marginRight: 0 }}
                      >
                        {isSaved ? "✓ Added to Itinerary" : "Add to Itinerary"}
                      </button>
                    </article>
                  );
                })}
            </div>
          </section>

          {/* RIGHT COLUMN: Map */}
          <section
            id="map-container"
            className="data-section"
            style={{ flex: 1 }}
          >
            <h2>Hotel Map</h2>
            <div style={{ 
              borderRadius: 'var(--radius-md)', 
              overflow: 'hidden',
              border: '2px solid var(--sage-light)',
              boxShadow: 'var(--shadow-md)'
            }}>
              {parkData ? (
                <MapContainer
                  center={[
                    parseFloat(parkData.latitude),
                    parseFloat(parkData.longitude),
                  ]}
                  zoom={9}
                  style={{ height: "75vh", width: "100%" }}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <FitMapToBounds parkData={parkData} hotels={hotels} />

                  {/* Red marker for the park */}
                  <Marker
                    position={[
                      parseFloat(parkData.latitude),
                      parseFloat(parkData.longitude),
                    ]}
                    icon={parkIcon}
                  >
                    <Popup>
                      <strong>{parkData.fullName}</strong>
                      <br />
                      (Main park location)
                    </Popup>
                  </Marker>

                  {/* Blue markers for hotels */}
                  {hotels
                    .filter(
                      (h) =>
                        h.location?.latitude &&
                        h.location?.longitude &&
                        !isNaN(parseFloat(h.location.latitude)) &&
                        !isNaN(parseFloat(h.location.longitude))
                    )
                    .map((hotel) => (
                      <Marker
                        key={hotel.hotelId}
                        position={[
                          parseFloat(hotel.location.latitude),
                          parseFloat(hotel.location.longitude),
                        ]}
                        icon={hotelIcon}
                      >
                        <Popup>
                          <strong>{hotel.name}</strong>
                          <br />
                          {hotel.location.address.cityName}, {hotel.location.address.provinceCode}
                        </Popup>
                      </Marker>
                    ))}
                </MapContainer>
              ) : (
                <div className="loading-state" style={{ height: '75vh' }}>
                  <div className="loading-spinner"></div>
                  <p>Loading map...</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default AddHotelPage;

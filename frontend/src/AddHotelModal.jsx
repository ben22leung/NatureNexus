import React, { useState, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { API_BASE_URL } from './config.js';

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

function AddHotelModal({ parkData, selectedHotels, setSelectedHotels }) {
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

    fetch(`${API_BASE_URL}/api/hotels/search-by-park?${params}`)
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

  if (!parkData) {
    return (
      <div className="empty-state">
        <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🏨</div>
        <p>No park data found. Please select a park first.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Search Controls */}
      <div className="modal-search-controls">
        <div className="form-group">
          <label htmlFor="checkIn">Check-in</label>
          <input 
            id="checkIn" 
            type="date" 
            value={checkIn} 
            onChange={(e) => setCheckIn(e.target.value)} 
          />
        </div>
        <div className="form-group">
          <label htmlFor="checkOut">Check-out</label>
          <input 
            id="checkOut" 
            type="date" 
            value={checkOut} 
            onChange={(e) => setCheckOut(e.target.value)} 
          />
        </div>
        <div className="form-group" style={{ minWidth: '80px', flex: '0 0 auto' }}>
          <label htmlFor="numRooms">Rooms</label>
          <select
            id="numRooms"
            value={numRooms}
            onChange={(e) => setNumRooms(e.target.value)}
          >
            {[...Array(8)].map((_, i) => (
              <option key={i + 1} value={i + 1}>{i + 1}</option>
            ))}
          </select>
        </div>
        <button 
          className="btn btn-secondary" 
          onClick={handleSearchHotels} 
          disabled={hotelsLoading}
          style={{ marginRight: 0, height: '44px', alignSelf: 'flex-end' }}
        >
          {hotelsLoading ? "Searching..." : "🔍 Find Hotels"}
        </button>
      </div>

      <div className="modal-two-column">
        {/* LEFT: Hotel list */}
        <div className="modal-column-list">
          <h3 style={{ marginTop: 0 }}>
            {hotels.length > 0 
              ? `${hotels.filter(h => h.name?.trim() !== "").length} Hotels Found`
              : 'Available Hotels'
            }
          </h3>
          
          {hotelsError && (
            <div className="status-message status-error">
              <p>Error: {hotelsError}</p>
            </div>
          )}
          
          {hotelsLoading && (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p>Finding hotels...</p>
            </div>
          )}
          
          {!hotelsLoading && !hotelsError && hotels.length === 0 && (
            <div className="empty-state">
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏨</div>
              <p>Enter your dates and search for hotels.</p>
            </div>
          )}
          
          <div className="results-grid">
            {hotels.filter(h => h.name?.trim() !== "").map(hotel => {
              const isSaved = selectedHotels.some(h => h.hotelId === hotel.hotelId);
              return (
                <article key={hotel.hotelId} className="result-item">
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                    {hotel.thumbnailUrl && (
                      <img
                        src={hotel.thumbnailUrl}
                        alt={hotel.name}
                        style={{ width: '80px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
                      />
                    )}
                    <div style={{ flex: 1 }}>
                      <h4 style={{ marginBottom: '4px', fontSize: '1rem' }}>{hotel.name}</h4>
                      <p style={{ fontSize: '0.8rem', margin: 0, color: 'var(--mist-dark)' }}>
                        {hotel.location.address.cityName}
                      </p>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ color: 'var(--sunset-gold)' }}>
                      {'★'.repeat(Math.floor(hotel.starRating))}
                    </span>
                    <div style={{ fontWeight: '700', color: 'var(--forest-deep)' }}>
                      {hotel.ratesSummary.minPrice} {hotel.ratesSummary.minCurrencyCode}/night
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleSaveHotel(hotel)}
                    disabled={isSaved}
                    className={isSaved ? "btn btn-tertiary" : "btn btn-secondary"}
                    style={{ width: '100%', marginRight: 0 }}
                  >
                    {isSaved ? "✓ Added" : "Add to Itinerary"}
                  </button>
                </article>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Map */}
        <div className="modal-column-map">
          <h3 style={{ marginTop: 0 }}>Hotel Map</h3>
          <div style={{ 
            borderRadius: 'var(--radius-md)', 
            overflow: 'hidden',
            border: '2px solid var(--sage-light)',
            height: 'calc(100% - 40px)'
          }}>
            <MapContainer
              center={[parseFloat(parkData.latitude), parseFloat(parkData.longitude)]}
              zoom={9}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitMapToBounds parkData={parkData} hotels={hotels} />

              <Marker
                position={[parseFloat(parkData.latitude), parseFloat(parkData.longitude)]}
                icon={parkIcon}
              >
                <Popup><strong>{parkData.fullName}</strong><br />(Main park)</Popup>
              </Marker>

              {hotels.filter(h => h.location?.latitude && h.location?.longitude).map((hotel) => (
                <Marker
                  key={hotel.hotelId}
                  position={[parseFloat(hotel.location.latitude), parseFloat(hotel.location.longitude)]}
                  icon={hotelIcon}
                >
                  <Popup>
                    <strong>{hotel.name}</strong><br />{hotel.location.address.cityName}
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AddHotelModal;


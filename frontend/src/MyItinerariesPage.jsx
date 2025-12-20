import React, { useState, useEffect } from 'react';
import "./index.css";
import "./App.css";
import { API_BASE_URL } from './config.js';

const formatPrice = (amount, currency) => {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency || 'USD'}`;
  }
};

function ItineraryCard({ itinerary, parkDetails, onDelete, onLoadItinerary }) {
  
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const [shareText, setShareText] = useState('Share');
  const savedTrails = itinerary.saved_trails || [];
  const savedHotels = itinerary.saved_hotels || [];
  const savedCars = itinerary.saved_cars || [];

  const handleShare = () => {
    const shareUrl = `${window.location.origin}?share=${itinerary.id}`;

    navigator.clipboard.writeText(shareUrl)
      .then(() => {
        setShareText('Link Copied!');
        setTimeout(() => setShareText('Share'), 2000);
      })
      .catch(err => {
        console.error('Failed to copy link: ', err);
        alert('Failed to copy. Your browser might not support this feature.');
      });
  };

  // Calculate trip duration
  const getTripDuration = () => {
    if (!itinerary.start_date || !itinerary.end_date) return null;
    const start = new Date(itinerary.start_date);
    const end = new Date(itinerary.end_date);
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    return days > 0 ? `${days} day${days > 1 ? 's' : ''}` : null;
  };

  const tripDuration = getTripDuration();

  return (
    <article className="result-item" style={{ padding: '24px' }}>
      {/* Header */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
          <h3 style={{ margin: 0, fontSize: '1.3rem' }}>
            {parkDetails ? parkDetails.fullName : itinerary.park_code}
          </h3>
          {tripDuration && (
            <span className="badge badge-success">{tripDuration}</span>
          )}
        </div>
        {parkDetails && (
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--mist-dark)' }}>
            {parkDetails.states}
          </p>
        )}
      </div>
      
      {/* Dates */}
      <div style={{ 
        background: 'var(--cream)', 
        padding: '12px 16px', 
        borderRadius: 'var(--radius-sm)',
        marginBottom: '16px',
        display: 'flex',
        justifyContent: 'space-between'
      }}>
        <div>
          <span style={{ fontSize: '0.8rem', color: 'var(--mist-dark)' }}>Start</span>
          <div style={{ fontWeight: '600', color: 'var(--forest-deep)' }}>
            {formatDate(itinerary.start_date)}
          </div>
        </div>
        <div style={{ color: 'var(--sage-medium)', alignSelf: 'center' }}>→</div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--mist-dark)' }}>End</span>
          <div style={{ fontWeight: '600', color: 'var(--forest-deep)' }}>
            {formatDate(itinerary.end_date)}
          </div>
        </div>
      </div>

      <div className="divider" style={{ margin: '16px 0' }}></div>

      {/* Saved Items Summary */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ marginBottom: '12px' }}>
          <h4 style={{ margin: '0 0 8px 0', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            🥾 Trails
            <span className="badge" style={{ 
              background: savedTrails.length > 0 ? 'var(--sage-light)' : 'var(--stone)',
              color: savedTrails.length > 0 ? 'var(--forest-deep)' : 'var(--mist-dark)'
            }}>
              {savedTrails.length}
            </span>
          </h4>
          {savedTrails.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.9rem', color: 'var(--bark)' }}>
              {savedTrails.slice(0, 3).map(trail => (
                <li key={trail.id}>{trail.title}</li>
              ))}
              {savedTrails.length > 3 && (
                <li style={{ color: 'var(--mist-dark)' }}>+{savedTrails.length - 3} more</li>
              )}
            </ul>
          ) : (
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--mist-medium)', fontStyle: 'italic' }}>
              No trails saved
            </p>
          )}
        </div>

        <div style={{ marginBottom: '12px' }}>
          <h4 style={{ margin: '0 0 8px 0', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            🏨 Hotels
            <span className="badge" style={{ 
              background: savedHotels.length > 0 ? 'var(--sage-light)' : 'var(--stone)',
              color: savedHotels.length > 0 ? 'var(--forest-deep)' : 'var(--mist-dark)'
            }}>
              {savedHotels.length}
            </span>
          </h4>
          {savedHotels.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.9rem', color: 'var(--bark)' }}>
              {savedHotels.map(hotel => (
                <li key={hotel.hotelId}>
                  {hotel.name}
                  <span style={{ color: 'var(--mist-dark)', marginLeft: '8px' }}>
                    ({hotel.ratesSummary.minPrice} {hotel.ratesSummary.minCurrencyCode}/night)
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--mist-medium)', fontStyle: 'italic' }}>
              No hotels saved
            </p>
          )}
        </div>

        <div>
          <h4 style={{ margin: '0 0 8px 0', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            🚗 Car Rentals
            <span className="badge" style={{ 
              background: savedCars.length > 0 ? 'var(--sage-light)' : 'var(--stone)',
              color: savedCars.length > 0 ? 'var(--forest-deep)' : 'var(--mist-dark)'
            }}>
              {savedCars.length}
            </span>
          </h4>
          {savedCars.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.9rem', color: 'var(--bark)' }}>
              {savedCars.map(car => (
                <li key={car.id}>
                  {car.vehicleClass} - {car.model}
                  <span style={{ color: 'var(--mist-dark)', marginLeft: '8px' }}>
                    ({formatPrice(car.priceTotal, car.currency)} total)
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--mist-medium)', fontStyle: 'italic' }}>
              No car rentals saved
            </p>
          )}
        </div>
      </div>
      
      {/* Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '20px' }}>
        <button
          onClick={() => onLoadItinerary(itinerary)}
          className="btn btn-secondary"
          style={{ width: '100%', marginRight: 0 }}
        >
          ✏️ View / Edit Itinerary
        </button>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleShare}
            className="btn btn-tertiary"
            style={{ flex: 1 }}
          >
            🔗 {shareText}
          </button>

          <button 
            onClick={() => onDelete(itinerary.id)} 
            className="btn btn-danger"
            style={{ flex: 1, marginTop: 0 }}
          >
            🗑️ Delete
          </button>
        </div>
      </div>
    </article>
  );
}

function MyItinerariesPage({ loggedInUser, onBackToHome, onLoadItinerary }) {
  const [itineraries, setItineraries] = useState([]);
  const [parkDetailsMap, setParkDetailsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!loggedInUser) {
      setError("Please log in to view your itineraries.");
      setLoading(false);
      return;
    }
    const fetchItineraries = async () => {
      setLoading(true); setError(null);
      try {
        const res = await fetch(`${API_BASE_URL}/api/itineraries?username=${loggedInUser}`);
        if (!res.ok) throw new Error('Failed to fetch itineraries.');
        const data = await res.json();
        setItineraries(data);
      } catch (err) { setError(err.message); }
    };
    fetchItineraries();
  }, [loggedInUser]);

  useEffect(() => {
    if (itineraries.length === 0) {
      setLoading(false); return;
    }
    const fetchParkDetails = async () => {
      try {
        const parkCodes = [...new Set(itineraries.map(it => it.park_code))];
        const res = await fetch(`${API_BASE_URL}/api/parks?parkCode=${parkCodes.join(',')}`);
        if (!res.ok) throw new Error('Failed to fetch park details.');
        const parkData = await res.json();
        const detailsMap = parkData.data.reduce((acc, park) => {
          acc[park.parkCode] = park; return acc;
        }, {});
        setParkDetailsMap(detailsMap);
      } catch (err) { setError(err.message); } finally { setLoading(false); }
    };
    fetchParkDetails();
  }, [itineraries]); 

  const handleDelete = async (itineraryId) => {
    if (!window.confirm("Are you sure you want to delete this itinerary? This action cannot be undone.")) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/itinerary/${itineraryId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete.');
      setItineraries(prev => prev.filter(it => it.id !== itineraryId));
    } catch (err) { alert(`Error: ${err.message}`); }
  };

  return (
    <div className="page-container">
      <header className="page-header" style={{ textAlign: 'center', position: 'relative' }}>
        <div style={{ paddingTop: '16px' }}>
          <h1 style={{ marginBottom: '8px' }}>My Itineraries</h1>
          <p style={{ color: 'var(--mist-dark)' }}>
            {loggedInUser 
              ? `Welcome back, ${loggedInUser}! Here are your saved trips.`
              : 'Sign in to view your saved itineraries.'
            }
          </p>
        </div>
      </header>

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px' }}>
        {loading && (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Loading your itineraries...</p>
          </div>
        )}
        
        {error && (
          <div className="section-card" style={{ textAlign: 'center' }}>
            <div className="status-message status-error" style={{ marginBottom: '20px' }}>
              <p>{error}</p>
            </div>
            {!loggedInUser && (
              <button onClick={onBackToHome} className="btn btn-primary">
                Go to Home to Sign In
              </button>
            )}
          </div>
        )}
        
        {!loading && !error && itineraries.length === 0 && (
          <div className="section-card" style={{ textAlign: 'center', padding: '60px 40px' }}>
            <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🏕️</div>
            <h2 style={{ borderBottom: 'none', marginBottom: '12px' }}>No Itineraries Yet</h2>
            <p style={{ color: 'var(--mist-dark)', marginBottom: '24px' }}>
              Start planning your next adventure by exploring national parks!
            </p>
            <button onClick={onBackToHome} className="btn btn-primary">
              Browse National Parks
            </button>
          </div>
        )}

        {!loading && !error && itineraries.length > 0 && (
          <>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '24px'
            }}>
              <h2 style={{ margin: 0, borderBottom: 'none' }}>
                {itineraries.length} Saved Trip{itineraries.length !== 1 ? 's' : ''}
              </h2>
            </div>
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
              gap: '24px'
            }}>
              {itineraries.map(it => (
                <ItineraryCard 
                  key={it.id} 
                  itinerary={it}
                  parkDetails={parkDetailsMap[it.park_code]} 
                  onDelete={handleDelete}
                  onLoadItinerary={onLoadItinerary} 
                />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default MyItinerariesPage;

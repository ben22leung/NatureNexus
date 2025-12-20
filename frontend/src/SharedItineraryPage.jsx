import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from './config.js';
import './index.css';
import './App.css';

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

function SharedItineraryPage({ itineraryId, onBackToHome }) {
  const [itinerary, setItinerary] = useState(null);
  const [parkDetails, setParkDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTrailDetail, setSelectedTrailDetail] = useState(null);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  useEffect(() => {
    const fetchItinerary = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`${API_BASE_URL}/api/itinerary/${itineraryId}`);
        if (!res.ok) {
          if (res.status === 404) {
            throw new Error('This itinerary does not exist or has been deleted.');
          }
          throw new Error('Failed to load itinerary.');
        }
        const data = await res.json();
        setItinerary(data);

        // Fetch park details
        if (data.park_code) {
          const parkRes = await fetch(`${API_BASE_URL}/api/parks?parkCode=${data.park_code}`);
          if (parkRes.ok) {
            const parkData = await parkRes.json();
            if (parkData.data && parkData.data.length > 0) {
              setParkDetails(parkData.data[0]);
            }
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (itineraryId) {
      fetchItinerary();
    }
  }, [itineraryId]);

  if (loading) {
    return (
      <div className="page-container" style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        minHeight: '80vh'
      }}>
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading shared itinerary...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="section-card" style={{ textAlign: 'center', padding: '60px 40px', maxWidth: '600px', margin: '60px auto' }}>
          <div style={{ fontSize: '4rem', marginBottom: '20px' }}>😕</div>
          <h2 style={{ borderBottom: 'none', marginBottom: '12px' }}>Itinerary Not Found</h2>
          <p style={{ color: 'var(--mist-dark)', marginBottom: '24px' }}>{error}</p>
          <button onClick={onBackToHome} className="btn btn-primary">
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  if (!itinerary) return null;

  const savedTrails = itinerary.saved_trails || [];
  const savedHotels = itinerary.saved_hotels || [];
  const savedCars = itinerary.saved_cars || [];
  const parkName = parkDetails?.fullName || itinerary.park_code;
  const parkLocation = parkDetails?.states || '';

  return (
    <div className="page-container">
      {/* Hero Header */}
      <div style={{
        background: 'linear-gradient(135deg, var(--forest-deep) 0%, var(--forest-medium) 100%)',
        padding: '48px 24px',
        textAlign: 'center',
        color: 'white'
      }}>
        <span className="badge" style={{ 
          background: 'rgba(255,255,255,0.2)', 
          color: 'white',
          marginBottom: '16px'
        }}>
          Shared Itinerary
        </span>
        <h1 style={{ color: 'white', marginBottom: '8px' }}>{parkName}</h1>
        {parkLocation && (
          <p style={{ color: 'var(--sunset-light)', fontSize: '1.1rem', marginBottom: '16px' }}>
            {parkLocation}
          </p>
        )}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          gap: '32px',
          flexWrap: 'wrap',
          marginTop: '24px'
        }}>
          <div>
            <div style={{ fontSize: '0.85rem', opacity: 0.8 }}>Start Date</div>
            <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>{formatDate(itinerary.start_date)}</div>
          </div>
          <div style={{ color: 'var(--sunset-warm)', alignSelf: 'center', fontSize: '1.5rem' }}>→</div>
          <div>
            <div style={{ fontSize: '0.85rem', opacity: 0.8 }}>End Date</div>
            <div style={{ fontSize: '1.1rem', fontWeight: '600' }}>{formatDate(itinerary.end_date)}</div>
          </div>
        </div>
      </div>

      <main style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 24px' }}>
        {/* Calendar View for Trails */}
        <section className="section-card">
          <h2>🗓️ Trip Calendar</h2>
          {(!itinerary.start_date || !itinerary.end_date) ? (
            <>
              <p style={{ color: 'var(--mist-dark)', fontStyle: 'italic', marginBottom: '16px' }}>
                No specific dates set for this trip.
              </p>
              {savedTrails.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {savedTrails.map((trail) => (
                    <div
                      key={trail.id}
                      onClick={() => setSelectedTrailDetail(trail)}
                      style={{
                        background: 'var(--forest-medium)',
                        color: 'white',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        fontSize: '0.85rem',
                        cursor: 'pointer'
                      }}
                    >
                      🥾 {trail.title}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div>
              {(() => {
                // Generate array of days between startDate and endDate
                const days = [];
                const current = new Date(itinerary.start_date);
                const end = new Date(itinerary.end_date);
                while (current <= end) {
                  days.push(new Date(current));
                  current.setDate(current.getDate() + 1);
                }

                // Get the day of week for the start date (0 = Sunday)
                const startDayOfWeek = days[0].getDay();
                
                // Create padding for the calendar grid
                const paddingDays = Array(startDayOfWeek).fill(null);
                const calendarDays = [...paddingDays, ...days];

                return (
                  <div>
                    {/* Weekday headers */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(7, 1fr)',
                      gap: '4px',
                      marginBottom: '8px'
                    }}>
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} style={{
                          textAlign: 'center',
                          fontWeight: '600',
                          fontSize: '0.85rem',
                          color: 'var(--forest-deep)',
                          padding: '8px 0'
                        }}>
                          {day}
                        </div>
                      ))}
                    </div>

                    {/* Calendar grid */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(7, 1fr)',
                      gap: '4px'
                    }}>
                      {calendarDays.map((day, index) => {
                        if (!day) {
                          // Empty padding cell
                          return <div key={`empty-${index}`} style={{ minHeight: '100px' }} />;
                        }

                        const dayStr = day.toISOString().split('T')[0];
                        const trailsForDay = savedTrails.filter(t => t.hike_date === dayStr);
                        const dayNumber = days.findIndex(d => d.toISOString().split('T')[0] === dayStr) + 1;
                        const isToday = new Date().toISOString().split('T')[0] === dayStr;

                        return (
                          <div
                            key={dayStr}
                            style={{
                              minHeight: '100px',
                              background: isToday ? 'var(--sage-light)' : 'var(--cream)',
                              border: isToday ? '2px solid var(--forest-medium)' : '1px solid var(--sage-light)',
                              borderRadius: 'var(--radius-sm)',
                              padding: '8px',
                              display: 'flex',
                              flexDirection: 'column'
                            }}
                          >
                            {/* Day header */}
                            <div style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: '6px'
                            }}>
                              <span style={{
                                fontSize: '1.1rem',
                                fontWeight: '700',
                                color: 'var(--forest-deep)'
                              }}>
                                {day.getDate()}
                              </span>
                              <span style={{
                                fontSize: '0.7rem',
                                color: 'var(--mist-dark)',
                                background: 'white',
                                padding: '2px 6px',
                                borderRadius: '10px'
                              }}>
                                Day {dayNumber}
                              </span>
                            </div>

                            {/* Trails for this day */}
                            <div style={{ flex: 1, overflow: 'hidden' }}>
                              {trailsForDay.length === 0 ? (
                                <p style={{
                                  fontSize: '0.75rem',
                                  color: 'var(--mist-medium)',
                                  fontStyle: 'italic',
                                  margin: 0
                                }}>
                                  No hikes
                                </p>
                              ) : (
                                trailsForDay.map(trail => (
                                  <div
                                    key={trail.id}
                                    onClick={() => setSelectedTrailDetail(trail)}
                                    style={{
                                      background: 'var(--forest-medium)',
                                      color: 'white',
                                      padding: '4px 8px',
                                      borderRadius: '4px',
                                      fontSize: '0.75rem',
                                      marginBottom: '4px',
                                      cursor: 'pointer',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                      transition: 'transform 0.1s, box-shadow 0.1s'
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.transform = 'scale(1.02)';
                                      e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.transform = 'scale(1)';
                                      e.currentTarget.style.boxShadow = 'none';
                                    }}
                                  >
                                    🥾 {trail.title.length > 15 ? trail.title.substring(0, 15) + '...' : trail.title}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
              
              {/* Show unscheduled trails if any */}
              {savedTrails.filter(t => !t.hike_date).length > 0 && (
                <div style={{
                  background: 'var(--cream)',
                  padding: '16px',
                  borderRadius: 'var(--radius-sm)',
                  marginTop: '20px',
                  border: '2px dashed var(--sage-medium)'
                }}>
                  <h4 style={{ margin: '0 0 12px', color: 'var(--bark)' }}>
                    Unscheduled Trails ({savedTrails.filter(t => !t.hike_date).length})
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {savedTrails.filter(t => !t.hike_date).map(trail => (
                      <div
                        key={trail.id}
                        onClick={() => setSelectedTrailDetail(trail)}
                        style={{
                          background: 'var(--bark)',
                          color: 'white',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          transition: 'transform 0.1s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
                      >
                        🥾 {trail.title}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Trail Detail Popup */}
        {selectedTrailDetail && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10000
            }}
            onClick={() => setSelectedTrailDetail(null)}
          >
            <div
              style={{
                background: 'white',
                borderRadius: 'var(--radius-md)',
                padding: '28px',
                maxWidth: '500px',
                width: '90%',
                maxHeight: '80vh',
                overflow: 'auto',
                boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'flex-start',
                marginBottom: '16px'
              }}>
                <h3 style={{ margin: 0, color: 'var(--forest-deep)' }}>
                  🥾 {selectedTrailDetail.title}
                </h3>
                <button
                  onClick={() => setSelectedTrailDetail(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '1.5rem',
                    cursor: 'pointer',
                    color: 'var(--mist-dark)',
                    lineHeight: 1
                  }}
                >
                  ×
                </button>
              </div>

              {/* Scheduled date */}
              {selectedTrailDetail.hike_date && (
                <div style={{
                  background: 'var(--sage-light)',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span style={{ fontSize: '1.2rem' }}>📅</span>
                  <span style={{ color: 'var(--forest-deep)', fontWeight: '600' }}>
                    Scheduled for {new Date(selectedTrailDetail.hike_date + 'T00:00:00').toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
              )}

              {!selectedTrailDetail.hike_date && (
                <div style={{
                  background: 'var(--cream)',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: '16px',
                  border: '1px dashed var(--sage-medium)'
                }}>
                  <span style={{ color: 'var(--bark)', fontStyle: 'italic' }}>
                    Not yet scheduled
                  </span>
                </div>
              )}

              {/* Description */}
              <p style={{ 
                color: 'var(--bark)', 
                lineHeight: 1.6,
                marginBottom: '20px'
              }}>
                {selectedTrailDetail.shortDescription}
              </p>

              {/* Link */}
              {selectedTrailDetail.url && (
                <a
                  href={selectedTrailDetail.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-block',
                    marginBottom: '20px',
                    color: 'var(--forest-medium)',
                    fontWeight: '500'
                  }}
                >
                  Learn more on NPS.gov →
                </a>
              )}

              {/* Close button */}
              <div style={{ 
                borderTop: '1px solid var(--sage-light)',
                paddingTop: '20px'
              }}>
                <button
                  onClick={() => setSelectedTrailDetail(null)}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Hotels Section */}
        <section className="section-card">
          <h2>🏨 Hotels ({savedHotels.length})</h2>
          {savedHotels.length === 0 ? (
            <p style={{ color: 'var(--mist-dark)', fontStyle: 'italic' }}>No hotels booked for this trip.</p>
          ) : (
            <div className="results-grid">
              {savedHotels.map((hotel, i) => (
                <article key={hotel.hotelId || i} className="result-item">
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                    {hotel.thumbnailUrl && (
                      <img
                        src={hotel.thumbnailUrl}
                        alt={hotel.name}
                        style={{ width: '80px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
                      />
                    )}
                    <div>
                      <h4 style={{ marginBottom: '4px' }}>{hotel.name}</h4>
                      <span style={{ color: 'var(--sunset-gold)' }}>
                        {'★'.repeat(Math.floor(hotel.starRating || 0))}
                      </span>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.9rem', color: 'var(--mist-dark)' }}>
                    {hotel.ratesSummary?.minPrice} {hotel.ratesSummary?.minCurrencyCode}/night
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Car Rentals Section */}
        <section className="section-card">
          <h2>🚗 Car Rentals ({savedCars.length})</h2>
          {savedCars.length === 0 ? (
            <p style={{ color: 'var(--mist-dark)', fontStyle: 'italic' }}>No car rentals booked for this trip.</p>
          ) : (
            <div className="results-grid">
              {savedCars.map((car, i) => (
                <article key={car.id || i} className="result-item">
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                    {car.imageUrl && (
                      <img
                        src={car.imageUrl}
                        alt={car.model}
                        style={{ width: '100px', height: '65px', objectFit: 'cover', borderRadius: '6px' }}
                      />
                    )}
                    <div>
                      <h4 style={{ marginBottom: '4px' }}>{car.vehicleClass} – {car.model}</h4>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--mist-dark)' }}>
                        Provider: {car.provider}
                      </p>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--forest-deep)' }}>
                    Total: {formatPrice(car.priceTotal, car.currency)}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* CTA */}
        <div className="section-card" style={{ textAlign: 'center', marginTop: '40px' }}>
          <h3 style={{ marginBottom: '12px' }}>Want to plan your own adventure?</h3>
          <p style={{ color: 'var(--mist-dark)', marginBottom: '20px' }}>
            Explore national parks and create your own itinerary!
          </p>
          <button onClick={onBackToHome} className="btn btn-primary">
            Start Planning
          </button>
        </div>
      </main>
    </div>
  );
}

export default SharedItineraryPage;


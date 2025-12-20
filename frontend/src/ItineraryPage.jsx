import React, { useState, useEffect } from 'react';
import DatePicker from "react-datepicker";
import WeatherModal from './WeatherModal';
import FullScreenModal from './FullScreenModal';
import AddTrailsModal from './AddTrailsModal';
import AddHotelModal from './AddHotelModal';
import AddCarRentalModal from './AddCarRentalModal';
import { API_BASE_URL } from './config.js';
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// ✅ Automatically fit map to all markers
function FitMapToBounds({ parkData, trails, hotels, cars }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !parkData) return;
    const bounds = [];

    if (parkData.latitude && parkData.longitude)
      bounds.push([parseFloat(parkData.latitude), parseFloat(parkData.longitude)]);

    trails.forEach(t => {
      const lat = t.latitude ? parseFloat(t.latitude) : parseFloat(parkData.latitude);
      const lon = t.longitude ? parseFloat(t.longitude) : parseFloat(parkData.longitude);
      bounds.push([lat, lon]);
    });

    hotels.forEach(h => {
      const lat = h.location?.latitude || h.latitude;
      const lon = h.location?.longitude || h.longitude;
      if (lat && lon) bounds.push([parseFloat(lat), parseFloat(lon)]);
    });

    cars.forEach(c => {
      if (c.latitude && c.longitude)
        bounds.push([parseFloat(c.latitude), parseFloat(c.longitude)]);
    });

    if (bounds.length > 0) map.fitBounds(bounds, { padding: [60, 60] });
  }, [map, parkData, trails, hotels, cars]);

  return null;
}

function ItineraryPage({ 
  parkData, 
  onBackToParkInfo, 
  selectedTrails,  
  setSelectedTrails,
  selectedHotels,
  setSelectedHotels,
  selectedCars,
  setSelectedCars,
  loggedInUser,
  onGoToMyItineraries,
  initialDates,
  onClearInitialDates
}) {
  const [startDate, setStartDate] = useState(initialDates ? initialDates.start : new Date());
  const [endDate, setEndDate] = useState(initialDates ? initialDates.end : null);
  const [weatherData, setWeatherData] = useState(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState(null);
  const [showWeatherModal, setShowWeatherModal] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const [activeModal, setActiveModal] = useState(null); // 'trails' | 'hotels' | 'cars' | null
  const [selectedTrailDetail, setSelectedTrailDetail] = useState(null); // For trail detail popup

  useEffect(() => {
    if (initialDates) onClearInitialDates();
  }, [initialDates, onClearInitialDates]);

  const onDateChange = (dates) => {
    const [start, end] = dates;
    setStartDate(start);
    setEndDate(end);
  };

  function removeTrail(trailId) {
    setSelectedTrails(prev => prev.filter(t => t.id !== trailId));
  }

  function removeHotel(hotelId) {
    setSelectedHotels(prev => prev.filter(h => h.hotelId !== hotelId));
  }

  function removeCar(carId) {
    setSelectedCars(prev => prev.filter(c => c.id !== carId));
  }

  // Weather fetch
  const fetchWeather = async () => {
    if (!parkData) return;
    const { latitude, longitude } = parkData;
    if (!latitude || !longitude) {
      setWeatherError("No location data available for this park");
      return;
    }
    setIsLoadingWeather(true);
    setWeatherError(null);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/weather/forecast?lat=${latitude}&lon=${longitude}&units=imperial&cnt=24`
      );
      if (!response.ok) throw new Error('Failed to fetch weather data');
      const data = await response.json();
      setWeatherData(data);
    } catch (error) {
      setWeatherError(error.message);
    } finally {
      setIsLoadingWeather(false);
    }
  };

  const handleShowWeather = () => {
    setShowWeatherModal(true);
    if (!weatherData) fetchWeather();
  };

  const handleSaveItinerary = () => {
    if (!loggedInUser) {
      alert('Please log in to save your itinerary.');
      return;
    }
    setSaveStatus('Saving...');
    const itineraryData = {
      username: loggedInUser,
      parkCode: parkData.parkCode,
      startDate,
      endDate,
      trails: selectedTrails,
      hotels: selectedHotels,
      cars: selectedCars
    };

    fetch(`${API_BASE_URL}/api/itinerary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itineraryData),
    })
      .then(res => res.ok ? res.json() : res.json().then(err => { throw new Error(err.error); }))
      .then(() => {
        setSaveStatus('Saved!');
        alert('Itinerary saved successfully!');
        setTimeout(() => setSaveStatus(''), 2000);
      })
      .catch(err => {
        console.error(err);
        setSaveStatus('Error');
        alert(`Error: ${err.message}`);
        setTimeout(() => setSaveStatus(''), 2000);
      });
  };

  if (!parkData) {
    return (
      <div className="page-container" style={{ textAlign: 'center', padding: '60px' }}>
        <p>No park data found. Please select a park first.</p>
      </div>
    );
  }

  const address = parkData.addresses?.find(a => a.type === 'Physical') || parkData.addresses?.[0];
  const city = address?.city || "";
  const state = address?.stateCode || "";
  const zip = address?.postalCode || "";
  const parkLocationString = `${city}, ${state} ${zip}`;

  // Marker icons
  const parkIcon = new L.Icon({
    iconUrl: "https://maps.google.com/mapfiles/ms/icons/red-dot.png",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });
  const trailIcon = new L.Icon({
    iconUrl: "https://maps.google.com/mapfiles/ms/icons/blue-dot.png",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });
  const hotelIcon = new L.Icon({
    iconUrl: "https://maps.google.com/mapfiles/ms/icons/green-dot.png",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });
  const carIcon = new L.Icon({
    iconUrl: "https://maps.google.com/mapfiles/ms/icons/purple-dot.png",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });

  const formatPrice = (rental) => {
    const amount = Number(rental.priceTotal || 0);
    const currency = rental.currency || 'USD';
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
    } catch {
      return `${amount.toFixed(2)} ${currency}`;
    }
  };

  return (
    <div className="page-container">
      <header className="page-header" style={{ textAlign: 'center', position: 'relative' }}>
        <div style={{ paddingTop: '16px' }}>
          <span className="badge badge-success" style={{ marginBottom: '8px' }}>Planning Mode</span>
          <h1>{parkData.fullName}</h1>
          <p style={{ color: 'var(--mist-dark)' }}>{parkLocationString}</p>
        </div>
      </header>

      <main style={{ maxWidth: '1000px', margin: '0 auto', padding: '24px' }}>
        {/* Calendar */}
        <section className="section-card" style={{ position: 'relative' }}>
          {startDate && (
            <button onClick={handleShowWeather} className="btn weather-btn">
              🌦️ Check Weather
            </button>
          )}
          <h2 style={{ textAlign: 'center' }}>📅 Select Your Travel Dates</h2>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '32px', flexWrap: 'wrap', marginBottom: '16px' }}>
            <div className="date-box">
              <span>Start Date</span>
              <strong>{startDate ? startDate.toLocaleDateString() : 'Not selected'}</strong>
            </div>
            <div className="date-box">
              <span>End Date</span>
              <strong>{endDate ? endDate.toLocaleDateString() : 'Not selected'}</strong>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <DatePicker selected={startDate} onChange={onDateChange} startDate={startDate} endDate={endDate} selectsRange inline />
          </div>
        </section>

        <WeatherModal isOpen={showWeatherModal} onClose={() => setShowWeatherModal(false)} startDate={startDate} endDate={endDate} weatherData={weatherData} isLoadingWeather={isLoadingWeather} weatherError={weatherError} />

        {/* Action buttons */}
        <div className="action-buttons">
          <button onClick={() => setActiveModal('trails')} className="btn btn-secondary">🥾 Add Trails</button>
          <button onClick={() => setActiveModal('hotels')} className="btn btn-secondary">🏨 Add Hotel</button>
          <button onClick={() => setActiveModal('cars')} className="btn btn-secondary">🚗 Add Car Rental</button>
        </div>

        {/* Modals */}
        <FullScreenModal
          isOpen={activeModal === 'trails'}
          onClose={() => setActiveModal(null)}
          title={`🥾 Add Trails - ${parkData?.fullName || 'Park'}`}
        >
          <AddTrailsModal
            parkCode={parkData?.parkCode}
            parkData={parkData}
            selectedTrails={selectedTrails}
            setSelectedTrails={setSelectedTrails}
            startDate={startDate}
            endDate={endDate}
          />
        </FullScreenModal>

        <FullScreenModal
          isOpen={activeModal === 'hotels'}
          onClose={() => setActiveModal(null)}
          title={`🏨 Find Hotels - ${parkData?.fullName || 'Park'}`}
        >
          <AddHotelModal
            parkData={parkData}
            selectedHotels={selectedHotels}
            setSelectedHotels={setSelectedHotels}
          />
        </FullScreenModal>

        <FullScreenModal
          isOpen={activeModal === 'cars'}
          onClose={() => setActiveModal(null)}
          title={`🚗 Car Rentals - ${parkData?.fullName || 'Park'}`}
        >
          <AddCarRentalModal
            parkData={parkData}
            selectedCars={selectedCars}
            setSelectedCars={setSelectedCars}
          />
        </FullScreenModal>

        {/* Calendar View for Trails */}
        <section className="section-card">
          <h2>🗓️ Your Trip Calendar</h2>
          {(!startDate || !endDate) ? (
            <p style={{ color: 'var(--mist-dark)', fontStyle: 'italic' }}>
              Select start and end dates above to see your trip calendar.
            </p>
          ) : (
            <div>
              {(() => {
                // Generate array of days between startDate and endDate
                const days = [];
                const current = new Date(startDate);
                const end = new Date(endDate);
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
                        const trailsForDay = selectedTrails.filter(t => t.hike_date === dayStr);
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
              {selectedTrails.filter(t => !t.hike_date).length > 0 && (
                <div style={{
                  background: 'var(--cream)',
                  padding: '16px',
                  borderRadius: 'var(--radius-sm)',
                  marginTop: '20px',
                  border: '2px dashed var(--sage-medium)'
                }}>
                  <h4 style={{ margin: '0 0 12px', color: 'var(--bark)' }}>
                    Unscheduled Trails ({selectedTrails.filter(t => !t.hike_date).length})
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {selectedTrails.filter(t => !t.hike_date).map(trail => (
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
          
          {/* Summary if no dates selected but trails exist */}
          {(!startDate || !endDate) && selectedTrails.length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <h4>Saved Trails ({selectedTrails.length})</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {selectedTrails.map((trail) => (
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

              {/* Actions */}
              <div style={{ 
                display: 'flex', 
                gap: '12px',
                borderTop: '1px solid var(--sage-light)',
                paddingTop: '20px'
              }}>
                <button
                  onClick={() => setSelectedTrailDetail(null)}
                  className="btn btn-tertiary"
                  style={{ flex: 1 }}
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    removeTrail(selectedTrailDetail.id);
                    setSelectedTrailDetail(null);
                  }}
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                >
                  Remove from Trip
                </button>
              </div>
            </div>
          </div>
        )}

        <section className="section-card">
          <h2>🏨 Saved Hotels</h2>
          {selectedHotels.length === 0 ? <p>No hotels added.</p> :
            selectedHotels.map((h, i) => (
              <article key={h.hotelId || i} className="result-item">
                <h4>{h.name}</h4>
                <p>{h.starRating} ⭐ | {h.overallGuestRating} rating</p>
                <p>{h.ratesSummary.minPrice} {h.ratesSummary.minCurrencyCode}</p>
                <button onClick={() => removeHotel(h.hotelId)} className="btn btn-danger">Remove</button>
              </article>
            ))}
        </section>

        <section className="section-card">
          <h2>🚗 Saved Car Rentals</h2>
          {selectedCars.length === 0 ? <p>No car rentals added.</p> :
            selectedCars.map((c, i) => (
              <article key={c.id ?? i} className="result-item">
                <h4>{c.vehicleClass} – {c.model}</h4>
                <p>Provider: {c.provider}</p>
                <p>Total: {formatPrice(c)}</p>
                <button onClick={() => removeCar(c.id)} className="btn btn-danger">Remove</button>
              </article>
            ))}
        </section>

        {/* 🌍 Itinerary Map Section */}
        <section className="section-card" style={{ marginTop: '40px' }}>
          <h2>🗺️ Itinerary Map</h2>
          {parkData.latitude && parkData.longitude ? (
            <MapContainer
              center={[parseFloat(parkData.latitude), parseFloat(parkData.longitude)]}
              zoom={9}
              style={{ height: "70vh", width: "100%", borderRadius: "8px" }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>' />
              <FitMapToBounds parkData={parkData} trails={selectedTrails} hotels={selectedHotels} cars={selectedCars} />

              {/* Park */}
              <Marker position={[parseFloat(parkData.latitude), parseFloat(parkData.longitude)]} icon={parkIcon}>
                <Popup><strong>{parkData.fullName}</strong><br />Main Park</Popup>
              </Marker>

              {/* Trails (with small offset to avoid overlap) */}
              {selectedTrails.map((t, i) => {
                const baseLat = t.latitude ? parseFloat(t.latitude) : parseFloat(parkData.latitude);
                const baseLon = t.longitude ? parseFloat(t.longitude) : parseFloat(parkData.longitude);
                const latOffset = (Math.random() - 0.5) * 0.02;
                const lonOffset = (Math.random() - 0.5) * 0.02;
                return (
                  <Marker key={t.id || i} position={[baseLat + latOffset, baseLon + lonOffset]} icon={trailIcon}>
                    <Popup><strong>{t.title}</strong><br />Trail</Popup>
                  </Marker>
                );
              })}

              {/* Hotels */}
              {selectedHotels.filter(h => h.location?.latitude && h.location?.longitude)
                .map((h, i) => (
                  <Marker key={h.hotelId || i}
                    position={[parseFloat(h.location.latitude), parseFloat(h.location.longitude)]}
                    icon={hotelIcon}>
                    <Popup><strong>{h.name}</strong><br />Hotel</Popup>
                  </Marker>
                ))}

              {/* Cars */}
              {selectedCars.filter(c => c.latitude && c.longitude)
                .map((c, i) => (
                  <Marker key={c.id ?? i} position={[parseFloat(c.latitude), parseFloat(c.longitude)]} icon={carIcon}>
                    <Popup><strong>{c.provider}</strong><br />Car Rental</Popup>
                  </Marker>
                ))}
            </MapContainer>
          ) : (
            <p>Loading park location...</p>
          )}
        </section>

        {/* Save Section */}
        <div className="section-card" style={{ textAlign: 'center', marginTop: '40px' }}>
          <h2>Ready to Save?</h2>
          <p>{loggedInUser ? "Save your itinerary to access it anytime." : "Sign in to save your itinerary."}</p>
          <button onClick={handleSaveItinerary} className="btn btn-primary" disabled={!loggedInUser || saveStatus === 'Saving...'}>
            {saveStatus || (loggedInUser ? '💾 Save Itinerary' : '🔒 Log in to Save')}
          </button>
          {loggedInUser && (
            <button onClick={onGoToMyItineraries} className="btn btn-tertiary" style={{ marginLeft: '12px' }}>
              View All Itineraries
            </button>
          )}
        </div>
      </main>
    </div>
  );
}

export default ItineraryPage;

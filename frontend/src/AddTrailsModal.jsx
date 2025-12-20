import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { API_BASE_URL } from './config.js';

function FitMapToBounds({ parkData, trails }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !parkData) return;
    const bounds = [];
    if (parkData.latitude && parkData.longitude) {
      bounds.push([parseFloat(parkData.latitude), parseFloat(parkData.longitude)]);
    }
    trails.forEach((t) => {
      if (t.latitude && t.longitude) {
        bounds.push([parseFloat(t.latitude), parseFloat(t.longitude)]);
      }
    });
    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [map, parkData, trails]);

  return null;
}

function AddTrailsModal({ parkCode, parkData, selectedTrails, setSelectedTrails, startDate, endDate }) {
  const [thingsToDo, setThingsToDo] = useState([]);
  const [trailsLoading, setTrailsLoading] = useState(true);
  const [trailsError, setTrailsError] = useState(null);
  const [localParkData, setLocalParkData] = useState(parkData);
  
  // State for date picker popup
  const [datePickerTrail, setDatePickerTrail] = useState(null);
  const [selectedHikeDate, setSelectedHikeDate] = useState(startDate || new Date());

  useEffect(() => {
    if (!parkCode) return;
    setTrailsLoading(true);
    setTrailsError(null);

    const activitiesUrl = `${API_BASE_URL}/api/thingstodo?parkCode=${parkCode}&limit=50`;
    const parkUrl = `${API_BASE_URL}/api/parks?parkCode=${parkCode}`;

    Promise.all([
      fetch(activitiesUrl).then(res => res.json()),
      fetch(parkUrl).then(res => res.json())
    ])
      .then(([activitiesResult, parkResult]) => {
        setThingsToDo(activitiesResult.data);
        if (!parkData && parkResult.data[0]) {
          setLocalParkData(parkResult.data[0]);
        }
      })
      .catch(e => {
        console.error("Failed to fetch data:", e);
        setTrailsError(e.message);
      })
      .finally(() => {
        setTrailsLoading(false);
      });
  }, [parkCode, parkData]);

  const filteredTrails = useMemo(() => {
    return thingsToDo.filter(item => {
      const title = (item.title || '').toLowerCase();
      const shortDesc = (item.shortDescription || '').toLowerCase();
      return title.includes('trail') || title.includes('hike') || 
             shortDesc.includes('trail') || shortDesc.includes('hike');
    });
  }, [thingsToDo]);

  // Opens date picker for selecting hike date
  function handleAddTrailClick(trail) {
    setDatePickerTrail(trail);
    setSelectedHikeDate(startDate || new Date());
  }

  // Confirms the trail with the selected date
  function confirmTrailWithDate() {
    if (!datePickerTrail) return;
    
    const trailWithDate = {
      ...datePickerTrail,
      hike_date: selectedHikeDate.toISOString().split('T')[0] // Store as YYYY-MM-DD
    };
    
    if (!selectedTrails.find(t => t.id === datePickerTrail.id)) {
      setSelectedTrails(prevTrails => [...prevTrails, trailWithDate]);
    }
    
    setDatePickerTrail(null);
  }

  // Cancels date picker
  function cancelDatePicker() {
    setDatePickerTrail(null);
  }

  const trailIcon = new L.Icon({
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  });

  const parkIcon = new L.Icon({
    iconUrl: "https://maps.google.com/mapfiles/ms/icons/red-dot.png",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });

  const currentParkData = parkData || localParkData;

  return (
    <div className="modal-two-column">
      {/* LEFT: Trails list */}
      <div className="modal-column-list">
        <h3 style={{ marginTop: 0 }}>Available Trails ({filteredTrails.length})</h3>
        
        {trailsLoading && (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Discovering trails...</p>
          </div>
        )}
        
        {trailsError && (
          <div className="status-message status-error">
            <p>{trailsError}</p>
          </div>
        )}
        
        {!trailsLoading && !trailsError && (
          <div className="results-grid">
            {filteredTrails.length > 0 ? (
              filteredTrails.map((trail) => {
                const isSaved = selectedTrails.find((t) => t.id === trail.id);
                return (
                  <article key={trail.id} className="result-item">
                    <h4 style={{ marginBottom: '8px' }}>{trail.title}</h4>
                    <p style={{ 
                      fontSize: '0.9rem',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}>
                      {trail.shortDescription}
                    </p>
                    <a
                      href={trail.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ marginBottom: '12px', display: 'inline-block' }}
                    >
                      Learn More →
                    </a>
                    <button
                      onClick={() => handleAddTrailClick(trail)}
                      disabled={isSaved}
                      className={isSaved ? "btn btn-tertiary" : "btn btn-secondary"}
                      style={{ width: '100%', marginRight: 0 }}
                    >
                      {isSaved ? "✓ Added" : "Add to Itinerary"}
                    </button>
                  </article>
                );
              })
            ) : (
              <div className="empty-state">
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🥾</div>
                <p>No trails found for this park.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT: Map */}
      <div className="modal-column-map">
        <h3 style={{ marginTop: 0 }}>Trail Map</h3>
        <div style={{ 
          borderRadius: 'var(--radius-md)', 
          overflow: 'hidden',
          border: '2px solid var(--sage-light)',
          height: 'calc(100% - 40px)'
        }}>
          {currentParkData ? (
            <MapContainer
              center={[
                parseFloat(currentParkData.latitude),
                parseFloat(currentParkData.longitude),
              ]}
              zoom={9}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitMapToBounds parkData={currentParkData} trails={filteredTrails} />
              
              <Marker
                position={[
                  parseFloat(currentParkData.latitude),
                  parseFloat(currentParkData.longitude),
                ]}
                icon={parkIcon}
              >
                <Popup>
                  <strong>{currentParkData.fullName}</strong><br />(Main park)
                </Popup>
              </Marker>

              {filteredTrails
                .filter(t => t.latitude && t.longitude && !isNaN(parseFloat(t.latitude)))
                .map((trail) => (
                  <Marker
                    key={trail.id}
                    position={[parseFloat(trail.latitude), parseFloat(trail.longitude)]}
                    icon={trailIcon}
                  >
                    <Popup>
                      <strong>{trail.title}</strong><br />{trail.shortDescription}
                    </Popup>
                  </Marker>
                ))}
            </MapContainer>
          ) : (
            <div className="loading-state" style={{ height: '100%' }}>
              <div className="loading-spinner"></div>
              <p>Loading map...</p>
            </div>
          )}
        </div>
      </div>

      {/* Date Picker Popup */}
      {datePickerTrail && (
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
          onClick={cancelDatePicker}
        >
          <div 
            style={{
              background: 'white',
              borderRadius: 'var(--radius-md)',
              padding: '24px',
              maxWidth: '400px',
              width: '90%',
              boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0, marginBottom: '8px' }}>Select Hike Date</h3>
            <p style={{ color: 'var(--mist-dark)', marginBottom: '16px', fontSize: '0.95rem' }}>
              <strong>{datePickerTrail.title}</strong>
            </p>
            
            {(!startDate || !endDate) && (
              <p style={{ 
                background: 'var(--cream)', 
                padding: '12px', 
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.85rem',
                color: 'var(--bark)',
                marginBottom: '16px'
              }}>
                Tip: Select your trip dates first to limit date options.
              </p>
            )}
            
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
              <DatePicker
                selected={selectedHikeDate}
                onChange={(date) => setSelectedHikeDate(date)}
                minDate={startDate || undefined}
                maxDate={endDate || undefined}
                inline
              />
            </div>
            
            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                onClick={cancelDatePicker}
                className="btn btn-tertiary"
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button 
                onClick={confirmTrailWithDate}
                className="btn btn-primary"
                style={{ flex: 1 }}
              >
                Add Trail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AddTrailsModal;


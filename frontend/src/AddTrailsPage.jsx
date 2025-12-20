import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "./index.css";
import "./App.css";
import { API_BASE_URL } from './config.js';

// Function used to fit all pinpoints in Map 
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

function AddTrailsPage({ parkCode, onBackToItinerary, selectedTrails, setSelectedTrails }) {

  const [thingsToDo, setThingsToDo] = useState([]);
  const [trailsLoading, setTrailsLoading] = useState(true);
  const [trailsError, setTrailsError] = useState(null);
  const [parkData, setParkData] = useState(null);
  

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
        setParkData(parkResult.data[0]);
      })
      .catch(e => {
        console.error("Failed to fetch data:", e);
        setTrailsError(e.message);
      })
      .finally(() => {
        setTrailsLoading(false);
      });
  }, [parkCode]);

  const filteredTrails = useMemo(() => {
    return thingsToDo.filter(item => {
      const title = (item.title || '').toLowerCase();
      const shortDesc = (item.shortDescription || '').toLowerCase();
      return title.includes('trail') || title.includes('hike') || 
             shortDesc.includes('trail') || shortDesc.includes('hike');
    });
  }, [thingsToDo]);


  function saveTrail(trail) {
    if (!selectedTrails.find(t => t.id === trail.id)) {
      setSelectedTrails(prevTrails => [...prevTrails, trail]);
    }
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

  return (
    <div className="page-container">
      <header className="page-header" style={{ textAlign: 'center', position: 'relative' }}>
        <div style={{ paddingTop: '16px' }}>
          <span className="badge badge-success" style={{ marginBottom: '8px' }}>🥾 Trails</span>
          <h1 style={{ marginBottom: '8px' }}>Add Trails</h1>
          <p style={{ color: 'var(--mist-dark)' }}>
            {parkData ? parkData.fullName : "Loading park..."}
          </p>
        </div>
      </header>

      <main id="results-container" style={{ padding: '24px', gap: '24px' }}>
        {/* LEFT COLUMN: Trails list */}
        <section
          id="trails"
          className="data-section"
          style={{
            flex: 1,
            overflowY: "auto",
            maxHeight: "80vh",
            paddingRight: "16px",
          }}
        >
          <h2>Available Trails ({filteredTrails.length})</h2>
          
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
                        Learn More &rarr;
                      </a>
                      <button
                        onClick={() => saveTrail(trail)}
                        disabled={isSaved}
                        className={isSaved ? "btn btn-tertiary" : "btn btn-secondary"}
                        style={{ width: '100%', marginRight: 0 }}
                      >
                        {isSaved ? "✓ Saved to Itinerary" : "Add to Itinerary"}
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
        </section>

        {/* RIGHT COLUMN: Map */}
        <section
          id="map-container"
          className="data-section"
          style={{ flex: 1 }}
        >
          <h2>Trail Map</h2>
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
                style={{
                  height: "75vh",
                  width: "100%",
                }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <FitMapToBounds parkData={parkData} trails={filteredTrails} />
                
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

                {/* Blue markers for trails */}
                {filteredTrails
                  .filter(
                    (t) =>
                      t.latitude &&
                      t.longitude &&
                      !isNaN(parseFloat(t.latitude)) &&
                      !isNaN(parseFloat(t.longitude))
                  )
                  .map((trail) => (
                    <Marker
                      key={trail.id}
                      position={[
                        parseFloat(trail.latitude),
                        parseFloat(trail.longitude),
                      ]}
                      icon={trailIcon}
                    >
                      <Popup>
                        <strong>{trail.title}</strong>
                        <br />
                        {trail.shortDescription}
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
      </main>
    </div>
  );
}

export default AddTrailsPage;

import { useState, useEffect } from 'react';
import './index.css';
import './App.css';
import { API_BASE_URL } from './config.js';

function ParkInfoPage({ parkCode, onBackToBrowse, onGoToItinerary }) {
  const [parkData, setParkData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [news, setNews] = useState([]);
  const [thingsToDo, setThingsToDo] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!parkCode) return;

    setIsLoading(true);
    setError(null);
    setParkData(null);
    console.log(`Fetching all data for park: ${parkCode}`);

    const fetchData = async () => {
      const parkUrl = `${API_BASE_URL}/api/parks?parkCode=${parkCode}`;
      const alertsUrl = `${API_BASE_URL}/api/alerts?parkCode=${parkCode}&limit=5`;
      const newsUrl = `${API_BASE_URL}/api/news?parkCode=${parkCode}&limit=3`;
      const activitiesUrl = `${API_BASE_URL}/api/thingstodo?parkCode=${parkCode}&limit=6`;

      try {
        const responses = await Promise.all([
          fetch(parkUrl),
          fetch(alertsUrl),
          fetch(newsUrl),
          fetch(activitiesUrl),
        ]);

        for (const res of responses) {
          if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        }

        const [parkResult, alertsResult, newsResult, activitiesResult] =
          await Promise.all(responses.map((res) => res.json()));

        setParkData(parkResult.data[0]);
        setAlerts(alertsResult.data);
        setNews(newsResult.data);
        setThingsToDo(activitiesResult.data);
      } catch (e) {
        console.error('Failed to fetch park details:', e);
        setError(e.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [parkCode]);
  
  if (isLoading) {
    return (
      <div className="page-container" style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        minHeight: '100vh'
      }}>
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading park information...</p>
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="page-container" style={{ padding: '100px 20px', textAlign: 'center' }}>
        <div className="status-message status-error">
          <p>Error: {error}</p>
        </div>
      </div>
    );
  }
  
  if (!parkData) {
    return (
      <div className="page-container" style={{ padding: '100px 20px', textAlign: 'center' }}>
        <p>No park data found.</p>
      </div>
    );
  }

  const physicalAddress = parkData.addresses.find((a) => a.type === 'Physical');
  const address = physicalAddress || parkData.addresses[0];
  const city = address.city;
  const state = address.stateCode;
  const heroImage = parkData.images?.[0]?.url;

  return (
    <div className="page-container">
      {/* Hero Section with Park Image */}
      <div style={{
        position: 'relative',
        height: '50vh',
        minHeight: '400px',
        backgroundImage: heroImage ? `url(${heroImage})` : 'linear-gradient(135deg, var(--forest-deep), var(--forest-medium))',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        display: 'flex',
        alignItems: 'flex-end',
        padding: '0 0 40px 0'
      }}>
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(to bottom, rgba(26,60,52,0.3) 0%, rgba(26,60,52,0.7) 70%, rgba(26,60,52,0.95) 100%)'
        }}></div>
        
        <div style={{ 
          position: 'relative', 
          zIndex: 2, 
          maxWidth: '1200px', 
          margin: '0 auto', 
          padding: '0 24px',
          width: '100%'
        }}>
          <span className="badge" style={{ 
            background: 'var(--sunset-gold)', 
            color: 'var(--forest-deep)',
            marginBottom: '12px'
          }}>
            {parkData.designation || 'National Park'}
          </span>
          <h1 style={{ color: 'white', marginBottom: '8px', textShadow: '0 2px 10px rgba(0,0,0,0.3)' }}>
            {parkData.fullName}
          </h1>
          <p style={{ color: 'var(--sunset-light)', fontSize: '1.2rem', marginBottom: '20px' }}>
            {city}, {state}
          </p>
          
          <button 
            onClick={() => onGoToItinerary(parkData)} 
            className='btn btn-primary'
            style={{ fontSize: '1.1rem', padding: '14px 32px' }}
          >
            Start Planning Your Visit &rarr;
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 24px' }}>
        
        {/* Description Section */}
        <section className="section-card">
          <h2 style={{ borderBottom: 'none', marginBottom: '16px' }}>About This Park</h2>
          <p style={{ fontSize: '1.1rem', lineHeight: '1.8', color: 'var(--bark)' }}>
            {parkData.description}
          </p>
        </section>

        {/* Operating Hours */}
        <section className="section-card">
          <h2>Operating Hours</h2>
          <div className="results-grid">
            {parkData.operatingHours && parkData.operatingHours.length > 0 ? (
              parkData.operatingHours.map((h) => (
                <article key={h.name} className="result-item">
                  <h3 style={{ marginBottom: '12px' }}>{h.name}</h3>
                  <p style={{ marginBottom: '16px' }}>{h.description}</p>
                  {h.standardHours && (
                    <div style={{ 
                      background: 'var(--cream)', 
                      padding: '16px', 
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.9rem'
                    }}>
                      <strong style={{ display: 'block', marginBottom: '8px', color: 'var(--forest-deep)' }}>
                        Standard Hours
                      </strong>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px' }}>
                        {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => (
                          <div key={day} style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ textTransform: 'capitalize', fontWeight: '500' }}>{day}:</span>
                            <span style={{ color: 'var(--mist-dark)' }}>{h.standardHours[day] ?? 'N/A'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ))
            ) : (
              <p className="empty-state">No operating hours information available.</p>
            )}
          </div>
        </section>

        {/* Alerts */}
        {alerts.length > 0 && (
          <section className="section-card" style={{ borderLeft: '4px solid var(--sunset-gold)' }}>
            <h2 style={{ color: 'var(--sunset-gold)' }}>⚠️ Current Alerts</h2>
            <div className="results-grid">
              {alerts.map((alert) => (
                <article key={alert.id} className="result-item" style={{ 
                  background: 'var(--sunset-light)',
                  border: '1px solid var(--sunset-warm)'
                }}>
                  <span className="badge badge-warning" style={{ marginBottom: '8px' }}>
                    {alert.category || 'Alert'}
                  </span>
                  <h3 style={{ color: 'var(--bark)' }}>{alert.title}</h3>
                  <p>{alert.description}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Things to Do */}
        <section className="section-card">
          <h2>Things to Do & Trails</h2>
          <div className="results-grid" style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '16px'
          }}>
            {thingsToDo.length > 0 ? (
              thingsToDo.map((item) => (
                <article key={item.id} className="result-item">
                  <h3>{item.title}</h3>
                  <p style={{ 
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {item.shortDescription}
                  </p>
                  <a 
                    href={item.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ marginTop: 'auto' }}
                  >
                    Learn More &rarr;
                  </a>
                </article>
              ))
            ) : (
              <p className="empty-state">No activities found for this park.</p>
            )}
          </div>
        </section>

        {/* News */}
        {news.length > 0 && (
          <section className="section-card">
            <h2>Latest News</h2>
            <div className="results-grid">
              {news.map((item) => (
                <article key={item.id} className="result-item">
                  <h3>{item.title}</h3>
                  <p>{item.abstract}</p>
                  <a href={item.url} target="_blank" rel="noopener noreferrer">
                    Read More &rarr;
                  </a>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default ParkInfoPage;

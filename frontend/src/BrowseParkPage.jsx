import { useState } from 'react';
import './index.css'; 
import './App.css';
import { API_BASE_URL } from './config.js';
import MapComponent from './MapComponent';


function BrowseParkPage({ onBackToHome, onParkSelect }) {
  let [parks, setParks] = useState([]); 
  let [selectedState, setSelectedState] = useState('AL');
  let [isLoading, setIsLoading] = useState(false);
  let [error, setError] = useState(null);

  async function handleFetchData() {
    setIsLoading(true);
    setError(null);
    setParks([]); 

    const url = `${API_BASE_URL}/api/parks?stateCode=${selectedState}`;
    console.log("Fetching from:", url);

    try {
      let response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      let json = await response.json();
      const allParks = json.data;
      
      const filteredParks = allParks.filter(park => {
        if (!park.addresses || park.addresses.length === 0) {
          return false; 
        }

        let primaryAddress = park.addresses.find(a => a.type === 'Physical');
        if (!primaryAddress) {
          primaryAddress = park.addresses[0];
        }
        
        return primaryAddress.stateCode === selectedState;
      });

      setParks(filteredParks); 
      
    } catch (e) {
      console.error("Failed to fetch parks:", e);
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  }
  
  function handleStateChange(event) {
    setSelectedState(event.target.value);
  }

  const states = [
    { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' },
    { code: 'AZ', name: 'Arizona' }, { code: 'AR', name: 'Arkansas' },
    { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
    { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' },
    { code: 'FL', name: 'Florida' }, { code: 'GA', name: 'Georgia' },
    { code: 'HI', name: 'Hawaii' }, { code: 'ID', name: 'Idaho' },
    { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' },
    { code: 'IA', name: 'Iowa' }, { code: 'KS', name: 'Kansas' },
    { code: 'KY', name: 'Kentucky' }, { code: 'LA', name: 'Louisiana' },
    { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' },
    { code: 'MA', name: 'Massachusetts' }, { code: 'MI', name: 'Michigan' },
    { code: 'MN', name: 'Minnesota' }, { code: 'MS', name: 'Mississippi' },
    { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' },
    { code: 'NE', name: 'Nebraska' }, { code: 'NV', name: 'Nevada' },
    { code: 'NH', name: 'New Hampshire' }, { code: 'NJ', name: 'New Jersey' },
    { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' },
    { code: 'NC', name: 'North Carolina' }, { code: 'ND', name: 'North Dakota' },
    { code: 'OH', name: 'Ohio' }, { code: 'OK', name: 'Oklahoma' },
    { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' },
    { code: 'RI', name: 'Rhode Island' }, { code: 'SC', name: 'South Carolina' },
    { code: 'SD', name: 'South Dakota' }, { code: 'TN', name: 'Tennessee' },
    { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' },
    { code: 'VT', name: 'Vermont' }, { code: 'VA', name: 'Virginia' },
    { code: 'WA', name: 'Washington' }, { code: 'WV', name: 'West Virginia' },
    { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' }
  ];

  return (
    <div className="page-container">
      <header className="page-header" style={{ textAlign: 'center' }}>
        <h1 style={{ marginTop: '16px' }}>Explore National Parks</h1>
        <p style={{ color: 'var(--mist-dark)', marginBottom: '24px' }}>
          Discover the natural beauty of America's protected lands
        </p>
        
        <div style={{ 
          display: 'flex', 
          gap: '16px', 
          justifyContent: 'center',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          marginTop: '16px'
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label htmlFor="state-select" style={{ 
              fontSize: '0.875rem', 
              fontWeight: '600',
              color: 'var(--forest-deep)'
            }}>
              Select a State
            </label>
            <select 
              id="state-select" 
              value={selectedState} 
              onChange={handleStateChange}
              style={{ 
                minWidth: '200px',
                padding: '10px 36px 10px 12px'
              }}
            >
              {states.map(state => (
                <option key={state.code} value={state.code}>{state.name}</option>
              ))}
            </select>
          </div>
          
          <button 
            className="btn btn-secondary" 
            onClick={handleFetchData} 
            disabled={isLoading}
            style={{ height: '44px' }}
          >
            {isLoading ? (
              <>
                <span className="loading-spinner" style={{ 
                  width: '16px', 
                  height: '16px', 
                  marginRight: '8px',
                  borderWidth: '2px'
                }}></span>
                Searching...
              </>
            ) : (
              `Find Parks in ${selectedState}`
            )}
          </button>
        </div>
      </header>

      <main id="results-container" style={{ padding: '24px' }}>
        <section id="parks" className="data-section">
          <h2>
            {parks.length > 0 
              ? `${parks.length} Parks in ${states.find(s => s.code === selectedState)?.name}`
              : `Parks in ${states.find(s => s.code === selectedState)?.name}`
            }
          </h2>
          
          <div id="parks-results" className="results-grid">
            {isLoading && (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p>Discovering parks...</p>
              </div>
            )}
            
            {error && (
              <div className="status-message status-error">
                <p>Error: {error}</p>
              </div>
            )}
            
            {!isLoading && !error && parks.length === 0 && (
              <div className="empty-state">
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏞️</div>
                <p>Select a state and click "Find Parks" to discover national parks.</p>
              </div>
            )}

            {parks.map(park => (
              <article key={park.id} className="result-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ marginBottom: '8px' }}>{park.fullName}</h3>
                    <span className="badge badge-success" style={{ marginBottom: '12px', display: 'inline-block' }}>
                      {park.designation || 'National Park'}
                    </span>
                  </div>
                </div>
                
                {park.description && (
                  <p style={{ 
                    fontSize: '0.9rem', 
                    color: 'var(--bark)',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    marginBottom: '16px'
                  }}>
                    {park.description}
                  </p>
                )}
                
                <button 
                  onClick={() => onParkSelect(park.parkCode)} 
                  className="btn btn-secondary"
                  style={{ width: '100%', marginTop: 'auto', marginRight: 0 }}
                >
                  Learn More &rarr;
                </button>
              </article>
            ))}
          </div>
        </section>

        <section id="map-container" className="data-section">
          <h2>Map View</h2>
          <div style={{ 
            borderRadius: 'var(--radius-md)', 
            overflow: 'hidden',
            border: '2px solid var(--sage-light)',
            boxShadow: 'var(--shadow-md)'
          }}>
            <MapComponent parks={parks} />
          </div>
        </section>
      </main>
    </div>
  );
}

export default BrowseParkPage;

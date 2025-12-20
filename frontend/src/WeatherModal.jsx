import React from 'react';
import "./index.css";
import "./App.css";

function WeatherModal({ 
  isOpen, 
  onClose, 
  startDate, 
  endDate, 
  weatherData, 
  isLoadingWeather, 
  weatherError 
}) {
  if (!isOpen) return null;

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(26, 60, 52, 0.85)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
        padding: '20px',
        backdropFilter: 'blur(4px)'
      }}
      onClick={onClose}
    >
      <div 
        style={{
          backgroundColor: 'white',
          borderRadius: 'var(--radius-xl)',
          width: '90vw',
          maxWidth: '900px',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          boxShadow: 'var(--shadow-xl)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div 
          style={{
            padding: '24px 32px',
            borderBottom: '2px solid var(--sage-light)',
            position: 'sticky',
            top: 0,
            background: 'linear-gradient(135deg, var(--forest-deep) 0%, var(--forest-medium) 100%)',
            borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0',
            zIndex: 10
          }}
        >
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '16px',
              right: '20px',
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer',
              color: 'white',
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-full)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background var(--transition-fast)'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.3)'}
            onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
          >
            ×
          </button>

          <h2 style={{ 
            marginTop: 0, 
            marginBottom: '8px', 
            color: 'white', 
            fontSize: '1.6rem',
            fontFamily: 'var(--font-display)'
          }}>
            🌤️ Weather Forecast
          </h2>
          <p style={{ 
            marginBottom: 0, 
            color: 'var(--sunset-light)', 
            fontSize: '0.95rem' 
          }}>
            {startDate && startDate.toLocaleDateString('en-US', { 
              weekday: 'short', 
              month: 'short', 
              day: 'numeric' 
            })}
            {endDate && ` — ${endDate.toLocaleDateString('en-US', { 
              weekday: 'short', 
              month: 'short', 
              day: 'numeric' 
            })}`}
          </p>
        </div>

        {/* Content */}
        <div 
          style={{
            padding: '24px 32px',
            overflow: 'auto',
            flex: 1
          }}
        >
          {isLoadingWeather && (
            <div className="loading-state" style={{ padding: '40px' }}>
              <div className="loading-spinner"></div>
              <p style={{ marginTop: '16px' }}>Fetching weather data...</p>
            </div>
          )}
          
          {weatherError && (
            <div className="status-message status-error" style={{ margin: '20px 0' }}>
              <p>Error: {weatherError}</p>
            </div>
          )}
          
          {weatherData && weatherData.list && (
            <div 
              style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', 
                gap: '12px'
              }}
            >
              {weatherData.list.map((forecast, index) => {
                const date = new Date(forecast.dt * 1000);
                const iconCode = forecast.weather[0]?.icon || '01d';
                const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
                
                // Determine background color based on conditions
                const getWeatherBg = () => {
                  const main = forecast.weather[0]?.main?.toLowerCase();
                  if (main?.includes('rain') || main?.includes('drizzle')) return 'linear-gradient(135deg, #e3f2fd, #bbdefb)';
                  if (main?.includes('cloud')) return 'linear-gradient(135deg, #f5f5f5, #e0e0e0)';
                  if (main?.includes('snow')) return 'linear-gradient(135deg, #fafafa, #f0f4ff)';
                  if (main?.includes('thunder')) return 'linear-gradient(135deg, #e8eaf6, #c5cae9)';
                  return 'linear-gradient(135deg, var(--sunset-light), var(--cream))';
                };
                
                return (
                  <div 
                    key={index}
                    style={{
                      border: '1px solid var(--stone)',
                      borderRadius: 'var(--radius-md)',
                      padding: '14px 10px',
                      textAlign: 'center',
                      background: getWeatherBg(),
                      transition: 'transform var(--transition-base), box-shadow var(--transition-base)',
                      cursor: 'default'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <p style={{ 
                      fontWeight: '600', 
                      marginBottom: '2px', 
                      fontSize: '0.8rem',
                      color: 'var(--forest-deep)'
                    }}>
                      {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </p>
                    <p style={{ 
                      fontSize: '0.75rem', 
                      color: 'var(--mist-dark)',
                      marginBottom: '4px'
                    }}>
                      {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <img 
                      src={iconUrl} 
                      alt={forecast.weather[0]?.description || 'Weather'} 
                      style={{ width: '50px', height: '50px' }}
                    />
                    <p style={{ 
                      fontSize: '1.4rem', 
                      fontWeight: '700', 
                      margin: '4px 0', 
                      color: 'var(--forest-deep)',
                      fontFamily: 'var(--font-display)'
                    }}>
                      {Math.round(forecast.main.temp)}°F
                    </p>
                    <p style={{ 
                      fontSize: '0.8rem', 
                      textTransform: 'capitalize', 
                      marginBottom: '6px',
                      color: 'var(--bark)'
                    }}>
                      {forecast.weather[0]?.description || 'N/A'}
                    </p>
                    <div style={{ 
                      fontSize: '0.75rem', 
                      color: 'var(--mist-dark)',
                      display: 'flex',
                      justifyContent: 'center',
                      gap: '8px'
                    }}>
                      <span title="Feels like">🌡️ {Math.round(forecast.main.feels_like)}°</span>
                      <span title="Humidity">💧 {forecast.main.humidity}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          
          {weatherData && !weatherData.list?.length && (
            <div className="empty-state">
              <p>No weather data available for this location.</p>
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div style={{
          padding: '16px 32px',
          borderTop: '1px solid var(--stone)',
          background: 'var(--cream)',
          borderRadius: '0 0 var(--radius-xl) var(--radius-xl)',
          textAlign: 'center'
        }}>
          <p style={{ 
            margin: 0, 
            fontSize: '0.8rem', 
            color: 'var(--mist-dark)' 
          }}>
            Weather data provided by OpenWeatherMap • Updates every 3 hours
          </p>
        </div>
      </div>
    </div>
  );
}

export default WeatherModal;

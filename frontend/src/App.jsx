import { useState, useEffect } from 'react';
import './index.css'; 
import './App.css';
import { API_BASE_URL } from './config.js';
import { useAuth } from './AuthContext.jsx';
import NavBar from './NavBar.jsx';
import BrowseParkPage from './BrowseParkPage.jsx'; 
import ParkInfoPage from './ParkInfoPage.jsx';    
import LoginPage from './Login.jsx';
import ItineraryPage from './ItineraryPage.jsx';
import MyItinerariesPage from './MyItinerariesPage.jsx';
import SharedItineraryPage from './SharedItineraryPage.jsx';

function App() {
  const { user, isAuthenticated } = useAuth();
  
  const [currentPage, setCurrentPage] = useState('home'); 
  const [selectedParkCode, setSelectedParkCode] = useState('');
  const [selectedParkData, setSelectedParkData] = useState(null); 
  const [selectedTrails, setSelectedTrails] = useState([]);
  const [selectedHotels, setSelectedHotels] = useState([]);
  const [selectedCars, setSelectedCars] = useState([]);
  const [itineraryDates, setItineraryDates] = useState(null);
  const [sharedItineraryId, setSharedItineraryId] = useState(null);

  // Check URL for shared itinerary on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share');
    if (shareId) {
      setSharedItineraryId(shareId);
      setCurrentPage('shared');
    }
  }, []);
  
  const handleNavigate = (page) => {
    // Clear URL params when navigating away from shared view
    if (sharedItineraryId) {
      setSharedItineraryId(null);
      window.history.replaceState({}, '', window.location.pathname);
    }
    setCurrentPage(page);
  };

  const handleParkSelect = (parkCode) => {
    console.log("Selected park:", parkCode);
    setSelectedParkCode(parkCode);
    setSelectedParkData(null); 
    setCurrentPage('parkInfo');
  };
  
  const handleStartItinerary = (parkData) => {
    setSelectedParkData(parkData); 
    setSelectedTrails([]);
    setSelectedHotels([]);
    setSelectedCars([]);
    setItineraryDates(null);
    
    setCurrentPage('itinerary');     
  };

  const handleLoadItinerary = async (itinerary) => {
    console.log("Loading itinerary for park:", itinerary.park_code);
    
    setSelectedTrails(itinerary.saved_trails || []);
    setSelectedHotels(itinerary.saved_hotels || []);
    setSelectedCars(itinerary.saved_cars || []);
    
    setItineraryDates({ 
      start: itinerary.start_date ? new Date(itinerary.start_date) : new Date(),
      end: itinerary.end_date ? new Date(itinerary.end_date) : null
    });

    try {
      const res = await fetch(`${API_BASE_URL}/api/parks?parkCode=${itinerary.park_code}`);
      if (!res.ok) throw new Error('Failed to fetch park data for loading itinerary');
      const parkResult = await res.json();
      
      if (parkResult.data && parkResult.data.length > 0) {
        setSelectedParkData(parkResult.data[0]);
        setCurrentPage('itinerary');
      } else {
        throw new Error('Park not found');
      }
    } catch (err) {
      console.error(err);
      alert('Error: Could not load park data for that itinerary.');
    }
  };

  const HomePage = () => (
    <div className="hero-section">
      <div className="hero-content">
        <h1>NatureNexus</h1>
        <p>
          {isAuthenticated 
            ? `Welcome back, ${user.username}! Ready for your next adventure?`
            : 'Your personalized gateway to America\'s greatest natural wonders'
          }
        </p>
        
        <div className="hero-actions">
          <button 
            className="btn btn-secondary" 
            onClick={() => setCurrentPage('browse')}
            style={{ minWidth: '200px' }}
          >
            Explore National Parks
          </button>
          
          {isAuthenticated && (
            <button 
              className="btn btn-primary"
              onClick={() => setCurrentPage('myItineraries')}
              style={{ minWidth: '200px' }}
            >
              View My Itineraries
            </button>
          )}
        </div>
        
        {/* Feature highlights */}
        <div style={{ 
          display: 'flex', 
          gap: '32px', 
          marginTop: '64px',
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}>
          {[
            { icon: '🏕️', text: 'Plan Park Visits' },
            { icon: '🥾', text: 'Discover Trails' },
            { icon: '🏨', text: 'Book Hotels' },
            { icon: '🚗', text: 'Rent Cars' }
          ].map((feature, idx) => (
            <div 
              key={idx}
              style={{
                background: 'rgba(255,255,255,0.1)',
                backdropFilter: 'blur(10px)',
                padding: '20px 28px',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.2)',
                textAlign: 'center',
                minWidth: '140px'
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>{feature.icon}</div>
              <div style={{ 
                color: 'white', 
                fontSize: '0.95rem',
                fontWeight: '500'
              }}>
                {feature.text}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="App">
      <NavBar currentPage={currentPage} onNavigate={handleNavigate} />
      
      <div className="page-wrapper">
        {currentPage === 'home' && <HomePage />}
        
        {currentPage === 'browse' && (
          <BrowseParkPage 
            onBackToHome={() => setCurrentPage('home')} 
            onParkSelect={handleParkSelect} 
          />
        )}
        
        {currentPage === 'parkInfo' && (
          <ParkInfoPage 
            parkCode={selectedParkCode}
            onBackToBrowse={() => setCurrentPage('browse')}
            onGoToItinerary={handleStartItinerary}
          />
        )}
        
        {currentPage === 'login' && (
          <LoginPage 
            onBackToHome={() => setCurrentPage('home')} 
          />
        )}

        {currentPage === 'itinerary' && (
          <ItineraryPage
            parkData={selectedParkData}
            onBackToParkInfo={() => setCurrentPage('parkInfo')}
            selectedTrails={selectedTrails}                      
            setSelectedTrails={setSelectedTrails}   
            selectedHotels={selectedHotels}    
            setSelectedHotels={setSelectedHotels}
            selectedCars={selectedCars}
            setSelectedCars={setSelectedCars} 
            loggedInUser={user?.username}
            onGoToMyItineraries={() => setCurrentPage('myItineraries')}
            initialDates={itineraryDates}
            onClearInitialDates={() => setItineraryDates(null)}
          />
        )}

        {currentPage === 'myItineraries' && (
          <MyItinerariesPage
            loggedInUser={user?.username}
            onBackToHome={() => setCurrentPage('home')}
            onLoadItinerary={handleLoadItinerary}
          />
        )}

        {currentPage === 'shared' && sharedItineraryId && (
          <SharedItineraryPage
            itineraryId={sharedItineraryId}
            onBackToHome={() => handleNavigate('home')}
          />
        )}
      </div>
    </div>
  );
}

export default App;

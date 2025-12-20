import { useAuth } from './AuthContext';
import './App.css';

function NavBar({ currentPage, onNavigate }) {
  const { user, logout, isAuthenticated } = useAuth();

  const handleLogout = async () => {
    await logout();
    onNavigate('home');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        {/* Left side - Brand + Navigation */}
        <div className="navbar-left">
          <div className="navbar-brand" onClick={() => onNavigate('home')}>
            <span className="navbar-logo">🌲</span>
            <span className="navbar-title">NatureNexus</span>
          </div>

          <div className="navbar-divider"></div>

          <div className="navbar-links">
            <button
              className={`navbar-link ${currentPage === 'browse' ? 'active' : ''}`}
              onClick={() => onNavigate('browse')}
            >
              Explore Parks
            </button>
            {isAuthenticated && (
              <button
                className={`navbar-link ${currentPage === 'myItineraries' ? 'active' : ''}`}
                onClick={() => onNavigate('myItineraries')}
              >
                My Itineraries
              </button>
            )}
          </div>
        </div>

        {/* Right side - User Section */}
        <div className="navbar-right">
          {isAuthenticated ? (
            <>
              <span className="navbar-welcome">
                Welcome, <strong>{user.username}</strong>
              </span>
              <button className="navbar-signout" onClick={handleLogout}>
                Sign Out
              </button>
            </>
          ) : (
            <button
              className="navbar-signin"
              onClick={() => onNavigate('login')}
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

export default NavBar;

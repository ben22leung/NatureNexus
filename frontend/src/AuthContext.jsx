import { createContext, useContext, useState, useEffect } from 'react';
import { API_BASE_URL } from './config.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    // Initialize from localStorage
    const savedUser = localStorage.getItem('naturenexus_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Persist user to localStorage whenever it changes
  useEffect(() => {
    if (user) {
      localStorage.setItem('naturenexus_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('naturenexus_user');
    }
  }, [user]);

  const login = (username) => {
    setUser({ username });
  };

  const logout = async () => {
    try {
      await fetch(`${API_BASE_URL}/logout`, { method: 'POST' });
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      setUser(null);
    }
  };

  const isAuthenticated = !!user;

  const value = {
    user,
    login,
    logout,
    isAuthenticated,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;


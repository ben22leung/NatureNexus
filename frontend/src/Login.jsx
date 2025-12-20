import React, { useState } from "react";
import { API_BASE_URL } from './config.js';
import { useAuth } from './AuthContext.jsx';

function LoginPage({ onBackToHome }) {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Handle sign in
  const handleSignIn = async () => {
    if (!username || !password) {
      setStatus("Please enter both username and password.");
      return;
    }
    
    setIsLoading(true);
    const signinurl = `${API_BASE_URL}/signin?username=${username}&password=${password}`;
    
    try {
      const response = await fetch(signinurl);
      const body = await response.json();

      if (response.ok) {
        setStatus(`Welcome back, ${username}!`);
        login(username);
        // Redirect to home page after successful login
        setTimeout(() => {
          onBackToHome();
        }, 800);
      } else {
        setStatus(body.error || "Login failed. Please try again.");
      }
    } catch (error) {
      console.error(error);
      setStatus("Network error. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle sign up
  const handleSignUp = async () => {
    if (!username || !password) {
      setStatus("Please enter both username and password.");
      return;
    }
    
    setIsLoading(true);
    const signupurl = `${API_BASE_URL}/signup`;
    
    try {
      const response = await fetch(signupurl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const body = await response.json();
      
      if (response.status === 200) {
        setStatus("Account created! Signing you in...");
        login(username);
        // Redirect to home page after successful signup
        setTimeout(() => {
          onBackToHome();
        }, 800);
      } else {
        setStatus(body.error || "Sign up failed. Please try again.");
      }
    } catch (error) {
      console.error(error);
      setStatus("Error signing up. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSignIn();
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Welcome</h1>
        <p className="subtitle">Sign in to plan your next adventure</p>

        <div className="login-form">
          <div className="form-group">
            <label htmlFor="user">Username</label>
            <input
              id="user"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter your username"
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter your password"
              disabled={isLoading}
            />
          </div>

          <div className="login-actions">
            <button 
              className="btn btn-primary" 
              onClick={handleSignIn}
              disabled={isLoading}
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </button>
            
            <button 
              className="btn btn-tertiary" 
              onClick={handleSignUp}
              disabled={isLoading}
            >
              Create Account
            </button>
          </div>

          {status && (
            <p className="login-status" style={{ 
              color: status.includes('Welcome') || status.includes('created') 
                ? 'var(--forest-medium)' 
                : 'var(--danger)' 
            }}>
              {status}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default LoginPage;

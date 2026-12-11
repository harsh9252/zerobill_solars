// AuthContext: manages user, roles, tokens, login/logout
import React, { createContext, useContext, useState, useEffect } from 'react';
import { getMe, logout as logoutApi } from '../api/auth.js';
import { isAuthenticated, clearAuthTokens } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [activeRole, setActiveRole] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // On mount: check if user is logged in
  useEffect(() => {
    const checkAuth = async () => {
      if (!isAuthenticated()) {
        setIsLoading(false);
        return;
      }

      try {
        const data = await getMe();
        setUser(data.user);
        setActiveRole(data.activeRole);
      } catch (err) {
        console.error('Auth check failed:', err);
        clearAuthTokens();
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const logout = async () => {
    try {
      await logoutApi();
    } catch (err) {
      console.error('Logout failed:', err);
      // Still clear tokens even if logout fails
      clearAuthTokens();
    }
    setUser(null);
    setActiveRole(null);
    setError(null);
  };

  const setAuthUser = (userData, userActiveRole) => {
    setUser(userData);
    setActiveRole(userActiveRole);
  };

  const value = {
    user,
    activeRole,
    isLoading,
    error,
    isAuthenticated: !!user,
    logout,
    setAuthUser,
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
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

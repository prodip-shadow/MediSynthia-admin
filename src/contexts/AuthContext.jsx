// src/contexts/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { adminApi } from '../api/adminApi';
import { setupTokenRefresh, clearTokenRefresh } from '../utils/tokenManager';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const token = localStorage.getItem('accessToken');
        const email = localStorage.getItem('email');
        const isVerified = localStorage.getItem('isVerified');
        
        if (token && email && isVerified === 'true') {
          // Set admin state from localStorage without blocking on API call
          const storedRole = localStorage.getItem('role') || 'admin';
          const storedName = localStorage.getItem('adminName') || '';
          setAdmin({ accessToken: token, email, role: storedRole, username: storedName });
          setIsVerified(true);
          setIsInitialized(true);

          // Verify token validity in the background without blocking route rendering
          adminApi
            .getAdminById(email)
            .then((response) => {
              if (response.data?.data?.isVerified) {
                const fetchedAdmin = response.data.data;
                if (fetchedAdmin.role) localStorage.setItem('role', fetchedAdmin.role);
                if (fetchedAdmin.username) localStorage.setItem('adminName', fetchedAdmin.username);
                setAdmin((prev) => ({ ...prev, ...fetchedAdmin }));
              } else {
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('email');
                localStorage.removeItem('adminName');
                localStorage.removeItem('role');
                localStorage.removeItem('isVerified');
                setAdmin(null);
                setIsVerified(false);
              }
            })
            .catch((err) => {
              console.warn('Background profile fetch failed:', err?.message);
            });
          return;
        } else {
          setAdmin(null);
          setIsVerified(false);
        }
      } finally {
        setIsInitialized(true);
      }
    };

    initializeAuth();
  }, []);

  const login = (adminData) => {
    if (adminData?.accessToken) localStorage.setItem('accessToken', adminData.accessToken);
    if (adminData?.refreshToken) localStorage.setItem('refreshToken', adminData.refreshToken);
    if (adminData?.email) localStorage.setItem('email', adminData.email);
    if (adminData?.role) localStorage.setItem('role', adminData.role);
    if (adminData?.username) localStorage.setItem('adminName', adminData.username);
    localStorage.setItem('isVerified', 'true');
    setAdmin({ ...adminData });
    setIsVerified(true);
    
    // Setup automatic token refresh
    setupTokenRefresh(() => {
      adminApi.refreshAdminToken().catch(() => {
        clearTokenRefresh();
        window.location.href = '/login';
      });
    });
  };

  const logout = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      clearTokenRefresh();
      if (token) {
        // call backend to invalidate session
        await adminApi.logout();
      }
    } catch (err) {
      // ignore network errors but log for debugging
      console.error('Logout request failed', err?.response || err);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('email');
      localStorage.removeItem('adminName');
      localStorage.removeItem('role');
      localStorage.removeItem('isVerified');
      setAdmin(null);
      setIsVerified(false);
    }
  };

  return (
    <AuthContext.Provider value={{ admin, isAuthenticated: !!admin && isVerified, isVerified, isInitialized, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook
export const useAuth = () => useContext(AuthContext);

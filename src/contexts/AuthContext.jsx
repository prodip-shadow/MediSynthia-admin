// src/contexts/AuthContext.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { adminApi, clearAuthStorage } from '../api/adminApi';
import { setupTokenRefresh, clearTokenRefresh } from '../utils/tokenManager';
import { AuthContext } from './authContext';

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  const performTokenRefresh = useCallback(async () => {
    try {
      const res = await adminApi.refreshAdminToken();
      if (res.data?.success) {
        return true;
      }
      throw new Error('Token refresh failed');
    } catch (err) {
      clearTokenRefresh();
      clearAuthStorage();
      setAdmin(null);
      setIsVerified(false);
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      throw err;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const clearSession = () => {
      clearTokenRefresh();
      clearAuthStorage();
      if (isMounted) {
        setAdmin(null);
        setIsVerified(false);
      }
    };

    const initializeAuth = async () => {
      try {
        const email = localStorage.getItem('email');
        const verified = localStorage.getItem('isVerified');

        if (email && verified === 'true') {
          // Verify httpOnly cookie session and authoritative role from backend before marking verified or rendering routes
          try {
            const response = await adminApi.getAdminById(email);
            if (!isMounted) return;

            const fetchedAdmin = response.data?.data;
            if (fetchedAdmin?.isVerified) {
              if (fetchedAdmin.role) {
                localStorage.setItem('role', fetchedAdmin.role);
              }
              if (fetchedAdmin.username) {
                localStorage.setItem('adminName', fetchedAdmin.username);
              }
              setAdmin({ email, ...fetchedAdmin });
              setIsVerified(true);
              setupTokenRefresh(performTokenRefresh);
            } else {
              clearSession();
            }
          } catch (err) {
            if (!isMounted) return;
            // Clear auth state on non-network / invalid-profile HTTP errors;
            // on network errors keep unverified so routes stay blocked without wiping storage
            if (err?.response) {
              clearSession();
            } else {
              clearTokenRefresh();
              setAdmin(null);
              setIsVerified(false);
              if (import.meta.env.DEV) {
                console.warn('Profile verification failed (network):', err?.message);
              }
            }
          }
        } else {
          if (isMounted) {
            setAdmin(null);
            setIsVerified(false);
          }
        }
      } finally {
        if (isMounted) {
          setIsInitialized(true);
        }
      }
    };

    initializeAuth();
    return () => {
      isMounted = false;
      clearTokenRefresh();
    };
  }, [performTokenRefresh]);

  const login = (adminData) => {
    const safeAdminData = { ...adminData };
    delete safeAdminData.accessToken;
    delete safeAdminData.refreshToken;
    if (safeAdminData?.email) localStorage.setItem('email', safeAdminData.email);
    if (safeAdminData?.role) localStorage.setItem('role', safeAdminData.role);
    if (safeAdminData?.username) localStorage.setItem('adminName', safeAdminData.username);
    localStorage.setItem('isVerified', 'true');
    setAdmin(safeAdminData);
    setIsVerified(true);

    setupTokenRefresh(performTokenRefresh);
  };

  const logout = async () => {
    try {
      const hasSession = Boolean(admin || localStorage.getItem('email'));
      clearTokenRefresh();
      if (hasSession) {
        await adminApi.logout();
      }
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Logout request failed', err?.response || err);
      }
    } finally {
      clearAuthStorage();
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

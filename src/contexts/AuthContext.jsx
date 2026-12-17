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
      if (res.data?.success && res.data?.accessToken) {
        const newAccessToken = res.data.accessToken;
        localStorage.setItem('accessToken', newAccessToken);
        if (res.data.refreshToken) {
          localStorage.setItem('refreshToken', res.data.refreshToken);
        }
        setAdmin((prev) => (prev ? { ...prev, accessToken: newAccessToken } : prev));
        return newAccessToken;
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
        const token = localStorage.getItem('accessToken');
        const email = localStorage.getItem('email');
        const verified = localStorage.getItem('isVerified');

        if (token && email && verified === 'true') {
          // Verify token and authoritative role from backend before marking verified or rendering routes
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
              setAdmin({ accessToken: token, email, ...fetchedAdmin });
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
    if (adminData?.accessToken) localStorage.setItem('accessToken', adminData.accessToken);
    if (adminData?.refreshToken) localStorage.setItem('refreshToken', adminData.refreshToken);
    if (adminData?.email) localStorage.setItem('email', adminData.email);
    if (adminData?.role) localStorage.setItem('role', adminData.role);
    if (adminData?.username) localStorage.setItem('adminName', adminData.username);
    localStorage.setItem('isVerified', 'true');
    setAdmin({ ...adminData });
    setIsVerified(true);

    setupTokenRefresh(performTokenRefresh);
  };

  const logout = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      clearTokenRefresh();
      if (token) {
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

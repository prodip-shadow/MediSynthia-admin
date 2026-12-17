/**
 * Admin Token Manager - Handles automatic token refresh
 * AccessToken expires in 10 minutes
 * RefreshToken expires in 120 days
 */

let refreshTimeout = null;

const TOKEN_EXPIRY_TIME = 10 * 60 * 1000; // 10 minutes in milliseconds
const REFRESH_BEFORE_TIME = 1 * 60 * 1000; // Refresh 1 minute before expiration

export const setupTokenRefresh = (refreshFunction) => {
  // Clear any existing timeout
  if (refreshTimeout) {
    clearTimeout(refreshTimeout);
  }

  // Schedule token refresh 9 minutes after login (1 minute before expiration)
  refreshTimeout = setTimeout(async () => {
    try {
      await refreshFunction();
      setupTokenRefresh(refreshFunction);
    } catch {
      clearTokenRefresh();
    }
  }, TOKEN_EXPIRY_TIME - REFRESH_BEFORE_TIME);
};

export const clearTokenRefresh = () => {
  if (refreshTimeout) {
    clearTimeout(refreshTimeout);
    refreshTimeout = null;
  }
};

export const isTokenExpiringSoon = () => false;

export const getTokenExpiryTime = () => null;

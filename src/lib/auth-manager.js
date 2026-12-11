// Centralized Auth Manager — single login for all backends
// Backend is proxied via ngrok: https://marlon-illuminating-raspingly.ngrok-free.dev

export const CENTRAL_API_BASE = 'https://admin.devdoot.org';

export const BACKEND_CONFIG = {
  school:    { url: CENTRAL_API_BASE, apiPath: '' },
  corporate: { url: CENTRAL_API_BASE, apiPath: '' },
  website:   { url: CENTRAL_API_BASE, apiPath: '' },
};

export const AuthManager = {
  // ---------- Access Token ----------
  setToken: (token) => {
    localStorage.setItem('access_token', token);
  },

  getToken: () => {
    return localStorage.getItem('access_token');
  },

  // ---------- Refresh Token ----------
  setRefreshToken: (token) => {
    localStorage.setItem('refresh_token', token);
  },

  getRefreshToken: () => {
    return localStorage.getItem('refresh_token');
  },

  // ---------- User ----------
  setUser: (user) => {
    localStorage.setItem('auth_user', JSON.stringify(user));
  },

  getUser: () => {
    const user = localStorage.getItem('auth_user');
    return user ? JSON.parse(user) : null;
  },

  // ---------- Auth check ----------
  isAuthenticated: () => {
    return !!localStorage.getItem('access_token');
  },

  // ---------- Clear ----------
  clearAuth: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('auth_user');
    // Legacy keys cleanup
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('user');
    localStorage.removeItem('current_backend');
    // Per-backend legacy keys
    ['school', 'corporate', 'website'].forEach((b) => {
      localStorage.removeItem(`${b}_token`);
      localStorage.removeItem(`${b}_user`);
      localStorage.removeItem(`${b}_role`);
    });
  },
};
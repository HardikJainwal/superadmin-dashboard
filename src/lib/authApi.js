import { AuthManager } from './auth-manager';

const BASE = 'https://admin.devdoot.org';

const baseHeaders = {
  'Content-Type': 'application/json',
};

/**
 * Login with email + password.
 * POST /auth/login
 * Returns { success, data: { accessToken, refreshToken, user } } or { success: false, error }
 */
export const loginWithPassword = async (email, password) => {
  try {
    const res = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: baseHeaders,
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (res.ok) {
      return { success: true, data };
    } else {
      return { success: false, error: data.message || data.error || 'Login failed' };
    }
  } catch (err) {
    return { success: false, error: 'Network error. Please check your connection.' };
  }
};

/**
 * Fetch current user profile.
 * GET /auth/me  (requires Authorization: Bearer <token>)
 */
export const getMe = async () => {
  try {
    const token = AuthManager.getToken();
    const res = await fetch(`${BASE}/auth/me`, {
      method: 'GET',
      headers: {
        ...baseHeaders,
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();

    if (res.ok) {
      return { success: true, data };
    } else {
      return { success: false, error: data.message || 'Failed to fetch user' };
    }
  } catch (err) {
    return { success: false, error: 'Network error.' };
  }
};

/**
 * Refresh the access token.
 * POST /auth/refresh
 */
export const refreshAccessToken = async () => {
  try {
    const refreshToken = AuthManager.getRefreshToken();
    if (!refreshToken) return { success: false, error: 'No refresh token' };

    const res = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: baseHeaders,
      body: JSON.stringify({ refreshToken }),
    });

    const data = await res.json();

    if (res.ok && data.accessToken) {
      AuthManager.setToken(data.accessToken);
      return { success: true, data };
    } else {
      return { success: false, error: data.message || 'Token refresh failed' };
    }
  } catch (err) {
    return { success: false, error: 'Network error.' };
  }
};

/**
 * Logout — invalidates the refresh token server-side.
 * POST /auth/logout
 */
export const logout = async () => {
  try {
    const refreshToken = AuthManager.getRefreshToken();
    if (refreshToken) {
      await fetch(`${BASE}/auth/logout`, {
        method: 'POST',
        headers: baseHeaders,
        body: JSON.stringify({ refreshToken }),
      });
    }
  } catch {
    // Ignore network errors on logout
  } finally {
    AuthManager.clearAuth();
  }
};

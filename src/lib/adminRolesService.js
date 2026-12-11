import { CENTRAL_API_BASE, AuthManager } from './auth-manager';

const BASE = CENTRAL_API_BASE;

const authHeaders = () => ({
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
  Authorization: `Bearer ${AuthManager.getToken() || ''}`,
});

const handleResponse = async (res) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // If the token algorithm mismatch — clear stale token so user re-logins
    if (res.status === 401 && data.error === 'invalid algorithm') {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('access_token');
        window.location.href = '/login';
      }
    }
    throw new Error(data.message || data.error || `HTTP ${res.status}`);
  }
  return data;
};

// ─── ROLES ──────────────────────────────────────────────────────────────────

/** GET /admin/roles — List all roles */
export const listRoles = async () => {
  const res = await fetch(`${BASE}/admin/roles`, {
    method: 'GET',
    headers: authHeaders(),
  });
  return handleResponse(res);
};

/** POST /admin/roles — Create a role */
export const createAdminRole = async ({ name, description, scopes }) => {
  const res = await fetch(`${BASE}/admin/roles`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ name, description, scopes }),
  });
  return handleResponse(res);
};

/** PATCH /admin/roles/:id — Update a role */
export const updateAdminRole = async (roleId, { name, description, scopes }) => {
  const res = await fetch(`${BASE}/admin/roles/${roleId}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ name, description, scopes }),
  });
  return handleResponse(res);
};

/** DELETE /admin/roles/:id — Delete a role */
export const deleteAdminRole = async (roleId) => {
  const res = await fetch(`${BASE}/admin/roles/${roleId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return handleResponse(res);
};

// ─── USERS ──────────────────────────────────────────────────────────────────

/** GET /admin/users — List all users */
export const listAdminUsers = async () => {
  const res = await fetch(`${BASE}/admin/users`, {
    method: 'GET',
    headers: authHeaders(),
  });
  return handleResponse(res);
};

/** PATCH /admin/users/:id/roles — Assign roles to a user */
export const assignAdminUserRoles = async (userId, roles) => {
  const res = await fetch(`${BASE}/admin/users/${userId}/roles`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ roles }),
  });
  return handleResponse(res);
};

/** PATCH /admin/users/:id/active — Toggle user active status */
export const toggleAdminUserActive = async (userId, isActive) => {
  const res = await fetch(`${BASE}/admin/users/${userId}/active`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ isActive }),
  });
  return handleResponse(res);
};

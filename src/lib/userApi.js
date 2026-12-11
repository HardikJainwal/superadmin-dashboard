import { AuthManager } from './auth-manager';

export const BASE_URL = 'http://api.devdoot.org/v1/api';
const ADMIN_API_BASE = `${BASE_URL}/admin`;

function getHeaders(includeJson = true) {
  const token = AuthManager.getToken();
  if (!token) throw new Error('Not authenticated. Please log in.');

  return {
    'Authorization': `Bearer ${token}`,
    'ngrok-skip-browser-warning': 'true',
    ...(includeJson ? { 'Content-Type': 'application/json' } : {}),
  };
}

function apiFetch(url, options = {}, includeJson = true) {
  return fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      ...getHeaders(includeJson),
      ...options.headers,
    },
  });
}

async function parseResponse(res, fallbackMessage) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(data.message || data.error || fallbackMessage);
  }
  return data;
}

/**
 * 1. Fetch all users (admin endpoint).
 * GET /admin/user-info
 */
export async function fetchAdminUsers({
  page = 1,
  limit = 10,
  sortBy = 'createdAt',
  sortOrder = 'DESC',
  search,
  country,
  isActive,
  isVerified,
} = {}) {
  const params = new URLSearchParams({ page, limit });
  if (sortBy) params.set('sortBy', sortBy);
  if (sortOrder) params.set('sortOrder', sortOrder);
  if (search) params.set('search', search);
  if (country) params.set('country', country);
  if (isActive !== undefined) params.set('isActive', String(isActive));
  if (isVerified !== undefined) params.set('isVerified', String(isVerified));

  const url = `${ADMIN_API_BASE}/user-info?${params.toString()}`;
  const res = await apiFetch(url, {
    method: 'GET',
    cache: 'no-store',
  });

  const data = await parseResponse(res, 'Failed to fetch users');
  const payload = data.data ?? data;

  const users =
    (Array.isArray(payload?.users) && payload.users) ||
    (Array.isArray(payload?.docs) && payload.docs) ||
    (Array.isArray(payload?.items) && payload.items) ||
    (Array.isArray(payload) ? payload : []);

  const pagination = payload?.pagination || {
    page: Number(page),
    limit: Number(limit),
    total: payload?.total ?? users.length,
    totalPages: payload?.totalPages ?? Math.max(1, Math.ceil((payload?.total ?? users.length) / Number(limit))),
  };

  return { users, pagination };
}

/**
 * 2. Get user by ID.
 * GET /admin/users/:id
 */
export async function fetchUserById(userId) {
  const url = `${ADMIN_API_BASE}/user-info/${encodeURIComponent(userId)}`;
  const res = await apiFetch(url, {
    method: 'GET',
    cache: 'no-store',
  }, false);

  const data = await parseResponse(res, 'Failed to fetch user');
  const result = data.data ?? data;
  return result?.user || result;
}

/**
 * 3. Update user information.
 * PUT /admin/users/:id
 * Sends only the fields supported by the updateUser service:
 * firstName, lastName, email, phone.
 */
export async function updateUser(userId, { firstName, lastName, email, phone }) {
  const payload = {};
  if (firstName !== undefined) payload.firstName = firstName;
  if (lastName !== undefined) payload.lastName = lastName;
  if (email !== undefined) payload.email = email;
  if (phone !== undefined) payload.phone = phone;

  const url = `${ADMIN_API_BASE}/user-info/${encodeURIComponent(userId)}`;
  const res = await apiFetch(url, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

  const data = await parseResponse(res, 'Failed to update user');
  const result = data.data ?? data;
  return result?.user || result;
}

/**
 * 4. Activate user.
 * PATCH /admin/users/:id/activate
 */
export async function activateUser(userId) {
  const url = `${ADMIN_API_BASE}/user-info/${encodeURIComponent(userId)}/activate`;
  const res = await apiFetch(url, { method: 'PATCH' }, false);
  return parseResponse(res, 'Failed to activate user');
}

/**
 * 5. Deactivate user.
 * PATCH /admin/users/:id/deactivate
 */
export async function deactivateUser(userId) {
  const url = `${ADMIN_API_BASE}/user-info/${encodeURIComponent(userId)}/deactivate`;
  const res = await apiFetch(url, { method: 'PATCH' }, false);
  return parseResponse(res, 'Failed to deactivate user');
}

/**
 * 6. Verify user.
 * PATCH /admin/users/:id/verify
 */
export async function verifyUser(userId) {
  const url = `${ADMIN_API_BASE}/user-info/${encodeURIComponent(userId)}/verify`;
  const res = await apiFetch(url, { method: 'PATCH' }, false);
  return parseResponse(res, 'Failed to verify user');
}

/**
 * 7. Remove user verification.
 * PATCH /admin/users/:id/unverify
 */
export async function unverifyUser(userId) {
  const url = `${ADMIN_API_BASE}/user-info/${encodeURIComponent(userId)}/unverify`;
  const res = await apiFetch(url, { method: 'PATCH' }, false);
  return parseResponse(res, 'Failed to remove user verification');
}

/**
 * 8. Delete user.
 * DELETE /admin/users/:id
 */
export async function deleteUser(userId) {
  const url = `${ADMIN_API_BASE}/user-info/${encodeURIComponent(userId)}`;
  const res = await apiFetch(url, { method: 'DELETE' }, false);
  return parseResponse(res, 'Failed to delete user');
}

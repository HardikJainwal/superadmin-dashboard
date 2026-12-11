import { AuthManager } from '@/lib/auth-manager';

const QUERIES_API_BASE = 'http://api.devdoot.org';

const QUERIES_ENDPOINT = `${QUERIES_API_BASE}/v1/api/admin/support`;

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${AuthManager.getToken()}`,
});

const request = async (url, options = {}) => {
  const res = await fetch(url, { ...options, headers: authHeaders() });
  let body = null;
  try {
    body = await res.json();
  } catch {
    // non-JSON response
  }
  if (!res.ok) {
    throw new Error(body?.message || `Request failed (${res.status})`);
  }
  return body;
};

// Response shape: { success, message, data: { data: [...], pagination: {...} } }
const normalizeResponse = (body) => {
  const inner = body?.data;
  const items = Array.isArray(inner?.data) ? inner.data : Array.isArray(inner) ? inner : [];
  const pagination = inner?.pagination || {
    total: items.length,
    page: 1,
    limit: items.length,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };
  return { items, pagination };
};

export const QueryService = {
  /**
   * params: { page, limit, search, sortBy, sortOrder, name, email, subject, message, phone }
   * sortBy: createdAt | updatedAt | name | email
   * sortOrder: asc | desc
   */
  getAll: async (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') qs.set(key, String(value));
    });
    const body = await request(`${QUERIES_ENDPOINT}?${qs.toString()}`);
    return normalizeResponse(body);
  },
};
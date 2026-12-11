import { AuthManager } from './auth-manager';

const ADMIN_API_BASE = 'https://api.devdoot.org/v1/api/admin';

async function parseResponse(res, fallbackMessage) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(data.message || data.error || fallbackMessage);
  }
  return data;
}

function getAuthHeaders(includeJson = true) {
  const token = AuthManager.getToken();
  if (!token) throw new Error('Not authenticated. Please log in.');
  return {
    'Authorization': `Bearer ${token}`,
    ...(includeJson ? { 'Content-Type': 'application/json' } : {}),
  };
}

/**
 * Fetch all coaches (admin endpoint).
 * Uses the Bearer token stored by AuthManager.
 *
 * @param {object} params
 * @param {number}  [params.page=1]             - Page number
 * @param {number}  [params.limit=10]           - Items per page
 * @param {string}  [params.sortBy='createdAt'] - Sort field e.g. 'createdAt'
 * @param {string}  [params.sortOrder='DESC']   - 'ASC' | 'DESC'
 * @param {string}  [params.search]             - Search query (name / email)
 * @param {string}  [params.country]            - Country code filter e.g. 'IN'
 * @param {boolean} [params.isActive]           - Filter by active status
 * @param {boolean} [params.isVerified]         - Filter by verified status
 * @returns {Promise<{ coaches: Array, pagination: object }>}
 */
export async function fetchAdminCoaches({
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
  if (sortBy)                      params.set('sortBy', sortBy);
  if (sortOrder)                   params.set('sortOrder', sortOrder);
  if (search)                      params.set('search', search);
  if (country)                     params.set('country', country);
  if (isActive   !== undefined)    params.set('isActive', String(isActive));
  if (isVerified !== undefined)    params.set('isVerified', String(isVerified));

  const url = `${ADMIN_API_BASE}/coach-info?${params.toString()}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: getAuthHeaders(true),
    cache: 'no-store',
  });

  const data = await parseResponse(res, 'Failed to fetch coaches');
  return data.data; // { coaches: [...], pagination: { page, limit, total, totalPages } }
}

/**
 * Fetch a single coach by ID (admin endpoint).
 *
 * @param {string} coachId - The coach's _id
 * @returns {Promise<object>} Coach object
 */
export async function fetchCoachById(coachId) {
  const token = AuthManager.getToken();
  if (!token) throw new Error('Not authenticated. Please log in.');

  const params = new URLSearchParams({ coachId });
  const url = `${ADMIN_API_BASE}/coach-info?${params.toString()}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch coach');
  }

  // Backend may return { coaches: [coach] } or { coach: {...} }
  const result = data.data;
  return result.coach || (Array.isArray(result.coaches) ? result.coaches[0] : null);
}

/**
 * Update coach information.
 * PUT /admin/coach-info/:coachId
 */
export async function updateCoach(coachId, { firstName, lastName, email, phone }) {
  const payload = {};
  if (firstName !== undefined) payload.firstName = firstName;
  if (lastName  !== undefined) payload.lastName  = lastName;
  if (email     !== undefined) payload.email     = email;
  if (phone     !== undefined) payload.phone     = phone;

  const url = `${ADMIN_API_BASE}/coach-info/${encodeURIComponent(coachId)}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: getAuthHeaders(true),
    body: JSON.stringify(payload),
  });

  const data = await parseResponse(res, 'Failed to update coach');
  const result = data.data ?? data;
  return result?.coach || result;
}

/**
 * Activate coach account.
 * PATCH /admin/coach-info/activate/:coachId
 */
export async function activateCoach(coachId) {
  const url = `${ADMIN_API_BASE}/coach-info/activate/${encodeURIComponent(coachId)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getAuthHeaders(false),
  });
  return parseResponse(res, 'Failed to activate coach');
}

/**
 * Deactivate coach account.
 * PATCH /admin/coach-info/deactivate/:coachId
 */
export async function deactivateCoach(coachId) {
  const url = `${ADMIN_API_BASE}/coach-info/deactivate/${encodeURIComponent(coachId)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getAuthHeaders(false),
  });
  return parseResponse(res, 'Failed to deactivate coach');
}

/**
 * Verify coach.
 * PATCH /admin/coach-info/verify/:coachId
 */
export async function verifyCoach(coachId) {
  const url = `${ADMIN_API_BASE}/coach-info/verify/${encodeURIComponent(coachId)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getAuthHeaders(false),
  });
  return parseResponse(res, 'Failed to verify coach');
}

/**
 * Remove coach verification.
 * PATCH /admin/coach-info/unverify/:coachId
 */
export async function unverifyCoach(coachId) {
  const url = `${ADMIN_API_BASE}/coach-info/unverify/${encodeURIComponent(coachId)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: getAuthHeaders(false),
  });
  return parseResponse(res, 'Failed to remove coach verification');
}

/**
 * Delete coach.
 * DELETE /admin/coach-info/:id
 */
export async function deleteCoach(coachId) {
  const url = `${ADMIN_API_BASE}/coach-info/${encodeURIComponent(coachId)}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: getAuthHeaders(false),
  });
  return parseResponse(res, 'Failed to delete coach');
}




/**
 * Calculate profile completeness score for a coach (0–100).
 * Fields checked: firstName, lastName, email, bio, profilePhoto,
 * specialization, languages, experienceYear, certificate, introVideo,
 * pricePerSession, what_do, why_work
 */
export function calcProfileCompleteness(coach) {
  const checks = [
    { key: 'firstName',       weight: 8,  pass: !!coach.firstName },
    { key: 'lastName',        weight: 7,  pass: !!coach.lastName },
    { key: 'email',           weight: 8,  pass: !!coach.email },
    { key: 'bio',             weight: 10, pass: !!coach.bio },
    { key: 'profilePhoto',    weight: 10, pass: !!(coach.profilePhoto?.imageUrl || typeof coach.profilePhoto === 'string') },
    { key: 'specialization',  weight: 10, pass: Array.isArray(coach.specialization) && coach.specialization.length > 0 },
    { key: 'languages',       weight: 7,  pass: Array.isArray(coach.languages) && coach.languages.length > 0 },
    { key: 'experienceYear',  weight: 7,  pass: coach.experienceYear != null && coach.experienceYear > 0 },
    { key: 'certificate',     weight: 10, pass: Array.isArray(coach.certificate) && coach.certificate.length > 0 },
    { key: 'introVideo',      weight: 8,  pass: !!(coach.introVideo?.url) },
    { key: 'pricePerSession', weight: 8,  pass: !!(coach.pricePerSession?.INR?.amount || coach.pricePerSession?.USD?.amount) },
    { key: 'what_do',         weight: 4,  pass: !!coach.what_do },
    { key: 'why_work',        weight: 3,  pass: !!coach.why_work }, 
  ];


  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  const scored = checks.reduce((sum, c) => sum + (c.pass ? c.weight : 0), 0);

  return {
    score: Math.round((scored / total) * 100),
    checks,
  };
}

// Updated endpoints as provided by backend team:
// GET    /admin/humanova/events?schoolId=:id
// POST   /admin/humanova/events
// PATCH  /admin/humanova/events/:id
// DELETE /admin/humanova/events/:id

const EVENT_API_BASE = '/api/proxy/admin/humanova';

const getAuthToken = () => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('access_token') || '';
};

const getNgrokHeaders = (token, extra = {}) => ({
  'Authorization': `Bearer ${token}`,
  'ngrok-skip-browser-warning': 'true',
  ...extra,
});

const handleErrorResponse = async (response, fallbackMsg) => {
  const errorData = await response.json().catch(() => ({}));
  const errMsg =
    errorData.message ||
    errorData.error ||
    errorData.msg ||
    (typeof errorData.details === 'string' ? errorData.details : null) ||
    `${fallbackMsg} (${response.status})`;
  throw new Error(errMsg);
};

// POST /admin/humanova/events
// schoolId must be appended to formData by the caller (page.js passes the selected school)
export const createEvent = async (formData) => {
  const token = getAuthToken();

  const response = await fetch(`${EVENT_API_BASE}/events`, {
    method: 'POST',
    headers: getNgrokHeaders(token),
    body: formData,
  });

  if (!response.ok) {
    await handleErrorResponse(response, 'Failed to create event');
  }

  return response.json();
};

// GET /admin/humanova/events?schoolId=:id
export const getEvents = async (schoolId) => {
  const token = getAuthToken();

  let url = `${EVENT_API_BASE}/events`;
  if (schoolId) {
    url += `?schoolId=${schoolId}`;
  }

  const response = await fetch(url, {
    method: 'GET',
    headers: getNgrokHeaders(token, { 'Content-Type': 'application/json' }),
  });

  if (!response.ok) {
    await handleErrorResponse(response, 'Failed to fetch events');
  }

  return response.json();
};

// PATCH /admin/humanova/events/:id
export const updateEvent = async (eventId, formData) => {
  const token = getAuthToken();

  const response = await fetch(`${EVENT_API_BASE}/events/${eventId}`, {
    method: 'PATCH',
    headers: getNgrokHeaders(token),
    body: formData,
  });

  if (!response.ok) {
    await handleErrorResponse(response, 'Failed to update event');
  }

  return response.json();
};

// DELETE /admin/humanova/events/:id
export const deleteEvent = async (eventId) => {
  const token = getAuthToken();

  const response = await fetch(`${EVENT_API_BASE}/events/${eventId}`, {
    method: 'DELETE',
    headers: getNgrokHeaders(token, { 'Content-Type': 'application/json' }),
  });

  if (!response.ok) {
    await handleErrorResponse(response, 'Failed to delete event');
  }

  return response.json();
};

export const EventService = {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
};

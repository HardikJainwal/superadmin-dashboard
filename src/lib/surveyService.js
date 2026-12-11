const API_BASE_URL = 'https://admin.devdoot.org/admin/humanova';

const getAuthToken = () => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('access_token') || '';
};

const getHeaders = () => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    'ngrok-skip-browser-warning': 'true',
  };
};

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

export const createSurvey = async (surveyData) => {
  const response = await fetch(`${API_BASE_URL}/admin/surveys`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(surveyData),
  });

  if (!response.ok) {
    await handleErrorResponse(response, 'Failed to create survey');
  }

  return response.json();
};

export const getSurveys = async (page = 1, limit = 20) => {
  const response = await fetch(`${API_BASE_URL}/admin/surveys?page=${page}&limit=${limit}`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    await handleErrorResponse(response, 'Failed to fetch surveys');
  }

  return response.json();
};

export const getSurvey = async (surveyId) => {
  const response = await fetch(`${API_BASE_URL}/admin/surveys/${surveyId}`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    await handleErrorResponse(response, 'Failed to fetch survey details');
  }

  return response.json();
};

export const updateSurvey = async (surveyId, surveyData) => {
  const response = await fetch(`${API_BASE_URL}/admin/surveys/${surveyId}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(surveyData),
  });

  if (!response.ok) {
    await handleErrorResponse(response, 'Failed to update survey');
  }

  return response.json();
};

export const deleteSurvey = async (surveyId) => {
  const response = await fetch(`${API_BASE_URL}/admin/surveys/${surveyId}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });

  if (!response.ok) {
    await handleErrorResponse(response, 'Failed to delete survey');
  }

  return response.json();
};

export const SurveyService = {
  createSurvey,
  getSurveys,
  getSurvey,
  updateSurvey,
  deleteSurvey,
};

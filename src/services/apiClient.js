import { API_CONFIG } from './apiConfig';

const TOKEN_STORAGE_KEY = 'khetsaarthi_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export class ApiError extends Error {
  constructor(message, status = 500, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

export async function apiRequest(endpoint, { method = 'GET', body, isFormData = false, token } = {}) {
  const authToken = token ?? getStoredToken();
  const headers = {};

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const targetUrl = `${API_CONFIG.baseUrl}${endpoint}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  let response;
  try {
    response = await fetch(targetUrl, {
      method,
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError(
        'Backend API request timed out after 15 seconds. Verify the Express server is healthy on port 5000.',
        0,
        true
      );
    }
    const detail = err?.message ? ` (${err.message})` : '';
    throw new ApiError(
      `Unable to reach the backend API server at ${API_CONFIG.baseUrl}. Verify the Express server is running on port 5000.${detail}`,
      0,
      true
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || (payload && payload.success === false)) {
    const message = payload?.message || `Request failed with status ${response.status}`;
    if (response.status === 401 && authToken) {
      setStoredToken(null);
    }
    throw new ApiError(message, response.status, false);
  }

  return payload;
}

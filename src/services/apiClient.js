import { API_CONFIG } from './apiConfig';
import { userSafeMessage } from './errorMessages';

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
      console.error('[API] Request timed out:', targetUrl);
      throw new ApiError(
        'The server is taking too long to respond. Please try again.',
        0,
        true
      );
    }
    console.error('[API] Network request failed:', targetUrl, err);
    throw new ApiError(
      'Unable to connect to the server. Please check your connection and try again.',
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
    // Second line of defence: even if a technical string slips past the server,
    // it must not reach a screen.
    const message = userSafeMessage(
      payload?.message,
      'Something went wrong. Please try again.'
    );
    if (response.status === 401 && authToken) {
      setStoredToken(null);
    }
    throw new ApiError(message, response.status, false);
  }

  return payload;
}

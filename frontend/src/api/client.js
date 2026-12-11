// API Client: wraps fetch, handles auth tokens, refreshes on 401, throws errors properly

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

// Global state for refresh token to avoid race conditions
let refreshInProgress = null;

/**
 * Unwrap API response: { success, data, message, errors }
 * On success: resolve with data
 * On failure: throw Error with .status, .message, .errors
 */
function unwrapResponse(json, status) {
  if (json.success) {
    return json.data;
  }
  const error = new Error(json.message || 'API Error');
  error.status = status;
  error.message = json.message;
  error.errors = json.errors;
  throw error;
}

/**
 * Core fetch wrapper
 * @param {string} endpoint - path without /api/v1 (e.g., '/auth/me')
 * @param {object} options - { method, body, formData }
 * @returns {Promise<data>}
 */
export async function fetchApi(endpoint, options = {}) {
  const { method = 'GET', body, formData } = options;
  const url = `${API_URL}${endpoint}`;
  const accessToken = localStorage.getItem('zbe_access');

  const headers = new Headers();
  
  // Attach auth if available
  if (accessToken) {
    headers.append('Authorization', `Bearer ${accessToken}`);
  }

  let fetchBody;
  
  // Handle FormData (don't set Content-Type, let fetch add boundary)
  if (formData) {
    fetchBody = formData;
    // Don't set Content-Type - browser will set it with boundary
  } else if (body) {
    headers.append('Content-Type', 'application/json');
    fetchBody = JSON.stringify(body);
  }

  const response = await fetch(url, {
    method,
    headers,
    body: fetchBody,
    credentials: 'include',
  });

  const json = await response.json();

  // 401: Try refresh once
  if (response.status === 401 && accessToken) {
    // Check if this is a refresh attempt (avoid infinite loop)
    if (endpoint === '/auth/refresh') {
      // Already tried refresh, fail
      clearAuthTokens();
      window.location.href = window.location.pathname.startsWith('/admin') ? '/admin/login' : '/';
      throw new Error('Session expired');
    }

    // Try to refresh token (single in-flight)
    if (!refreshInProgress) {
      refreshInProgress = refreshAccessToken();
    }

    try {
      await refreshInProgress;
      // Retry original request with new token
      refreshInProgress = null;
      return fetchApi(endpoint, options);
    } catch (err) {
      refreshInProgress = null;
      clearAuthTokens();
      window.location.href = window.location.pathname.startsWith('/admin') ? '/admin/login' : '/';
      throw err;
    }
  }

  // Other errors
  if (response.status >= 400) {
    unwrapResponse(json, response.status);
  }

  return unwrapResponse(json, response.status);
}

/**
 * Refresh access token using refresh token
 */
async function refreshAccessToken() {
  const refreshToken = localStorage.getItem('zbe_refresh');
  if (!refreshToken) {
    throw new Error('No refresh token');
  }

  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    credentials: 'include',
  });

  const json = await response.json();

  if (!json.success) {
    clearAuthTokens();
    throw new Error(json.message || 'Refresh failed');
  }

  // Save new tokens
  localStorage.setItem('zbe_access', json.data.accessToken);
  localStorage.setItem('zbe_refresh', json.data.refreshToken);
}

/**
 * Clear auth tokens and localStorage
 */
export function clearAuthTokens() {
  localStorage.removeItem('zbe_access');
  localStorage.removeItem('zbe_refresh');
  localStorage.removeItem('zbe_login_token');
}

/**
 * Save auth tokens to localStorage
 */
export function saveAuthTokens(accessToken, refreshToken) {
  localStorage.setItem('zbe_access', accessToken);
  localStorage.setItem('zbe_refresh', refreshToken);
}

/**
 * Save login token (for role selection)
 */
export function saveLoginToken(loginToken) {
  localStorage.setItem('zbe_login_token', loginToken);
}

/**
 * Get login token
 */
export function getLoginToken() {
  return localStorage.getItem('zbe_login_token');
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated() {
  return !!localStorage.getItem('zbe_access');
}

/**
 * Get access token
 */
export function getAccessToken() {
  return localStorage.getItem('zbe_access');
}

/**
 * Fetch an authenticated file URL as a Blob object URL (for img/iframe/download).
 * Caller should revoke the returned blob URL when done.
 */
export async function fetchAuthorizedFileUrl(fileUrl) {
  if (!fileUrl) return '';
  if (fileUrl.startsWith('blob:') || fileUrl.startsWith('data:')) return fileUrl;

  const token = getAccessToken();
  let res = await fetch(fileUrl, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });

  if (res.status === 401 && token) {
    if (!refreshInProgress) {
      refreshInProgress = refreshAccessToken();
    }
    try {
      await refreshInProgress;
      refreshInProgress = null;
      const newToken = getAccessToken();
      res = await fetch(fileUrl, {
        headers: newToken ? { Authorization: `Bearer ${newToken}` } : {},
        credentials: 'include',
      });
    } catch {
      refreshInProgress = null;
      throw new Error('Session expired');
    }
  }

  if (!res.ok) {
    throw new Error(`Failed to load file (${res.status})`);
  }

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

/**
 * Download an authorized file via fetch + Bearer token
 */
export async function downloadAuthorizedFile(endpointOrUrl, filename = 'download') {
  const url = endpointOrUrl.startsWith('http')
    ? endpointOrUrl
    : `${API_URL}${endpointOrUrl.startsWith('/') ? endpointOrUrl : `/${endpointOrUrl}`}`;
  const blobUrl = await fetchAuthorizedFileUrl(url);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
}

/**
 * Upload FormData to an API endpoint
 */
export async function uploadFormData(endpoint, formData, method = 'POST') {
  return fetchApi(endpoint, { method, formData });
}

// Auth API helpers: wraps fetchApi with specific endpoints
import { fetchApi, saveAuthTokens, saveLoginToken, getLoginToken } from './client.js';

/**
 * Send OTP to phone number
 * POST /auth/send-otp
 * @param {string} phone - 10-digit phone number
 * @returns {Promise<{ resendInSeconds }>}
 */
export async function sendOtp(phone) {
  const data = await fetchApi('/auth/send-otp', {
    method: 'POST',
    body: { phone },
  });
  return data;
}

/**
 * Verify OTP code
 * POST /auth/verify-otp
 * @param {string} phone - 10-digit phone number
 * @param {string} otp - OTP code
 * @returns {Promise<{ loginToken, isNewUser, roles }>}
 */
export async function verifyOtp(phone, otp) {
  const data = await fetchApi('/auth/verify-otp', {
    method: 'POST',
    body: { phone, otp },
  });
  // Save login token for next step
  saveLoginToken(data.loginToken);
  return data;
}

/**
 * Login with Google access token
 * POST /auth/google
 * @param {string} accessToken - Google OAuth access token
 * @returns {Promise<{ loginToken, isNewUser, roles }>}
 */
export async function googleLogin(accessToken) {
  const data = await fetchApi('/auth/google', {
    method: 'POST',
    body: { accessToken },
  });
  saveLoginToken(data.loginToken);
  return data;
}

/**
 * Select role and get access token
 * POST /auth/select-role
 * @param {string} role - 'customer' or 'vendor'
 * @returns {Promise<{ accessToken, refreshToken, user, activeRole, nextStep }>}
 */
export async function selectRole(role) {
  // This endpoint uses loginToken from /verify-otp
  // We need to override the fetch to use loginToken instead of accessToken
  const loginToken = getLoginToken();
  if (!loginToken) {
    throw new Error('Login token not found');
  }

  const url = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  const response = await fetch(`${url}/auth/select-role`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${loginToken}`,
    },
    body: JSON.stringify({ role }),
    credentials: 'include',
  });

  const json = await response.json();

  if (!json.success) {
    const error = new Error(json.message || 'Role selection failed');
    error.status = response.status;
    error.message = json.message;
    error.errors = json.errors;
    throw error;
  }

  // Save tokens
  saveAuthTokens(json.data.accessToken, json.data.refreshToken);

  return json.data;
}

/**
 * Get current user info
 * GET /auth/me
 * @returns {Promise<{ user, roles, activeRole }>}
 */
export async function getMe() {
  const data = await fetchApi('/auth/me', {
    method: 'GET',
  });
  return data;
}

/**
 * Logout (revoke session)
 * POST /auth/logout
 * @returns {Promise<null>}
 */
export async function logout() {
  await fetchApi('/auth/logout', {
    method: 'POST',
  });
  // Clear tokens
  localStorage.removeItem('zbe_access');
  localStorage.removeItem('zbe_refresh');
  localStorage.removeItem('zbe_login_token');
}

/**
 * Switch role (if user has multiple roles)
 * POST /auth/switch-role
 * @param {string} role - role to switch to
 * @returns {Promise<{ accessToken, activeRole }>}
 */
export async function switchRole(role) {
  const data = await fetchApi('/auth/switch-role', {
    method: 'POST',
    body: { role },
  });
  // Save new access token
  localStorage.setItem('zbe_access', data.accessToken);
  return data;
}

// Auth API helpers: wraps fetchApi with specific endpoints
import { fetchApi, saveAuthTokens, saveLoginToken, getLoginToken } from './client.js';

/**
 * Send OTP to phone number or email address
 * POST /auth/send-otp
 * @param {string|{ phone?: string, email?: string }} target
 * @returns {Promise<{ resendInSeconds }>}
 */
export async function sendOtp(target) {
  const body = typeof target === 'string' ? { phone: target } : target;
  const data = await fetchApi('/auth/send-otp', {
    method: 'POST',
    body,
  });
  return data;
}

/**
 * Verify OTP code
 * POST /auth/verify-otp
 * @param {string|{ phone?: string, email?: string, otp: string, registerEmail?: string, registerPhone?: string }} payload
 * @param {string} [otpArg]
 * @returns {Promise<{ loginToken, isNewUser, roles }>}
 */
export async function verifyOtp(payload, otpArg) {
  const body = typeof payload === 'string' ? { phone: payload, otp: otpArg } : payload;
  const data = await fetchApi('/auth/verify-otp', {
    method: 'POST',
    body,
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

/**
 * Register with mobile number, email, and password
 * POST /auth/register
 */
export async function registerUser({ phone, email, password, fullName }) {
  return fetchApi('/auth/register', {
    method: 'POST',
    body: { phone, email, password, fullName },
  });
}

/**
 * Login with registered credentials (email or phone + password)
 * POST /auth/login
 */
export async function loginWithPassword({ identifier, password }) {
  const data = await fetchApi('/auth/login', {
    method: 'POST',
    body: { identifier, password },
  });
  saveLoginToken(data.loginToken);
  return data;
}

/**
 * Request password reset OTP
 * POST /auth/forgot-password
 */
export async function forgotPassword(identifier) {
  return fetchApi('/auth/forgot-password', {
    method: 'POST',
    body: { identifier },
  });
}

/**
 * Reset password with OTP
 * POST /auth/reset-password
 */
export async function resetPassword({ identifier, otp, newPassword }) {
  return fetchApi('/auth/reset-password', {
    method: 'POST',
    body: { identifier, otp, newPassword },
  });
}

/**
 * Change password for logged-in user
 * POST /auth/change-password
 */
export async function changePassword({ currentPassword, newPassword }) {
  return fetchApi('/auth/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  });
}

/**
 * Deactivate or delete logged-in user's account
 * POST /auth/deactivate-account
 */
export async function deactivateAccount(action = 'deactivate') {
  return fetchApi('/auth/deactivate-account', {
    method: 'POST',
    body: { action },
  });
}

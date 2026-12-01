/**
 * ZeroBills Solar API Client Service
 * Centralized API communication layer with token management and comprehensive endpoints.
 */

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5174/api';

/* ==========================================================================
   Token & Local Storage Storage Helpers
   ========================================================================== */

export const tokenStorage = {
  getToken: () => localStorage.getItem('auth_token'),
  setToken: (token) => localStorage.setItem('auth_token', token),
  removeToken: () => localStorage.removeItem('auth_token'),
  getUser: () => {
    try {
      const user = localStorage.getItem('user');
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },
  setUser: (user) => localStorage.setItem('user', JSON.stringify(user)),
  removeUser: () => localStorage.removeItem('user'),
  isAuthenticated: () => Boolean(localStorage.getItem('auth_token')),
  clearSession: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    localStorage.removeItem('selectedRole');
    localStorage.removeItem('selectedProfileType');
    localStorage.removeItem('selectedVendorRole');
    localStorage.removeItem('userType');
  }
};

/* ==========================================================================
   Core HTTP Fetch Wrapper
   ========================================================================== */

/**
 * Perform an authenticated HTTP request with JSON parsing and standardized errors.
 * @param {string} endpoint - API path (e.g. '/auth/login')
 * @param {RequestInit} [options={}] - Fetch configuration options
 * @returns {Promise<any>}
 */
export async function apiRequest(endpoint, options = {}) {
  const token = tokenStorage.getToken();

  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(!isFormData && { 'Content-Type': 'application/json' }),
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  try {
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers,
    });

    let data;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = { message: await response.text() };
    }

    if (!response.ok) {
      const errorMessage = data?.message || `HTTP ${response.status}: Request failed`;
      const error = new Error(errorMessage);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    return data;
  } catch (error) {
    console.error(`API Error [${options.method || 'GET'} ${endpoint}]:`, error.message);
    throw error;
  }
}

/* ==========================================================================
   1. Authentication APIs (/api/auth)
   ========================================================================== */

export const authApi = {
  /**
   * Request OTP code via SMS or Email
   * @param {string} [phoneNumber] - 10-digit phone number
   * @param {string} [email] - User email address
   * @param {'login'|'registration'|'reset_password'} [purpose='login']
   */
  requestOtp: async (phoneNumber, email = null, purpose = 'login') => {
    return apiRequest('/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber, email, purpose }),
    });
  },

  /**
   * Verify OTP and log in / auto-register the user
   * @param {string} [phoneNumber] - 10-digit phone number
   * @param {string} [email] - User email address
   * @param {string} otpCode - 4-digit OTP
   * @param {'customer'|'vendor'|'admin'} [role='customer']
   * @param {'individual'|'company'} [profileType='individual']
   */
  verifyOtp: async (phoneNumber, email, otpCode, role = 'customer', profileType = 'individual') => {
    const res = await apiRequest('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber, email, otpCode, role, profileType }),
    });

    if (res?.data?.token) {
      tokenStorage.setToken(res.data.token);
      if (res.data.user) {
        tokenStorage.setUser(res.data.user);
      }
    }
    return res;
  },

  /**
   * Standard login with email or phone + password
   * @param {string} identifier - Email or phone number
   * @param {string} password - User password
   */
  login: async (identifier, password) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });

    if (res?.data?.token) {
      tokenStorage.setToken(res.data.token);
      if (res.data.user) {
        tokenStorage.setUser(res.data.user);
      }
    }
    return res;
  },

  /**
   * Standard register with email/phone and password
   * @param {Object} userData - { email, phoneNumber, password, role, profileType, fullName }
   */
  register: async (userData) => {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    if (res?.data?.token) {
      tokenStorage.setToken(res.data.token);
      if (res.data.user) {
        tokenStorage.setUser(res.data.user);
      }
    }
    return res;
  },

  /**
   * Fetch current authenticated user profile
   */
  getMe: async () => {
    return apiRequest('/auth/me', {
      method: 'GET',
    });
  },

  /**
   * Log out current session
   */
  logout: async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      tokenStorage.clearSession();
    }
  },
};

/* ==========================================================================
   2. User & Profile APIs (/api/users)
   ========================================================================== */

export const userApi = {
  /**
   * Update User Profile Information
   * @param {Object} profileData - { full_name, company_name, contact_person, gst_number, pan_number, address, city, state, pincode, avatar_url, role, profile_type, email }
   */
  updateProfile: async (profileData) => {
    const res = await apiRequest('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });

    // Keep locally cached user updated
    if (res?.data?.user) {
      const existingUser = tokenStorage.getUser() || {};
      tokenStorage.setUser({ ...existingUser, ...res.data.user });
    }
    return res;
  },

  /**
   * Update User Role (e.g., customer, vendor)
   * @param {'customer'|'vendor'} role
   */
  updateRole: async (role) => {
    return userApi.updateProfile({ role });
  },

  /**
   * Update User Profile Type (e.g., individual, company)
   * @param {'individual'|'company'} profile_type
   */
  updateProfileType: async (profile_type) => {
    return userApi.updateProfile({ profile_type });
  },

  /**
   * Save or Update User Bank Account Details
   * @param {Object} bankData - { bankAccountNumber, accountHolderName, ifscCode, bankName, branchName }
   */
  saveBankAccount: async (bankData) => {
    return apiRequest('/users/bank-account', {
      method: 'POST',
      body: JSON.stringify(bankData),
    });
  },

  /**
   * Retrieve User Bank Account Details
   */
  getBankAccount: async () => {
    return apiRequest('/users/bank-account', {
      method: 'GET',
    });
  },

  /**
   * Submit KYC & Document Information
   * @param {Object} kycData - { gst_number, pan_number, avatar_url, certifications, work_photos }
   */
  saveKyc: async (kycData) => {
    return apiRequest('/users/kyc', {
      method: 'POST',
      body: JSON.stringify(kycData),
    });
  },
};

/* ==========================================================================
   3. Requirement APIs (/api/requirements)
   ========================================================================== */

export const requirementApi = {
  /**
   * Post a new project requirement
   * @param {Object} reqData - { projectTitle, propertyType, solutionType, capacity, capacityKnown, location, additionalNotes, sitePhotos }
   */
  createRequirement: async (reqData) => {
    return apiRequest('/requirements', {
      method: 'POST',
      body: JSON.stringify(reqData),
    });
  },

  /**
   * Get all customer requirements posted by user
   */
  getMyRequirements: async () => {
    return apiRequest('/requirements', {
      method: 'GET',
    });
  },
};

/* ==========================================================================
   4. System & Health Check APIs (/api/health)
   ========================================================================== */

export const systemApi = {
  /**
   * Verify server status and health
   */
  checkHealth: async () => {
    return apiRequest('/health', {
      method: 'GET',
    });
  },
};

/* ==========================================================================
   Default Export
   ========================================================================== */

const api = {
  auth: authApi,
  user: userApi,
  requirement: requirementApi,
  system: systemApi,
  tokenStorage,
  apiRequest,
  API_BASE_URL,
};

export default api;

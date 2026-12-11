// Customer API client
import { fetchApi } from './client.js';

/**
 * Profile Management
 */

export const setProfileType = async (accountType) => {
  return await fetchApi('/customer/profile/type', {
    method: 'PUT',
    body: { accountType },
  });
};

export const updateProfile = async (profileData) => {
  return await fetchApi('/customer/profile', {
    method: 'PUT',
    body: profileData,
  });
};

export const getProfile = async () => {
  return await fetchApi('/customer/profile');
};

export const uploadAvatar = async (file) => {
  const formData = new FormData();
  formData.append('avatar', file);

  return await fetchApi('/customer/profile/avatar', {
    method: 'POST',
    formData,
  });
};

/**
 * Email & Phone
 */

export const changeEmail = async (email) => {
  return await fetchApi('/customer/profile/email', {
    method: 'PATCH',
    body: { email },
  });
};

export const changePhone = async (newPhone) => {
  return await fetchApi('/customer/profile/phone', {
    method: 'PATCH',
    body: { newPhone },
  });
};

export const confirmPhoneChange = async (newPhone, otp) => {
  return await fetchApi('/customer/profile/phone/confirm', {
    method: 'POST',
    body: { newPhone, otp },
  });
};

/**
 * Addresses
 */

export const createAddress = async (addressData) => {
  return await fetchApi('/customer/addresses', {
    method: 'POST',
    body: addressData,
  });
};

export const listAddresses = async () => {
  return await fetchApi('/customer/addresses');
};

export const updateAddress = async (id, addressData) => {
  return await fetchApi(`/customer/addresses/${id}`, {
    method: 'PUT',
    body: addressData,
  });
};

export const deleteAddress = async (id) => {
  return await fetchApi(`/customer/addresses/${id}`, {
    method: 'DELETE',
  });
};

/**
 * Notification Preferences
 */

export const getNotificationPreferences = async () => {
  return await fetchApi('/customer/notification-preferences');
};

export const updateNotificationPreferences = async (eventGroup, preferences) => {
  return await fetchApi('/customer/notification-preferences', {
    method: 'PUT',
    body: { eventGroup, ...preferences },
  });
};

/**
 * Language
 */

export const setLanguage = async (language) => {
  return await fetchApi('/customer/language', {
    method: 'PUT',
    body: { language },
  });
};

/**
 * Account
 */

export const deactivateAccount = async () => {
  return await fetchApi('/customer/account/deactivate', {
    method: 'POST',
  });
};

export const deleteAccount = async () => {
  return await fetchApi('/customer/account', {
    method: 'DELETE',
  });
};

/**
 * Dashboard
 */

export const getDashboardSummary = async () => {
  return await fetchApi('/customer/dashboard-summary');
};

/**
 * Requirements (Phase 6)
 */

export const getRequirementFileUrl = (filePath) => {
  if (!filePath) return '';
  if (filePath.startsWith('http') || filePath.startsWith('blob:') || filePath.startsWith('data:')) {
    return filePath;
  }
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  return `${apiUrl.replace(/\/+$/, '')}/files/${filePath.replace(/^\/+/, '')}`;
};

export const createRequirement = async (formData) => {
  return await fetchApi('/requirements', {
    method: 'POST',
    formData,
  });
};

export const listMyRequirements = async (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v).trim());
    }
  });
  const queryStr = qs.toString();
  return await fetchApi(`/requirements${queryStr ? `?${queryStr}` : ''}`);
};

export const getMyRequirement = async (id) => {
  return await fetchApi(`/requirements/${id}`);
};

export const updateMyRequirement = async (id, formData) => {
  return await fetchApi(`/requirements/${id}`, {
    method: 'PUT',
    formData,
  });
};

export const deleteRequirementFile = async (id, fileId) => {
  return await fetchApi(`/requirements/${id}/files/${fileId}`, {
    method: 'DELETE',
  });
};

export const addRequirementNote = async (id, note) => {
  return await fetchApi(`/requirements/${id}/notes`, {
    method: 'POST',
    body: { note },
  });
};

export const cancelMyRequirement = async (id, payload = {}) => {
  return await fetchApi(`/requirements/${id}/cancel`, {
    method: 'POST',
    body: payload,
  });
};

export const duplicateMyRequirement = async (id) => {
  return await fetchApi(`/requirements/${id}/duplicate`, {
    method: 'POST',
  });
};

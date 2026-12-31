// Vendor API client
import { fetchApi } from './client.js';

/**
 * Business Type & Company Details
 */

export const updateBusinessType = async (type) => {
  return await fetchApi('/vendor/business-type', {
    method: 'PUT',
    body: { type },
  });
};

export const updateCompanyDetails = async (companyData) => {
  return await fetchApi('/vendor/company', {
    method: 'PUT',
    body: companyData,
  });
};

/**
 * Upload URL helper
 */
export const getUploadUrl = (filePath) => {
  if (!filePath) return '';
  if (filePath.startsWith('http') || filePath.startsWith('blob:') || filePath.startsWith('data:')) {
    return filePath;
  }
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  return `${apiUrl.replace(/\/+$/, '')}/files/${filePath.replace(/^\/+/, '')}`;
};

/**
 * Bank Accounts (Full CRUD)
 */

export const updateBankAccount = async (bankData) => {
  return await fetchApi('/vendor/bank', {
    method: 'PUT',
    body: bankData,
  });
};

export const getBankAccounts = async () => {
  return await fetchApi('/vendor/bank-accounts');
};

export const addBankAccount = async (bankData) => {
  return await fetchApi('/vendor/bank-accounts', {
    method: 'POST',
    body: bankData,
  });
};

export const editBankAccount = async (id, bankData) => {
  return await fetchApi(`/vendor/bank-accounts/${id}`, {
    method: 'PUT',
    body: bankData,
  });
};

export const setPrimaryBankAccount = async (id) => {
  return await fetchApi(`/vendor/bank-accounts/${id}/primary`, {
    method: 'PATCH',
  });
};

export const deleteBankAccount = async (id) => {
  return await fetchApi(`/vendor/bank-accounts/${id}`, {
    method: 'DELETE',
  });
};

/**
 * KYC Documents
 */

export const uploadKycDocument = async (file, docType, title = null) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('docType', docType);
  if (title) {
    formData.append('title', title);
  }

  return await fetchApi('/vendor/kyc/documents', {
    method: 'POST',
    formData,
  });
};

export const deleteKycDocument = async (docId) => {
  return await fetchApi(`/vendor/kyc/documents/${docId}`, {
    method: 'DELETE',
  });
};

export const submitKyc = async () => {
  return await fetchApi('/vendor/kyc/submit', {
    method: 'POST',
  });
};

export const getKycStatus = async () => {
  return await fetchApi('/vendor/status');
};

/**
 * Service Areas
 */

export const getServiceAreas = async () => {
  return await fetchApi('/vendor/service-areas');
};

export const updateServiceAreas = async (serviceAreasData) => {
  return await fetchApi('/vendor/service-areas', {
    method: 'PUT',
    body: serviceAreasData,
  });
};

/**
 * Brands
 */

export const getBrands = async () => {
  return await fetchApi('/vendor/brands');
};

export const updateBrands = async (brandsData) => {
  return await fetchApi('/vendor/brands', {
    method: 'PUT',
    body: brandsData,
  });
};

/**
 * Profile
 */

export const getProfile = async () => {
  return await fetchApi('/vendor/profile');
};

export const updateProfile = async (profileData) => {
  return await fetchApi('/vendor/profile', {
    method: 'PUT',
    body: profileData,
  });
};

/**
 * Dashboard
 */

export const getDashboardSummary = async () => {
  return await fetchApi('/vendor/dashboard-summary');
};

/**
 * Saved Opportunities
 */

export const getSavedOpportunities = async () => {
  return await fetchApi('/vendor/saved-opportunities');
};

export const unsaveOpportunity = async (requirementId) => {
  return await fetchApi(`/vendor/saved-opportunities/${requirementId}`, {
    method: 'DELETE',
  });
};

/**
 * Revenue
 */

export const getRevenue = async () => {
  return await fetchApi('/vendor/revenue');
};

/**
 * Disputes
 */

export const getDisputes = async () => {
  return await fetchApi('/vendor/disputes');
};

export const resolveDispute = async (id, note = '') => {
  return await fetchApi(`/vendor/disputes/${id}/resolve`, {
    method: 'POST',
    body: { note },
  });
};

/**
 * DLP Requests
 */

export const getDlpRequests = async () => {
  return await fetchApi('/vendor/dlp-requests');
};

export const reviewDlpRequest = async (id) => {
  return await fetchApi(`/vendor/dlp-requests/${id}/review`, {
    method: 'PATCH',
  });
};

export const resolveDlpRequest = async (id, files = [], note = '') => {
  const formData = new FormData();
  formData.append('note', note);
  files.forEach((f) => formData.append('files', f));
  return await fetchApi(`/vendor/dlp-requests/${id}/resolve`, {
    method: 'POST',
    formData,
  });
};

/**
 * Reviews
 */

export const getReviews = async () => {
  return await fetchApi('/vendor/reviews');
};

/**
 * Language & Support
 */

export const updateLanguage = async (language) => {
  return await fetchApi('/vendor/language', {
    method: 'PUT',
    body: { language },
  });
};

export const getSupportTickets = async () => {
  return await fetchApi('/vendor/support-tickets');
};

export const createSupportTicket = async (subject, message) => {
  return await fetchApi('/vendor/support-tickets', {
    method: 'POST',
    body: { subject, message },
  });
};

/**
 * Internal Employees (Verified Business Accounts)
 */
export const getEmployees = async () => {
  return await fetchApi('/vendor/employees');
};

export const addEmployee = async (data) => {
  return await fetchApi('/vendor/employees', {
    method: 'POST',
    body: data,
  });
};

export const updateEmployee = async (id, data) => {
  return await fetchApi(`/vendor/employees/${id}`, {
    method: 'PATCH',
    body: data,
  });
};

export const removeEmployee = async (id) => {
  return await fetchApi(`/vendor/employees/${id}`, {
    method: 'DELETE',
  });
};

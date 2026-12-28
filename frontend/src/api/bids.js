// Bids API client (Vendor opportunities, Vendor bids, Customer bid comparison & unlock)
import { fetchApi } from './client.js';

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v).trim());
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const getBidFileUrl = (filePath) => {
  if (!filePath) return '';
  if (filePath.startsWith('http') || filePath.startsWith('blob:') || filePath.startsWith('data:')) {
    return filePath;
  }
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  return `${apiUrl.replace(/\/+$/, '')}/files/${filePath.replace(/^\/+/, '')}`;
};

// ============ VENDOR OPPORTUNITIES ============

export const listOpportunities = async (filters = {}) => {
  return await fetchApi(`/bids/opportunities${buildQuery(filters)}`);
};

export const getOpportunity = async (id) => {
  return await fetchApi(`/bids/opportunities/${id}`);
};

export const saveOpportunity = async (id) => {
  return await fetchApi(`/bids/opportunities/${id}/save`, {
    method: 'POST',
  });
};

export const unsaveOpportunity = async (id) => {
  return await fetchApi(`/bids/opportunities/${id}/save`, {
    method: 'DELETE',
  });
};

export const reportOpportunity = async (id, payload) => {
  return await fetchApi(`/bids/opportunities/${id}/report`, {
    method: 'POST',
    body: payload,
  });
};

// ============ VENDOR BIDS ============

export const listMyBids = async (filters = {}) => {
  return await fetchApi(`/bids/mine${buildQuery(filters)}`);
};

export const createBid = async (payloadOrFormData) => {
  if (payloadOrFormData instanceof FormData) {
    return await fetchApi('/bids', {
      method: 'POST',
      formData: payloadOrFormData,
    });
  }
  return await fetchApi('/bids', {
    method: 'POST',
    body: payloadOrFormData,
  });
};

export const updateBid = async (id, payloadOrFormData) => {
  if (payloadOrFormData instanceof FormData) {
    return await fetchApi(`/bids/${id}`, {
      method: 'PUT',
      formData: payloadOrFormData,
    });
  }
  return await fetchApi(`/bids/${id}`, {
    method: 'PUT',
    body: payloadOrFormData,
  });
};

export const withdrawBid = async (id) => {
  return await fetchApi(`/bids/${id}`, {
    method: 'DELETE',
  });
};

export const replyInfoRequest = async (infoRequestId, answer) => {
  return await fetchApi(`/bids/info-requests/${infoRequestId}/reply`, {
    method: 'POST',
    body: { answer },
  });
};

// ============ CUSTOMER BIDS & UNLOCK ============

export const getRequirementBids = async (requirementId, params = {}) => {
  return await fetchApi(`/bids/requirement/${requirementId}${buildQuery(params)}`);
};

export const unlockRequirementBids = async (requirementId, paymentData = {}) => {
  return await fetchApi(`/bids/requirement/${requirementId}/unlock`, {
    method: 'POST',
    body: paymentData,
  });
};

export const shortlistBid = async (bidId) => {
  return await fetchApi(`/bids/${bidId}/shortlist`, {
    method: 'POST',
  });
};

export const unshortlistBid = async (bidId) => {
  return await fetchApi(`/bids/${bidId}/shortlist`, {
    method: 'DELETE',
  });
};

export const rejectBidByCustomer = async (bidId, reason = '') => {
  return await fetchApi(`/bids/${bidId}/reject`, {
    method: 'POST',
    body: reason ? { reason } : {},
  });
};

export const requestBidInfo = async (bidId, message) => {
  return await fetchApi(`/bids/${bidId}/request-info`, {
    method: 'POST',
    body: { message },
  });
};

export const getVendorProfileForCustomer = async (vendorId) => {
  return await fetchApi(`/bids/vendor/${vendorId}/profile`);
};

export const finalizeBid = async (bidId, payload = { agreed: true }) => {
  return await fetchApi(`/bids/${bidId}/finalize`, {
    method: 'POST',
    body: payload,
  });
};

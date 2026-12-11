// Completion Handover OTP API client
import { fetchApi } from './client.js';

export const requestCompletion = async (code, { note, photos = [], documents = [] } = {}) => {
  const hasFiles = (photos && photos.length > 0) || (documents && documents.length > 0);
  if (hasFiles) {
    const formData = new FormData();
    if (note) formData.append('note', note);
    Array.from(photos || []).forEach((f) => formData.append('photos', f));
    Array.from(documents || []).forEach((f) => formData.append('documents', f));
    return await fetchApi(`/completion/${encodeURIComponent(code)}/request`, {
      method: 'POST',
      formData,
    });
  }
  return await fetchApi(`/completion/${encodeURIComponent(code)}/request`, {
    method: 'POST',
    body: { ...(note ? { note } : {}) },
  });
};

export const resendCompletionOtp = async (code) => {
  return await fetchApi(`/completion/${encodeURIComponent(code)}/resend`, {
    method: 'POST',
  });
};

export const verifyCompletionOtp = async (code, otp) => {
  return await fetchApi(`/completion/${encodeURIComponent(code)}/verify`, {
    method: 'POST',
    body: { otp: String(otp).trim() },
  });
};

export const getCompletionStatus = async (code) => {
  return await fetchApi(`/completion/${encodeURIComponent(code)}`);
};

export const getCustomerCompletionOtp = async (code) => {
  return await fetchApi(`/completion/${encodeURIComponent(code)}/otp`);
};

export const withholdCompletionOtp = async (code, reason) => {
  return await fetchApi(`/completion/${encodeURIComponent(code)}/withhold`, {
    method: 'POST',
    body: { reason },
  });
};

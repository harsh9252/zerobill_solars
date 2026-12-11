// DLP (Defect Liability Period) API client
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

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');

export const getDlpFileUrl = (filePath) => {
  if (!filePath) return '';
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) return filePath;
  return `${API_URL}/files/${filePath.replace(/^\/+/, '')}`;
};

// ============ CUSTOMER DLP ============

export const listDlpRecords = async () => {
  return await fetchApi('/dlp/projects');
};

export const listDlpRequests = async (params = {}) => {
  return await fetchApi(`/dlp/requests${buildQuery(params)}`);
};

export const getDlpRequestDetail = async (id) => {
  return await fetchApi(`/dlp/requests/${encodeURIComponent(id)}`);
};

export const createDlpRequest = async ({ projectCode, projectId, reason, description, files = [] }) => {
  const fileList = Array.from(files || []);
  if (fileList.length > 0) {
    const formData = new FormData();
    if (projectCode) formData.append('projectCode', projectCode);
    if (projectId) formData.append('projectId', String(projectId));
    formData.append('reason', reason);
    formData.append('description', description);
    fileList.forEach((f) => formData.append('files', f));
    return await fetchApi('/dlp/requests', {
      method: 'POST',
      formData,
    });
  }
  return await fetchApi('/dlp/requests', {
    method: 'POST',
    body: {
      ...(projectCode ? { projectCode } : {}),
      ...(projectId ? { projectId: Number(projectId) } : {}),
      reason,
      description,
    },
  });
};

export const confirmDlpRequest = async (id, confirmed, note = '') => {
  return await fetchApi(`/dlp/requests/${encodeURIComponent(id)}/confirm`, {
    method: 'POST',
    body: { confirmed, ...(note ? { note } : {}) },
  });
};

export const rejectDlpResolution = async (id, note = '') => {
  return await fetchApi(`/dlp/requests/${encodeURIComponent(id)}/reject-resolution`, {
    method: 'POST',
    body: note ? { note } : {},
  });
};

// ============ VENDOR DLP ============

export const listVendorAssignedDlp = async (params = {}) => {
  return await fetchApi(`/dlp/assigned${buildQuery(params)}`);
};

export const reviewDlpRequest = async (id) => {
  return await fetchApi(`/dlp/requests/${encodeURIComponent(id)}/review`, {
    method: 'PATCH',
  });
};

export const respondDlpRequest = async (id, { status = 'resolved', note = '', files = [] } = {}) => {
  const fileList = Array.from(files || []);
  if (fileList.length > 0) {
    const formData = new FormData();
    formData.append('status', status);
    if (note) formData.append('note', note);
    fileList.forEach((f) => formData.append('files', f));
    return await fetchApi(`/dlp/requests/${encodeURIComponent(id)}/respond`, {
      method: 'POST',
      formData,
    });
  }
  return await fetchApi(`/dlp/requests/${encodeURIComponent(id)}/respond`, {
    method: 'POST',
    body: { status, ...(note ? { note } : {}) },
  });
};

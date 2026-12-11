// Projects API client (Customer, Vendor, Execution Updates, Documents, Schedule, Cancel, Agreement download)
import { fetchApi, fetchAuthorizedFileUrl } from './client.js';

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

export const listMyProjects = async (params = {}) => {
  return await fetchApi(`/projects${buildQuery(params)}`);
};

export const getMyProject = async (codeOrId) => {
  return await fetchApi(`/projects/${encodeURIComponent(codeOrId)}`);
};

export const getProjectAgreementUrl = (codeOrId) => {
  return `${API_URL}/projects/${encodeURIComponent(codeOrId)}/agreement`;
};

export const getProjectFileUrl = (filePath) => {
  if (!filePath) return '';
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) return filePath;
  return `${API_URL}/files/${filePath.replace(/^\/+/, '')}`;
};

export const downloadProjectFile = async (filePath, filename) => {
  const url = getProjectFileUrl(filePath);
  const blobUrl = await fetchAuthorizedFileUrl(url);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename || 'document';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
};

export const downloadProjectAgreement = async (codeOrId, filename) => {
  const url = getProjectAgreementUrl(codeOrId);
  const blobUrl = await fetchAuthorizedFileUrl(url);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename || `${codeOrId}-agreement.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
};

export const listVendorProjects = async (params = {}) => {
  return await fetchApi(`/projects/vendor/mine${buildQuery(params)}`);
};

export const getVendorProject = async (codeOrId) => {
  return await fetchApi(`/projects/vendor/${encodeURIComponent(codeOrId)}`);
};

export const postProjectUpdate = async (codeOrId, { title, description, progressPct, files = [] } = {}) => {
  const formData = new FormData();
  if (title) formData.append('title', title);
  if (description) formData.append('description', description);
  if (progressPct !== undefined && progressPct !== null && progressPct !== '') {
    formData.append('progressPct', String(progressPct));
  }
  Array.from(files || []).forEach((f) => formData.append('photos', f));
  return await fetchApi(`/projects/${encodeURIComponent(codeOrId)}/updates`, {
    method: 'POST',
    formData,
  });
};

export const uploadProjectDocuments = async (codeOrId, { docType, title, milestoneId, files = [] } = {}) => {
  const formData = new FormData();
  if (docType) formData.append('docType', docType);
  if (title) formData.append('title', title);
  if (milestoneId) formData.append('milestoneId', String(milestoneId));
  Array.from(files || []).forEach((f) => formData.append('files', f));
  return await fetchApi(`/projects/${encodeURIComponent(codeOrId)}/documents`, {
    method: 'POST',
    formData,
  });
};

export const updateProjectMilestone = async (
  codeOrId,
  milestoneId,
  { status, dueOn, payMode, receivedAmount, note, files = [] } = {}
) => {
  const fileList = Array.from(files || []);
  if (fileList.length > 0) {
    const formData = new FormData();
    if (status) formData.append('status', status);
    if (dueOn) formData.append('dueOn', dueOn);
    if (payMode) formData.append('payMode', payMode);
    if (receivedAmount !== undefined && receivedAmount !== null && receivedAmount !== '') {
      formData.append('receivedAmount', String(receivedAmount));
    }
    if (note) formData.append('note', note);
    fileList.forEach((f) => formData.append('files', f));
    return await fetchApi(`/projects/${encodeURIComponent(codeOrId)}/milestones/${encodeURIComponent(milestoneId)}`, {
      method: 'PATCH',
      formData,
    });
  }
  return await fetchApi(`/projects/${encodeURIComponent(codeOrId)}/milestones/${encodeURIComponent(milestoneId)}`, {
    method: 'PATCH',
    body: {
      ...(status ? { status } : {}),
      ...(dueOn ? { dueOn } : {}),
      ...(payMode ? { payMode } : {}),
      ...(receivedAmount !== undefined && receivedAmount !== null && receivedAmount !== ''
        ? { receivedAmount: Number(receivedAmount) }
        : {}),
      ...(note ? { note } : {}),
    },
  });
};

export const scheduleProjectDates = async (codeOrId, payload) => {
  return await fetchApi(`/projects/${encodeURIComponent(codeOrId)}/schedule`, {
    method: 'PATCH',
    body: payload,
  });
};

export const cancelProject = async (codeOrId, payload) => {
  return await fetchApi(`/projects/${encodeURIComponent(codeOrId)}/cancel`, {
    method: 'POST',
    body: payload,
  });
};

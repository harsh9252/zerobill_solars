// Issues, Disputes, DLP & Support Tickets API client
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

export const getIssueFileUrl = (filePath) => {
  if (!filePath) return '';
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) return filePath;
  return `${API_URL}/files/${filePath.replace(/^\/+/, '')}`;
};

// ============ ISSUES / DISPUTES ============

export const createIssue = async ({ projectCode, projectId, category, description, attachments = [] }) => {
  const files = Array.from(attachments || []);
  if (files.length > 0) {
    const formData = new FormData();
    if (projectCode) formData.append('projectCode', projectCode);
    if (projectId) formData.append('projectId', String(projectId));
    formData.append('category', category);
    formData.append('description', description);
    files.forEach((f) => formData.append('attachments', f));
    return await fetchApi('/issues', {
      method: 'POST',
      formData,
    });
  }
  return await fetchApi('/issues', {
    method: 'POST',
    body: {
      ...(projectCode ? { projectCode } : {}),
      ...(projectId ? { projectId: Number(projectId) } : {}),
      category,
      description,
    },
  });
};

export const listMyIssues = async (params = {}) => {
  return await fetchApi(`/issues${buildQuery(params)}`);
};

export const getIssueDetail = async (id) => {
  return await fetchApi(`/issues/${encodeURIComponent(id)}`);
};

export const addIssueComment = async (id, body) => {
  return await fetchApi(`/issues/${encodeURIComponent(id)}/comments`, {
    method: 'POST',
    body: { body },
  });
};

export const reopenIssue = async (id, reason = '') => {
  return await fetchApi(`/issues/${encodeURIComponent(id)}/reopen`, {
    method: 'POST',
    body: reason ? { reason } : {},
  });
};

export const resolveIssue = async (id, resolutionNote = '') => {
  return await fetchApi(`/issues/${encodeURIComponent(id)}/resolve`, {
    method: 'POST',
    body: resolutionNote ? { resolutionNote } : {},
  });
};

// ============ DLP (Defect Liability Period) ============

export const listDlpRecords = async () => {
  return await fetchApi('/dlp/records');
};

export const listDlpRequests = async (params = {}) => {
  return await fetchApi(`/dlp/requests${buildQuery(params)}`);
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

// ============ SUPPORT TICKETS (Help & Support / Contact Us) ============

export const listSupportTickets = async () => {
  return await fetchApi('/support/tickets');
};

export const createSupportTicket = async ({ subject, message, file = null }) => {
  if (file) {
    const formData = new FormData();
    formData.append('subject', subject);
    formData.append('message', message);
    formData.append('file', file);
    return await fetchApi('/support/tickets', {
      method: 'POST',
      formData,
    });
  }
  return await fetchApi('/support/tickets', {
    method: 'POST',
    body: { subject, message },
  });
};

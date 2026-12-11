// Chat API client (REST + polling)
import { fetchApi, fetchAuthorizedFileUrl } from './client.js';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');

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

export const listChatThreads = async (params = {}) => {
  return await fetchApi(`/chat/threads${buildQuery(params)}`);
};

export const getThreadMessages = async (threadId, params = {}) => {
  return await fetchApi(`/chat/threads/${encodeURIComponent(threadId)}/messages${buildQuery(params)}`);
};

export const sendChatMessage = async (threadId, { body = '', files = [] } = {}) => {
  const fileList = Array.from(files || []);
  if (fileList.length > 0) {
    const formData = new FormData();
    if (body && body.trim()) {
      formData.append('body', body.trim());
    }
    fileList.forEach((f) => formData.append('attachments', f));
    return await fetchApi(`/chat/threads/${encodeURIComponent(threadId)}/messages`, {
      method: 'POST',
      formData,
    });
  }
  return await fetchApi(`/chat/threads/${encodeURIComponent(threadId)}/messages`, {
    method: 'POST',
    body: { body: body.trim() },
  });
};

export const markThreadRead = async (threadId, lastReadMessageId) => {
  return await fetchApi(`/chat/threads/${encodeURIComponent(threadId)}/read`, {
    method: 'POST',
    body: lastReadMessageId !== undefined ? { lastReadMessageId } : {},
  });
};

export const getChatFileUrl = (filePath) => {
  if (!filePath) return '';
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) return filePath;
  return `${API_URL}/files/${filePath.replace(/^\/+/, '')}`;
};

export const downloadChatAttachment = async (filePath, filename) => {
  const url = getChatFileUrl(filePath);
  const blobUrl = await fetchAuthorizedFileUrl(url);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename || 'attachment';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
};

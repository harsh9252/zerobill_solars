// Notifications API client
import { fetchApi } from './client.js';

export async function getNotifications(params = {}) {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.unreadOnly !== undefined) qs.set('unreadOnly', String(Boolean(params.unreadOnly)));
  const q = qs.toString();
  return fetchApi(`/notifications${q ? `?${q}` : ''}`);
}

export async function markNotificationRead(id) {
  return fetchApi(`/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
  });
}

export async function markAllNotificationsRead() {
  return fetchApi('/notifications/read-all', {
    method: 'PATCH',
  });
}

export async function getNotificationPreferences() {
  return fetchApi('/notifications/preferences');
}

export async function updateNotificationPreferences(prefs) {
  return fetchApi('/notifications/preferences', {
    method: 'PUT',
    body: prefs,
  });
}

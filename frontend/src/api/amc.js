// AMC / O&M API client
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

export const getAmcFileUrl = (filePath) => {
  if (!filePath) return '';
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) return filePath;
  return `${API_URL}/files/${filePath.replace(/^\/+/, '')}`;
};

// ============ CONFIG & FIXED PLANS ============

export const getAmcConfig = async () => {
  return await fetchApi('/amc/config');
};

export const getAmcPlans = async () => {
  return await fetchApi('/amc/plans');
};

export const subscribeAmcPlan = async (payload) => {
  return await fetchApi('/amc/subscribe', {
    method: 'POST',
    body: payload,
  });
};

// ============ CUSTOMER AMC REQUIREMENTS & SUBSCRIPTIONS ============

export const createAmcRequirement = async ({
  projectId,
  title,
  siteName,
  propertyType,
  capacityKw,
  city,
  state,
  locationText,
  amcDurationMonths,
  amcVisitsPerYear,
  amcCoverage,
  notes,
  files = [],
}) => {
  const fileList = Array.from(files || []);
  if (fileList.length > 0) {
    const fd = new FormData();
    if (projectId) fd.append('projectId', String(projectId));
    if (title) fd.append('title', title);
    if (siteName) fd.append('siteName', siteName);
    if (propertyType) fd.append('propertyType', propertyType);
    if (capacityKw) fd.append('capacityKw', String(capacityKw));
    if (city) fd.append('city', city);
    if (state) fd.append('state', state);
    if (locationText) fd.append('locationText', locationText);
    if (amcDurationMonths) fd.append('amcDurationMonths', String(amcDurationMonths));
    if (amcVisitsPerYear) fd.append('amcVisitsPerYear', String(amcVisitsPerYear));
    if (amcCoverage?.length) fd.append('amcCoverage', JSON.stringify(amcCoverage));
    if (notes) fd.append('notes', notes);
    fileList.forEach((f) => fd.append('photos', f));
    return await fetchApi('/amc/requirements', {
      method: 'POST',
      formData: fd,
    });
  }
  return await fetchApi('/amc/requirements', {
    method: 'POST',
    body: {
      ...(projectId ? { projectId: Number(projectId) } : {}),
      title,
      siteName,
      propertyType,
      ...(capacityKw ? { capacityKw: Number(capacityKw) } : {}),
      city,
      state,
      locationText,
      ...(amcDurationMonths ? { amcDurationMonths: Number(amcDurationMonths) } : {}),
      ...(amcVisitsPerYear ? { amcVisitsPerYear: Number(amcVisitsPerYear) } : {}),
      ...(amcCoverage?.length ? { amcCoverage } : {}),
      notes,
    },
  });
};

export const listAmcRequirements = async (params = {}) => {
  return await fetchApi(`/amc/requirements${buildQuery(params)}`);
};

export const listAmcSubscriptions = async (params = {}) => {
  return await fetchApi(`/amc/subscriptions${buildQuery(params)}`);
};

export const getAmcSubscriptionDetail = async (id) => {
  return await fetchApi(`/amc/subscriptions/${encodeURIComponent(id)}`);
};

export const scheduleAmcVisitByCustomer = async (subscriptionId, { reason, description, scheduledOn, files = [] }) => {
  const fileList = Array.from(files || []);
  if (fileList.length > 0) {
    const fd = new FormData();
    fd.append('reason', reason);
    if (description) fd.append('description', description);
    if (scheduledOn) fd.append('scheduledOn', scheduledOn);
    fileList.forEach((f) => fd.append('files', f));
    return await fetchApi(`/amc/subscriptions/${encodeURIComponent(subscriptionId)}/schedule-visit`, {
      method: 'POST',
      formData: fd,
    });
  }
  return await fetchApi(`/amc/subscriptions/${encodeURIComponent(subscriptionId)}/schedule-visit`, {
    method: 'POST',
    body: {
      reason,
      ...(description ? { description } : {}),
      ...(scheduledOn ? { scheduledOn } : {}),
    },
  });
};

export const renewAmcSubscription = async (subscriptionId, payload = {}) => {
  return await fetchApi(`/amc/subscriptions/${encodeURIComponent(subscriptionId)}/renew`, {
    method: 'POST',
    body: payload,
  });
};

// ============ VENDOR ASSIGNED AMC & VISITS ============

export const listAssignedAmc = async (params = {}) => {
  return await fetchApi(`/amc/assigned${buildQuery(params)}`);
};

export const vendorScheduleAmcVisit = async (visitId, { scheduledOn, reason, description, notes, files = [] } = {}) => {
  const fileList = Array.from(files || []);
  if (fileList.length > 0) {
    const fd = new FormData();
    if (scheduledOn) fd.append('scheduledOn', scheduledOn);
    if (reason) fd.append('reason', reason);
    if (description) fd.append('description', description);
    if (notes) fd.append('notes', notes);
    fileList.forEach((f) => fd.append('files', f));
    return await fetchApi(`/amc/visits/${encodeURIComponent(visitId)}/schedule`, {
      method: 'POST',
      formData: fd,
    });
  }
  return await fetchApi(`/amc/visits/${encodeURIComponent(visitId)}/schedule`, {
    method: 'POST',
    body: {
      ...(scheduledOn ? { scheduledOn } : {}),
      ...(reason ? { reason } : {}),
      ...(description ? { description } : {}),
      ...(notes ? { notes } : {}),
    },
  });
};

export const vendorCompleteAmcVisit = async (visitId, { report, nextVisitDate, checklist, files = [] } = {}) => {
  const fileList = Array.from(files || []);
  if (fileList.length > 0) {
    const fd = new FormData();
    if (report) fd.append('report', report);
    if (nextVisitDate) fd.append('nextVisitDate', nextVisitDate);
    if (checklist) fd.append('checklist', JSON.stringify(checklist));
    fileList.forEach((f) => fd.append('files', f));
    return await fetchApi(`/amc/visits/${encodeURIComponent(visitId)}/complete`, {
      method: 'POST',
      formData: fd,
    });
  }
  return await fetchApi(`/amc/visits/${encodeURIComponent(visitId)}/complete`, {
    method: 'POST',
    body: {
      ...(report ? { report } : {}),
      ...(nextVisitDate ? { nextVisitDate } : {}),
      ...(checklist ? { checklist } : {}),
    },
  });
};

export const downloadAmcVisitReport = async (visitId, filename = 'AMC-Service-Report.pdf') => {
  const url = `${API_URL}/amc/visits/${encodeURIComponent(visitId)}/report`;
  const blobUrl = await fetchAuthorizedFileUrl(url);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
};

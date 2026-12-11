// B2B API client
import { fetchApi } from './client.js';

export function getB2bProfile() {
  return fetchApi('/b2b/profile');
}

export function listB2bListings(params = {}) {
  const qs = new URLSearchParams();
  if (params.tab) qs.set('tab', params.tab);
  if (params.type) qs.set('type', params.type);
  if (params.limit) qs.set('limit', String(params.limit));
  const q = qs.toString();
  return fetchApi(`/b2b/listings${q ? `?${q}` : ''}`);
}

export function createB2bListing({ listingType = 'available', title, city, description = '', chips = [], imageFile = null }) {
  const fd = new FormData();
  fd.append('listingType', listingType);
  if (title) fd.append('title', title);
  fd.append('city', city);
  fd.append('description', description);
  fd.append('chips', JSON.stringify(chips));
  if (imageFile) fd.append('image', imageFile);
  return fetchApi('/b2b/listings', { method: 'POST', formData: fd });
}

export function updateB2bListing(id, { listingType, title, city, description, chips, imageFile }) {
  const fd = new FormData();
  if (listingType) fd.append('listingType', listingType);
  if (title) fd.append('title', title);
  if (city) fd.append('city', city);
  if (description !== undefined) fd.append('description', description);
  if (chips) fd.append('chips', JSON.stringify(chips));
  if (imageFile) fd.append('image', imageFile);
  return fetchApi(`/b2b/listings/${encodeURIComponent(id)}`, { method: 'PUT', formData: fd });
}

export function deleteB2bListing(id) {
  return fetchApi(`/b2b/listings/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function listB2bRequirements(params = {}) {
  const qs = new URLSearchParams();
  if (params.scope) qs.set('scope', params.scope);
  if (params.limit) qs.set('limit', String(params.limit));
  const q = qs.toString();
  return fetchApi(`/b2b/requirements${q ? `?${q}` : ''}`);
}

export function getB2bRequirementDetail(id) {
  return fetchApi(`/b2b/requirements/${encodeURIComponent(id)}`);
}

export function createB2bRequirement({ title, category, propertyType, city, items, notes = '', files = [] }) {
  const fd = new FormData();
  fd.append('title', title);
  if (category) fd.append('category', category);
  fd.append('propertyType', propertyType);
  fd.append('city', city);
  fd.append('items', JSON.stringify(items));
  if (notes) fd.append('notes', notes);
  (files || []).forEach((f) => fd.append('files', f));
  return fetchApi('/b2b/requirements', { method: 'POST', formData: fd });
}

export function saveB2bRequirement(id) {
  return fetchApi(`/b2b/requirements/${encodeURIComponent(id)}/save`, { method: 'POST' });
}

export function unsaveB2bRequirement(id) {
  return fetchApi(`/b2b/requirements/${encodeURIComponent(id)}/save`, { method: 'DELETE' });
}

export function submitB2bBid(requirementId, { items, deliveryDays = 21, notes = '', files = [] }) {
  const fd = new FormData();
  fd.append('items', JSON.stringify(items));
  fd.append('deliveryDays', String(deliveryDays));
  if (notes) fd.append('notes', notes);
  (files || []).forEach((f) => fd.append('files', f));
  return fetchApi(`/b2b/requirements/${encodeURIComponent(requirementId)}/bids`, { method: 'POST', formData: fd });
}

export function updateB2bBid(bidId, { items, deliveryDays = 21, notes = '', files = [] }) {
  const fd = new FormData();
  fd.append('items', JSON.stringify(items));
  fd.append('deliveryDays', String(deliveryDays));
  if (notes !== undefined) fd.append('notes', notes);
  (files || []).forEach((f) => fd.append('files', f));
  return fetchApi(`/b2b/bids/${encodeURIComponent(bidId)}`, { method: 'PUT', formData: fd });
}

export function deleteB2bBid(bidId) {
  return fetchApi(`/b2b/bids/${encodeURIComponent(bidId)}`, { method: 'DELETE' });
}

export function finalizeB2bRequirement(requirementId, { bidId, method = 'platform' }) {
  return fetchApi(`/b2b/requirements/${encodeURIComponent(requirementId)}/finalize`, {
    method: 'POST',
    body: { bidId, method },
  });
}

export function listB2bOrders(scope = 'opps') {
  return fetchApi(`/b2b/orders?scope=${encodeURIComponent(scope)}`);
}

export function payB2bOrder(orderId, reference = '') {
  return fetchApi(`/b2b/orders/${encodeURIComponent(orderId)}/pay`, {
    method: 'POST',
    body: reference ? { reference } : {},
  });
}

export function disputeB2bOrder(orderId, { reason, description = '', files = [] }) {
  const fd = new FormData();
  fd.append('reason', reason);
  if (description) fd.append('description', description);
  (files || []).forEach((f) => fd.append('files', f));
  return fetchApi(`/b2b/orders/${encodeURIComponent(orderId)}/dispute`, { method: 'POST', formData: fd });
}

export function reportB2bItem({ targetType, targetId, reason, details = '' }) {
  return fetchApi('/b2b/reports', {
    method: 'POST',
    body: { targetType, targetId, reason, details },
  });
}

// Reviews & Vendor Ratings API client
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

export const createReview = async ({
  projectCode,
  overall,
  vendorRating,
  installationQuality,
  professionalism,
  timeline,
  platformRating,
  comment,
  photos = [],
}) => {
  const files = Array.from(photos || []);
  if (files.length > 0) {
    const formData = new FormData();
    formData.append('projectCode', projectCode);
    if (overall !== undefined && overall !== null) formData.append('overall', String(overall));
    if (vendorRating !== undefined && vendorRating !== null) formData.append('vendorRating', String(vendorRating));
    if (installationQuality) formData.append('installationQuality', String(installationQuality));
    if (professionalism) formData.append('professionalism', String(professionalism));
    if (timeline) formData.append('timeline', String(timeline));
    if (platformRating) formData.append('platformRating', String(platformRating));
    if (comment) formData.append('comment', comment);
    files.forEach((f) => formData.append('photos', f));
    return await fetchApi('/reviews', {
      method: 'POST',
      formData,
    });
  }
  return await fetchApi('/reviews', {
    method: 'POST',
    body: {
      projectCode,
      ...(overall !== undefined && overall !== null ? { overall: Number(overall) } : {}),
      ...(vendorRating !== undefined && vendorRating !== null ? { vendorRating: Number(vendorRating) } : {}),
      ...(installationQuality ? { installationQuality: Number(installationQuality) } : {}),
      ...(professionalism ? { professionalism: Number(professionalism) } : {}),
      ...(timeline ? { timeline: Number(timeline) } : {}),
      ...(platformRating ? { platformRating: Number(platformRating) } : {}),
      ...(comment ? { comment } : {}),
    },
  });
};

export const updateReview = async (reviewId, {
  overall,
  vendorRating,
  installationQuality,
  professionalism,
  timeline,
  platformRating,
  comment,
  photos = [],
} = {}) => {
  const files = Array.from(photos || []);
  if (files.length > 0) {
    const formData = new FormData();
    if (overall !== undefined && overall !== null) formData.append('overall', String(overall));
    if (vendorRating !== undefined && vendorRating !== null) formData.append('vendorRating', String(vendorRating));
    if (installationQuality) formData.append('installationQuality', String(installationQuality));
    if (professionalism) formData.append('professionalism', String(professionalism));
    if (timeline) formData.append('timeline', String(timeline));
    if (platformRating) formData.append('platformRating', String(platformRating));
    if (comment !== undefined) formData.append('comment', comment);
    files.forEach((f) => formData.append('photos', f));
    return await fetchApi(`/reviews/${encodeURIComponent(reviewId)}`, {
      method: 'PUT',
      formData,
    });
  }
  return await fetchApi(`/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'PUT',
    body: {
      ...(overall !== undefined && overall !== null ? { overall: Number(overall) } : {}),
      ...(vendorRating !== undefined && vendorRating !== null ? { vendorRating: Number(vendorRating) } : {}),
      ...(installationQuality ? { installationQuality: Number(installationQuality) } : {}),
      ...(professionalism ? { professionalism: Number(professionalism) } : {}),
      ...(timeline ? { timeline: Number(timeline) } : {}),
      ...(platformRating ? { platformRating: Number(platformRating) } : {}),
      ...(comment !== undefined ? { comment } : {}),
    },
  });
};

export const getVendorReviews = async (vendorId, params = {}) => {
  return await fetchApi(`/reviews/vendor/${encodeURIComponent(vendorId)}${buildQuery(params)}`);
};

export const getProjectReview = async (code) => {
  return await fetchApi(`/reviews/project/${encodeURIComponent(code)}`);
};

export const listMyReviews = async () => {
  return await fetchApi('/reviews/mine');
};

export const replyToReview = async (reviewId, reply) => {
  return await fetchApi(`/reviews/${encodeURIComponent(reviewId)}/reply`, {
    method: 'POST',
    body: { reply },
  });
};

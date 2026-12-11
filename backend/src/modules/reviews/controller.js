import { ok, created, asyncHandler } from '../../utils/response.js';
import * as service from './service.js';

export const createReview = asyncHandler(async (req, res) => {
  const photos = Array.isArray(req.files) ? req.files : req.files?.photos || req.files?.files || [];
  const data = await service.createReview(req.user.id, req.body, photos);
  return created(res, data, 'Review submitted successfully');
});

export const updateReview = asyncHandler(async (req, res) => {
  const photos = Array.isArray(req.files) ? req.files : req.files?.photos || req.files?.files || [];
  const data = await service.updateReview(req.user.id, req.params.id, req.body, photos);
  return ok(res, data, 'Review updated');
});

export const getVendorReviews = asyncHandler(async (req, res) => {
  const data = await service.getVendorReviews(req.params.vendorId, req.query);
  return ok(res, data, 'Vendor reviews');
});

export const getProjectReview = asyncHandler(async (req, res) => {
  const data = await service.getProjectReview(req.user, req.params.code);
  return ok(res, data, 'Project review');
});

export const listMyReviews = asyncHandler(async (req, res) => {
  const data = await service.listCustomerReviews(req.user.id);
  return ok(res, data, 'My reviews');
});

export const replyToReview = asyncHandler(async (req, res) => {
  const data = await service.replyToReview(req.vendor.id, req.params.id, req.body);
  return created(res, data, 'Reply posted');
});

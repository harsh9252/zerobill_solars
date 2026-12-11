import { ok, asyncHandler } from '../../utils/response.js';
import * as service from './service.js';

export const requestCompletion = asyncHandler(async (req, res) => {
  const data = await service.requestCompletion(
    req.vendor.id,
    req.user.id,
    req.params.code,
    req.body,
    req.files
  );
  return ok(res, data, 'Completion requested and OTP sent to customer');
});

export const resendOtp = asyncHandler(async (req, res) => {
  const data = await service.resendCompletionOtp(req.vendor.id, req.user.id, req.params.code);
  return ok(res, data, 'New completion OTP sent to customer');
});

export const getCompletionDetail = asyncHandler(async (req, res) => {
  const data = await service.getCompletionDetail(req.user, req.params.code);
  return ok(res, data, 'Completion status');
});

export const getCustomerOtp = asyncHandler(async (req, res) => {
  const data = await service.getCustomerCompletionOtp(req.user.id, req.params.code);
  return ok(res, data, 'Customer completion OTP');
});

export const withholdOtp = asyncHandler(async (req, res) => {
  const data = await service.withholdCompletionOtp(req.user.id, req.params.code, req.body);
  return ok(res, data, 'Completion OTP withheld');
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const data = await service.verifyCompletionOtp(req.vendor.id, req.user.id, req.params.code, req.body);
  return ok(res, data, 'Project completed successfully');
});

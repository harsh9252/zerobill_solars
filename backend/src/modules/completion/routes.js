import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { loadVendor, checkVendorSuspension } from '../../middlewares/vendor.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();
const vendorGuard = [authenticate, requireRole('vendor'), loadVendor, checkVendorSuspension];

const completionUpload = uploader({ folder: 'projects', types: 'document', maxMB: 10 }).fields([
  { name: 'photos', maxCount: 10 },
  { name: 'documents', maxCount: 10 },
  { name: 'files', maxCount: 10 },
]);

// Vendor: mark installed + upload completion photos/docs -> generates completion OTP for customer
router.post(
  '/:code/request',
  ...vendorGuard,
  completionUpload,
  validate(schema.requestCompletionSchema),
  controller.requestCompletion
);

// Vendor: resend completion OTP with cooldown
router.post(
  '/:code/resend',
  ...vendorGuard,
  validate(schema.codeParamSchema),
  controller.resendOtp
);

// Vendor: enter completion OTP from customer -> marks project completed + creates DLP
router.post(
  '/:code/verify',
  ...vendorGuard,
  validate(schema.verifyOtpSchema),
  controller.verifyOtp
);

// Customer only: retrieve current completion OTP to share after inspection
router.get(
  '/:code/otp',
  authenticate,
  requireRole('customer'),
  validate(schema.codeParamSchema),
  controller.getCustomerOtp
);

// Customer only: withhold OTP with reason (keeps project open, offers raise issue)
router.post(
  '/:code/withhold',
  authenticate,
  requireRole('customer'),
  validate(schema.withholdSchema),
  controller.withholdOtp
);

// Customer / Vendor / Admin: view completion photos/docs & OTP status (never exposes OTP value)
router.get(
  '/:code',
  authenticate,
  validate(schema.codeParamSchema),
  controller.getCompletionDetail
);

export default router;

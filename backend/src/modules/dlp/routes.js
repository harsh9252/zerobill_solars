import { Router } from 'express';
import { authenticate, requireRole, requirePermission } from '../../middlewares/auth.js';
import { loadVendor, checkVendorSuspension } from '../../middlewares/vendor.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();
const vendorGuard = [authenticate, requireRole('vendor'), loadVendor, checkVendorSuspension];
const dlpUpload = uploader({ folder: 'dlp', types: 'document', maxMB: 10 }).fields([
  { name: 'files', maxCount: 10 },
  { name: 'attachments', maxCount: 10 },
  { name: 'photos', maxCount: 10 },
]);

// Admin (dlp.manage)
router.get(
  '/admin',
  authenticate,
  requirePermission('dlp.manage'),
  validate(schema.listDlpSchema),
  controller.adminListRequests
);

router.get(
  '/admin/escalated',
  authenticate,
  requirePermission('dlp.manage'),
  validate(schema.listDlpSchema),
  controller.adminListEscalated
);

router.post(
  '/admin/:id/decide',
  authenticate,
  requirePermission('dlp.manage'),
  validate(schema.adminDecideDlpSchema),
  controller.adminDecideRequest
);

router.post(
  '/admin/:id/genuine',
  authenticate,
  requirePermission('dlp.manage'),
  validate(schema.adminGenuineDlpSchema),
  controller.adminMarkGenuine
);

router.post(
  '/admin/:id/fraud',
  authenticate,
  requirePermission('dlp.manage'),
  validate(schema.adminFraudDlpSchema),
  controller.adminMarkFraud
);

// Customer DLP records (active/expired) — both /records and /projects
router.get('/records', authenticate, requireRole('customer'), controller.listCustomerRecords);
router.get('/projects', authenticate, requireRole('customer'), controller.listCustomerRecords);

// Vendor assigned DLP requests
router.get('/assigned', ...vendorGuard, validate(schema.listDlpSchema), controller.vendorListAssigned);

// Customer & Vendor DLP service requests
router.get('/requests', authenticate, validate(schema.listDlpSchema), controller.listRequests);

router.post(
  '/requests',
  authenticate,
  requireRole('customer'),
  dlpUpload,
  validate(schema.createDlpRequestSchema),
  controller.createRequest
);

router.get('/requests/:id', authenticate, validate(schema.dlpIdParamSchema), controller.getRequestDetail);

router.patch(
  '/requests/:id/review',
  ...vendorGuard,
  validate(schema.dlpIdParamSchema),
  controller.vendorReviewRequest
);

router.post(
  '/requests/:id/resolve',
  ...vendorGuard,
  dlpUpload,
  validate(schema.vendorResolveDlpSchema),
  controller.vendorResolveRequest
);

router.post(
  '/requests/:id/respond',
  ...vendorGuard,
  dlpUpload,
  validate(schema.vendorRespondDlpSchema),
  controller.vendorRespondRequest
);

router.post(
  '/requests/:id/confirm',
  authenticate,
  requireRole('customer'),
  validate(schema.customerConfirmDlpSchema),
  controller.customerConfirmRequest
);

router.post(
  '/requests/:id/reject-resolution',
  authenticate,
  requireRole('customer'),
  validate(schema.customerRejectResolutionSchema),
  controller.customerRejectResolution
);

export default router;

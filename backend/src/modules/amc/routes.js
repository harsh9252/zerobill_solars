import { Router } from 'express';
import { authenticate, requireRole, requirePermission } from '../../middlewares/auth.js';
import { loadVendor, checkVendorSuspension } from '../../middlewares/vendor.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();
const vendorGuard = [authenticate, requireRole('vendor'), loadVendor, checkVendorSuspension];
const amcUpload = uploader({ folder: 'amc', types: 'document', maxMB: 10 }).fields([
  { name: 'files', maxCount: 10 },
  { name: 'photos', maxCount: 10 },
  { name: 'photos[]', maxCount: 10 },
  { name: 'attachments', maxCount: 10 },
  { name: 'report', maxCount: 1 },
]);
const reqUpload = uploader({ folder: 'requirements', types: 'document', maxMB: 10 }).fields([
  { name: 'photos', maxCount: 10 },
  { name: 'photos[]', maxCount: 10 },
  { name: 'files', maxCount: 10 },
]);

// Config & fixed plans
router.get('/config', controller.getConfig);
router.get('/plans', controller.listPlans);
router.post('/subscribe', authenticate, requireRole('customer'), validate(schema.subscribePlanSchema), controller.subscribePlan);

// Admin AMC management (dlp.manage)
router.get('/admin/plans', authenticate, requirePermission('dlp.manage'), controller.adminListPlans);
router.post(
  '/admin/plans',
  authenticate,
  requirePermission('dlp.manage'),
  validate(schema.adminCreatePlanSchema),
  controller.adminCreatePlan
);
router.put(
  '/admin/plans/:id',
  authenticate,
  requirePermission('dlp.manage'),
  validate(schema.adminUpdatePlanSchema),
  controller.adminUpdatePlan
);
router.get(
  '/admin/subscriptions',
  authenticate,
  requirePermission('dlp.manage'),
  validate(schema.listSubscriptionsSchema),
  controller.adminListSubscriptions
);
router.post(
  '/admin/subscriptions/:id/assign-vendor',
  authenticate,
  requirePermission('dlp.manage'),
  validate(schema.adminAssignVendorSchema),
  controller.adminAssignVendor
);
router.get('/admin/reports', authenticate, requirePermission('dlp.manage'), controller.adminListReports);

// Customer AMC requirements (reusing requirements + bidding pipeline with type='om')
router.post('/requirements', authenticate, requireRole('customer'), reqUpload, controller.createAmcRequirement);
router.get('/requirements', authenticate, requireRole('customer'), controller.listAmcRequirements);

// Customer subscriptions & renewals
router.get(
  '/subscriptions',
  authenticate,
  requireRole('customer'),
  validate(schema.listSubscriptionsSchema),
  controller.listCustomerSubscriptions
);
router.get('/subscriptions/:id', authenticate, validate(schema.idParamSchema), controller.getSubscriptionDetail);
router.post(
  '/subscriptions/:id/schedule-visit',
  authenticate,
  requireRole('customer'),
  amcUpload,
  validate(schema.customerScheduleVisitSchema),
  controller.customerScheduleVisit
);
router.post(
  '/subscriptions/:id/renew',
  authenticate,
  requireRole('customer'),
  validate(schema.renewSubscriptionSchema),
  controller.renewSubscription
);

// Vendor assigned AMC contracts & visit lifecycle
router.get('/assigned', ...vendorGuard, validate(schema.listSubscriptionsSchema), controller.listVendorAssigned);
router.post(
  '/visits/:id/schedule',
  ...vendorGuard,
  amcUpload,
  validate(schema.vendorScheduleVisitSchema),
  controller.vendorScheduleVisit
);
router.post(
  '/visits/:id/complete',
  ...vendorGuard,
  amcUpload,
  validate(schema.vendorCompleteVisitSchema),
  controller.vendorCompleteVisit
);
router.get('/visits/:id/report', authenticate, validate(schema.idParamSchema), controller.downloadVisitReport);

export default router;

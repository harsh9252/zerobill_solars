import { Router } from 'express';
import { authenticate, requireRole, requirePermission } from '../../middlewares/auth.js';
import { loadVendor, checkVendorSuspension } from '../../middlewares/vendor.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();
const vendorGuard = [authenticate, requireRole('vendor'), loadVendor, checkVendorSuspension];

const projectUpload = uploader({ folder: 'projects', types: 'document', maxMB: 10 }).fields([
  { name: 'photos', maxCount: 10 },
  { name: 'files', maxCount: 10 },
  { name: 'file', maxCount: 5 },
]);

// ============ ADMIN ROUTES (must come before /:code) ============

router.get(
  '/admin/summary',
  authenticate,
  requirePermission('projects.manage'),
  controller.adminProjectsSummary
);

router.get(
  '/admin',
  authenticate,
  requirePermission('projects.manage'),
  validate(schema.adminListProjectsSchema),
  controller.adminListProjects
);

router.get(
  '/admin/:code/agreement',
  authenticate,
  requirePermission('projects.manage'),
  validate(schema.codeParamSchema),
  controller.adminDownloadAgreement
);

router.get(
  '/admin/:code',
  authenticate,
  requirePermission('projects.manage'),
  validate(schema.codeParamSchema),
  controller.adminGetProject
);

router.post(
  '/admin/:code/reassign-vendor',
  authenticate,
  requirePermission('projects.manage'),
  validate(schema.reassignVendorSchema),
  controller.adminReassignVendor
);

// ============ VENDOR ROUTES (must come before /:code) ============

router.get(
  '/vendor/mine',
  ...vendorGuard,
  validate(schema.listMyProjectsSchema),
  controller.listVendorProjects
);

router.get(
  '/vendor/:code',
  ...vendorGuard,
  validate(schema.codeParamSchema),
  controller.getVendorProject
);

// ============ EXECUTION TRACKING, DOCUMENTS, SCHEDULE & CANCELLATION ============

router.post(
  '/:code/updates',
  ...vendorGuard,
  projectUpload,
  validate(schema.postUpdateSchema),
  controller.postVendorProjectUpdate
);

router.post(
  '/:code/documents',
  authenticate,
  projectUpload,
  validate(schema.uploadDocumentsSchema),
  controller.uploadProjectDocuments
);

router.patch(
  '/:code/milestones/:id',
  ...vendorGuard,
  projectUpload,
  validate(schema.updateMilestoneSchema),
  controller.updateVendorMilestone
);

router.patch(
  '/:code/schedule',
  ...vendorGuard,
  validate(schema.scheduleProjectSchema),
  controller.scheduleVendorProjectDates
);

router.post(
  '/:code/cancel',
  authenticate,
  requireRole('customer'),
  validate(schema.cancelProjectSchema),
  controller.cancelCustomerProject
);

// ============ UNIFIED AUTHENTICATED LIST & DETAIL ROUTES ============

router.get(
  '/',
  authenticate,
  validate(schema.listMyProjectsSchema),
  controller.listMyProjects
);

router.get(
  '/:code/agreement',
  authenticate,
  validate(schema.codeParamSchema),
  controller.downloadAgreement
);

router.get(
  '/:code',
  authenticate,
  validate(schema.codeParamSchema),
  controller.getProjectByCode
);

export default router;

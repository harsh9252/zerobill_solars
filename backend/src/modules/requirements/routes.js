import { Router } from 'express';
import { authenticate, requireRole, requirePermission } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();

const requirementUpload = uploader({ folder: 'requirements', types: 'document', maxMB: 10 }).fields([
  { name: 'photos', maxCount: 10 },
  { name: 'photos[]', maxCount: 10 },
  { name: 'electricityBills', maxCount: 12 },
  { name: 'electricityBills[]', maxCount: 12 },
]);

// ============ ADMIN ROUTES (must come before /:id) ============

router.get(
  '/admin/summary',
  authenticate,
  requirePermission('requirements.review'),
  controller.adminRequirementsSummary
);

router.get(
  '/admin',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.adminListRequirementsSchema),
  controller.adminListRequirements
);

router.get(
  '/admin/:id',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.idParamSchema),
  controller.adminGetRequirement
);

router.patch(
  '/admin/:id',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.adminModifySchema),
  controller.adminModifyRequirement
);

router.post(
  '/admin/:id/notes',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.adminNoteSchema),
  controller.adminAddNote
);

router.post(
  '/admin/:id/start-review',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.idParamSchema),
  controller.adminStartReview
);

router.post(
  '/admin/:id/request-changes',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.adminRequestChangesSchema),
  controller.adminRequestChanges
);

router.post(
  '/admin/:id/estimate',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.adminEstimateSchema),
  controller.adminEstimateCapacity
);

router.post(
  '/admin/:id/approve',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.adminApproveSchema),
  controller.adminApproveRequirement
);

router.post(
  '/admin/:id/reject',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.adminRejectSchema),
  controller.adminRejectRequirement
);

router.patch(
  '/admin/:id/deadline',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.adminDeadlineSchema),
  controller.adminUpdateDeadline
);

router.post(
  '/admin/:id/cancel',
  authenticate,
  requirePermission('requirements.review'),
  validate(schema.adminCancelSchema),
  controller.adminCancelRequirement
);

// ============ CUSTOMER ROUTES ============

router.post(
  '/',
  authenticate,
  requireRole('customer'),
  requirementUpload,
  controller.createRequirement
);

router.get(
  '/',
  authenticate,
  requireRole('customer'),
  validate(schema.listMyRequirementsSchema),
  controller.listMyRequirements
);

router.get(
  '/:id',
  authenticate,
  requireRole('customer'),
  validate(schema.idParamSchema),
  controller.getMyRequirement
);

router.put(
  '/:id',
  authenticate,
  requireRole('customer'),
  validate(schema.idParamSchema),
  requirementUpload,
  controller.updateMyRequirement
);

router.delete(
  '/:id/files/:fileId',
  authenticate,
  requireRole('customer'),
  validate(schema.fileParamSchema),
  controller.deleteRequirementFile
);

router.post(
  '/:id/notes',
  authenticate,
  requireRole('customer'),
  validate(schema.customerNoteSchema),
  controller.addCustomerNote
);

router.post(
  '/:id/cancel',
  authenticate,
  requireRole('customer'),
  validate(schema.cancelRequirementSchema),
  controller.cancelMyRequirement
);

router.post(
  '/:id/duplicate',
  authenticate,
  requireRole('customer'),
  validate(schema.idParamSchema),
  controller.duplicateMyRequirement
);

export default router;

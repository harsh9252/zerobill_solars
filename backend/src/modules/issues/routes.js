import { Router } from 'express';
import { authenticate, requireRole, requirePermission } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();
const issueUpload = uploader({ folder: 'issues', types: 'document', maxMB: 10 }).fields([
  { name: 'attachments', maxCount: 10 },
  { name: 'files', maxCount: 10 },
]);

// ============ ADMIN ROUTES (must come before /:id) ============

router.get(
  '/admin/summary',
  authenticate,
  requirePermission('issues.manage'),
  controller.adminIssuesSummary
);

router.get(
  '/admin/assignees',
  authenticate,
  requirePermission('issues.manage'),
  controller.adminListAssignees
);

router.get(
  '/admin',
  authenticate,
  requirePermission('issues.manage'),
  validate(schema.adminListIssuesSchema),
  controller.adminListIssues
);

router.get(
  '/admin/:id',
  authenticate,
  requirePermission('issues.manage'),
  validate(schema.issueIdParamSchema),
  controller.adminGetIssue
);

router.post(
  '/admin/:id/assign',
  authenticate,
  requirePermission('issues.manage'),
  validate(schema.adminAssignSchema),
  controller.adminAssignIssue
);

router.post(
  '/admin/:id/status',
  authenticate,
  requirePermission('issues.manage'),
  validate(schema.adminStatusSchema),
  controller.adminUpdateStatus
);

router.post(
  '/admin/:id/resolve',
  authenticate,
  requirePermission('issues.manage'),
  validate(schema.resolveIssueSchema),
  controller.adminResolveIssue
);

router.post(
  '/admin/:id/mediate',
  authenticate,
  requirePermission('issues.manage'),
  validate(schema.adminMediateSchema),
  controller.adminMediateIssue
);

// ============ CUSTOMER & VENDOR ROUTES ============

router.post(
  '/',
  authenticate,
  requireRole('customer'),
  issueUpload,
  validate(schema.createIssueSchema),
  controller.createIssue
);

router.get(
  '/',
  authenticate,
  validate(schema.listIssuesSchema),
  controller.listMyIssues
);

router.get(
  '/:id',
  authenticate,
  validate(schema.issueIdParamSchema),
  controller.getIssueDetail
);

router.post(
  '/:id/comments',
  authenticate,
  validate(schema.addCommentSchema),
  controller.addComment
);

router.post(
  '/:id/reopen',
  authenticate,
  validate(schema.reopenIssueSchema),
  controller.reopenIssue
);

router.post(
  '/:id/resolve',
  authenticate,
  validate(schema.resolveIssueSchema),
  controller.resolveIssue
);

export default router;

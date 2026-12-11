import { Router } from 'express';
import { authenticate, requireRole, requirePermission } from '../../middlewares/auth.js';
import { loadVendor, checkVendorSuspension, requireApprovedVendor } from '../../middlewares/vendor.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();

const vendorGuard = [authenticate, requireRole('vendor'), loadVendor, checkVendorSuspension, requireApprovedVendor];
const bidUpload = uploader({ folder: 'bids', types: 'document', maxMB: 10 }).fields([
  { name: 'documents', maxCount: 10 },
  { name: 'documents[]', maxCount: 10 },
  { name: 'file', maxCount: 5 },
]);

// ============ VENDOR OPPORTUNITY & BID ROUTES ============

router.get(
  '/opportunities',
  ...vendorGuard,
  validate(schema.listOpportunitiesSchema),
  controller.listOpportunities
);

router.get(
  '/opportunities/:id',
  ...vendorGuard,
  validate(schema.idParamSchema),
  controller.getOpportunity
);

router.post(
  '/opportunities/:id/save',
  ...vendorGuard,
  validate(schema.idParamSchema),
  controller.saveOpportunity
);

router.delete(
  '/opportunities/:id/save',
  ...vendorGuard,
  validate(schema.idParamSchema),
  controller.unsaveOpportunity
);

router.post(
  '/opportunities/:id/report',
  ...vendorGuard,
  validate(schema.reportOpportunitySchema),
  controller.reportOpportunity
);

router.get(
  '/mine',
  ...vendorGuard,
  validate(schema.listMyBidsSchema),
  controller.listMyBids
);

router.post(
  '/info-requests/:id/reply',
  ...vendorGuard,
  validate(schema.replyInfoRequestSchema),
  controller.replyInfoRequest
);

// ============ ADMIN ROUTES (must come before /:id) ============

router.get(
  '/admin/summary',
  authenticate,
  requirePermission('bids.verify'),
  controller.adminBidsSummary
);

router.get(
  '/admin/pending',
  authenticate,
  requirePermission('bids.verify'),
  validate(schema.adminListBidsSchema),
  controller.adminListPendingBids
);

router.get(
  '/admin',
  authenticate,
  requirePermission('bids.verify'),
  validate(schema.adminListBidsSchema),
  controller.adminListBids
);

router.get(
  '/admin/:id',
  authenticate,
  requirePermission('bids.verify'),
  validate(schema.idParamSchema),
  controller.adminGetBid
);

router.post(
  '/admin/:id/approve',
  authenticate,
  requirePermission('bids.verify'),
  validate(schema.idParamSchema),
  controller.adminApproveBid
);

router.post(
  '/admin/:id/reject',
  authenticate,
  requirePermission('bids.verify'),
  validate(schema.adminRejectBidSchema),
  controller.adminRejectBid
);

router.patch(
  '/admin/requirements/:id/extend-bidding',
  authenticate,
  requirePermission('bids.verify'),
  validate(schema.adminExtendBiddingSchema),
  controller.adminExtendBidding
);

// ============ CUSTOMER ROUTES ============

router.get(
  '/requirement/:requirementId',
  authenticate,
  requireRole('customer'),
  validate(schema.customerListBidsSchema),
  controller.customerListBids
);

router.post(
  '/requirement/:requirementId/unlock',
  authenticate,
  requireRole('customer'),
  validate(schema.requirementIdParamSchema),
  controller.unlockBids
);

router.get(
  '/vendor/:vendorId/profile',
  authenticate,
  requireRole('customer'),
  validate(schema.vendorIdParamSchema),
  controller.getVendorProfileForCustomer
);

// ============ VENDOR BID CRUD & CUSTOMER BID ACTIONS ============

router.post(
  '/',
  ...vendorGuard,
  bidUpload,
  controller.createBid
);

router.put(
  '/:id',
  ...vendorGuard,
  validate(schema.idParamSchema),
  bidUpload,
  controller.updateBid
);

router.delete(
  '/:id',
  ...vendorGuard,
  validate(schema.idParamSchema),
  controller.withdrawBid
);

router.post(
  '/:id/shortlist',
  authenticate,
  requireRole('customer'),
  validate(schema.idParamSchema),
  controller.shortlistBid
);

router.delete(
  '/:id/shortlist',
  authenticate,
  requireRole('customer'),
  validate(schema.idParamSchema),
  controller.unshortlistBid
);

router.post(
  '/:id/reject',
  authenticate,
  requireRole('customer'),
  validate(schema.customerRejectBidSchema),
  controller.customerRejectBid
);

router.post(
  '/:id/request-info',
  authenticate,
  requireRole('customer'),
  validate(schema.customerRequestInfoSchema),
  controller.requestBidInfo
);

router.post(
  '/:id/finalize',
  authenticate,
  requireRole('customer'),
  validate(schema.finalizeBidSchema),
  controller.finalizeBid
);

export default router;

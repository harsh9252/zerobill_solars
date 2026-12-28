import { Router } from 'express';
import { authenticate, requireRole, requirePermission } from '../../middlewares/auth.js';
import { loadVendor, checkVendorSuspension } from '../../middlewares/vendor.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();
const proofUpload = uploader({ folder: 'payments', types: 'document', maxMB: 10 }).single('file');
const vendorGuard = [authenticate, requireRole('vendor'), loadVendor, checkVendorSuspension];

// Payment gateway webhook (signature verified inside adapter)
router.post('/webhook', controller.paymentWebhook);

// Razorpay order & verification endpoints
router.post('/razorpay/order', authenticate, controller.createRazorpayOrder);
router.post('/razorpay/verify', authenticate, controller.verifyRazorpayPayment);

// Admin routes
router.get(
  '/admin/summary',
  authenticate,
  requirePermission('payments.verify'),
  controller.adminSummary
);

router.get(
  '/admin/pending',
  authenticate,
  requirePermission('payments.verify'),
  validate(schema.adminListPaymentsSchema),
  controller.adminListPendingPayments
);

router.get(
  '/admin',
  authenticate,
  requirePermission('payments.verify'),
  validate(schema.adminListPaymentsSchema),
  controller.adminListPayments
);

router.post(
  '/admin/:id/verify',
  authenticate,
  requirePermission('payments.verify'),
  validate(schema.idParamSchema),
  controller.adminVerifyPayment
);

router.post(
  '/admin/:id/reject',
  authenticate,
  requirePermission('payments.verify'),
  validate(schema.rejectPaymentSchema),
  controller.adminRejectPayment
);

router.get(
  '/admin/settlements',
  authenticate,
  requirePermission('settlements.release'),
  validate(schema.adminListSettlementsSchema),
  controller.adminListSettlements
);

router.post(
  '/admin/settlements/release',
  authenticate,
  requirePermission('settlements.release'),
  validate(schema.releaseSettlementSchema),
  controller.adminReleaseSettlement
);

router.get(
  '/admin/wallets',
  authenticate,
  requirePermission('settlements.release'),
  controller.adminListWallets
);

router.get(
  '/admin/wallets/:vendorId',
  authenticate,
  requirePermission('settlements.release'),
  validate(schema.vendorIdParamSchema),
  controller.adminGetWalletDetail
);

router.get(
  '/admin/ledger',
  authenticate,
  requirePermission('payments.verify'),
  controller.adminGetLedger
);

router.get(
  '/admin/invoices',
  authenticate,
  requirePermission('payments.verify'),
  validate(schema.listInvoicesSchema),
  controller.adminListInvoices
);

router.get(
  '/admin/refunds',
  authenticate,
  requirePermission('payments.verify'),
  controller.adminListRefunds
);

router.post(
  '/admin/refund',
  authenticate,
  requirePermission('payments.verify'),
  validate(schema.refundSchema),
  controller.adminCreateRefund
);

// Vendor summary & receipt confirmation
router.get('/vendor/summary', ...vendorGuard, controller.getVendorSummary);
router.post(
  '/vendor/settlements/:id/confirm',
  ...vendorGuard,
  validate(schema.idParamSchema),
  controller.confirmVendorSettlement
);

// Customer & vendor routes
router.get(
  '/mine',
  authenticate,
  validate(schema.listMyPaymentsSchema),
  controller.listMyPayments
);

router.get(
  '/invoices',
  authenticate,
  validate(schema.listInvoicesSchema),
  controller.listMyInvoices
);

router.get(
  '/invoices/:id/pdf',
  authenticate,
  validate(schema.idParamSchema),
  controller.downloadInvoicePdf
);

router.get(
  '/project/:code',
  authenticate,
  validate(schema.projectCodeParamSchema),
  controller.getProjectPayments
);

router.post(
  '/fee',
  authenticate,
  validate(schema.payFeeSchema),
  controller.payFee
);

router.post(
  '/milestone/:id/pay',
  authenticate,
  requireRole('customer'),
  proofUpload,
  validate(schema.payMilestoneSchema),
  controller.payMilestone
);

router.post(
  '/milestone/:id/proof',
  authenticate,
  requireRole('customer'),
  proofUpload,
  validate(schema.submitProofSchema),
  controller.submitMilestoneProof
);

// Backward-compatible schedule pay endpoint used in Phase 9
router.post(
  '/schedules/:scheduleId/pay',
  authenticate,
  requireRole('customer'),
  proofUpload,
  validate(schema.payScheduleSchema),
  controller.payMilestoneSchedule
);

export default router;

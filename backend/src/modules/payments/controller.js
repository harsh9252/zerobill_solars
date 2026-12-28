import { ok, created, asyncHandler } from '../../utils/response.js';
import { parsePagination, paged } from '../../utils/pagination.js';
import { audit } from '../../services/audit.js';
import * as paymentService from './service.js';

export const getProjectPayments = asyncHandler(async (req, res) => {
  const data = await paymentService.getProjectPayments(req.user, req.params.code);
  ok(res, data, 'Project payments retrieved');
});

export const payMilestone = asyncHandler(async (req, res) => {
  const proofFile = req.file || (Array.isArray(req.files) ? req.files[0] : null);
  const result = await paymentService.payMilestoneSchedule(
    req.user.id,
    Number(req.params.id),
    req.body,
    proofFile
  );
  created(
    res,
    result,
    result.status === 'verified'
      ? 'Payment verified successfully'
      : result.status === 'pending'
        ? 'Payment order created'
        : 'Payment proof submitted'
  );
});

export const submitMilestoneProof = asyncHandler(async (req, res) => {
  const proofFile = req.file || (Array.isArray(req.files) ? req.files[0] : null);
  const result = await paymentService.submitMilestoneProof(
    req.user.id,
    Number(req.params.id),
    req.body,
    proofFile
  );
  created(res, result, 'Payment proof submitted for verification');
});

export const payMilestoneSchedule = asyncHandler(async (req, res) => {
  const proofFile = req.file || (Array.isArray(req.files) ? req.files[0] : null);
  const result = await paymentService.payMilestoneSchedule(
    req.user.id,
    Number(req.params.scheduleId),
    req.body,
    proofFile
  );
  created(res, result, result.status === 'verified' ? 'Payment verified successfully' : 'Payment proof submitted');
});

export const paymentWebhook = asyncHandler(async (req, res) => {
  const result = await paymentService.handlePaymentWebhook({
    rawBody: req.rawBody,
    body: req.body,
    headers: req.headers,
  });
  ok(res, result, 'Webhook processed');
});

export const createRazorpayOrder = asyncHandler(async (req, res) => {
  const result = await paymentService.createRazorpayOrder(req.body || {});
  created(res, result, 'Razorpay order created');
});

export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  const result = await paymentService.verifyRazorpayPayment({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });
  ok(res, result, 'Razorpay payment verified');
});

export const payFee = asyncHandler(async (req, res) => {
  const result = await paymentService.payNonProjectFee(req.user.id, req.body);
  created(res, result, result.status === 'verified' ? 'Fee payment verified' : 'Fee payment proof submitted');
});

export const listMyPayments = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, feeType } = req.query;
  const { items, total } = await paymentService.listMyPayments(req.user, { status, feeType, page, limit });
  return paged(res, { items, page, limit, total, message: 'Payments retrieved' });
});

export const listMyInvoices = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { invoiceType, projectCode } = req.query;
  const { items, total } = await paymentService.listMyInvoices(req.user, {
    invoiceType,
    projectCode,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Invoices retrieved' });
});

export const downloadInvoicePdf = asyncHandler(async (req, res) => {
  const { fullPath, filename } = await paymentService.getInvoicePdfFile(req.user, Number(req.params.id));
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  res.sendFile(fullPath);
});

export const getVendorSummary = asyncHandler(async (req, res) => {
  const data = await paymentService.getVendorPaymentSummary(req.vendor.id);
  ok(res, data, 'Vendor payment summary retrieved');
});

export const confirmVendorSettlement = asyncHandler(async (req, res) => {
  const data = await paymentService.confirmVendorSettlement(req.vendor.id, Number(req.params.id));
  ok(res, data, 'Settlement receipt confirmed');
});

// ============ ADMIN CONTROLLERS ============

export const adminListPayments = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, feeType, method, projectCode, search } = req.query;
  const { items, total } = await paymentService.adminListPayments({
    status,
    feeType,
    method,
    projectCode,
    search,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Admin payments retrieved' });
});

export const adminListPendingPayments = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { feeType, projectCode, search } = req.query;
  const { items, total } = await paymentService.adminListPayments({
    status: 'proof_submitted',
    feeType,
    projectCode,
    search,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Pending payment proofs retrieved' });
});

export const adminSummary = asyncHandler(async (_req, res) => {
  const data = await paymentService.adminPendingCount();
  ok(res, data, 'Payment summary retrieved');
});

export const adminVerifyPayment = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const result = await paymentService.adminVerifyPayment(id, req.user.id);
  await audit({
    actorId: req.user.id,
    action: 'payment.verify',
    entity: 'payment',
    entityId: String(id),
    before: result.before,
    after: result.after,
    ip: req.ip,
  });
  ok(res, result.after, 'Payment verified');
});

export const adminRejectPayment = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const result = await paymentService.adminRejectPayment(id, req.user.id, req.body.reason);
  await audit({
    actorId: req.user.id,
    action: 'payment.reject',
    entity: 'payment',
    entityId: String(id),
    before: result.before,
    after: result.after,
    ip: req.ip,
  });
  ok(res, result.after, 'Payment rejected');
});

export const adminListSettlements = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, projectCode, vendorId } = req.query;
  const { items, total } = await paymentService.adminListSettlements({
    status,
    projectCode,
    vendorId,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Settlements retrieved' });
});

export const adminReleaseSettlement = asyncHandler(async (req, res) => {
  const result = await paymentService.adminReleaseSettlement(req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'settlement.release',
    entity: 'settlement',
    entityId: req.body.settlementId
      ? String(req.body.settlementId)
      : req.body.projectCode || String(req.body.milestoneId || req.body.scheduleId),
    after: {
      releasedCount: result.releasedCount,
      totalNetReleased: result.totalNetReleased,
      totalPlatformFeeDeducted: result.totalPlatformFeeDeducted,
    },
    ip: req.ip,
  });
  ok(res, result, 'Settlement released to vendor wallet');
});

export const adminListWallets = asyncHandler(async (_req, res) => {
  const data = await paymentService.adminListVendorWallets();
  ok(res, data, 'Vendor wallets retrieved');
});

export const adminGetWalletDetail = asyncHandler(async (req, res) => {
  const data = await paymentService.adminGetVendorWalletDetail(Number(req.params.vendorId));
  ok(res, data, 'Vendor wallet details retrieved');
});

export const adminGetLedger = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const data = await paymentService.adminGetLedgerSummary({
    projectCode: req.query.projectCode,
    page,
    limit,
  });
  ok(res, data, 'Platform fee ledger and reconciliation retrieved');
});

export const adminListInvoices = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { invoiceType, projectCode } = req.query;
  const { items, total } = await paymentService.adminListInvoices({
    invoiceType,
    projectCode,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Invoices retrieved' });
});

export const adminListRefunds = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { items, total } = await paymentService.adminListRefunds({ page, limit });
  return paged(res, { items, page, limit, total, message: 'Refunds retrieved' });
});

export const adminCreateRefund = asyncHandler(async (req, res) => {
  const result = await paymentService.adminCreateRefund(req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'payment.refund',
    entity: 'payment',
    entityId: String(req.body.paymentId),
    before: result.before,
    after: result.after,
    ip: req.ip,
  });
  created(res, result.after, 'Refund processed');
});

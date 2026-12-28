import { ok, created, asyncHandler } from '../../utils/response.js';
import { parsePagination, paged } from '../../utils/pagination.js';
import { audit } from '../../services/audit.js';
import * as schema from './schema.js';
import * as bidService from './service.js';

function extractBidFiles(req) {
  const files = req.files || {};
  return [
    ...(files.documents || []),
    ...(files['documents[]'] || []),
    ...(files.file || []),
    ...(Array.isArray(files) ? files : []),
  ];
}

// ============ VENDOR CONTROLLERS ============

export const listOpportunities = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { type, city, state, propertyType, minKw, maxKw, search, savedOnly } = req.query;
  const { items, total } = await bidService.listVendorOpportunities(req.vendor.id, {
    type,
    city,
    state,
    propertyType,
    minKw,
    maxKw,
    search,
    savedOnly,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Opportunities retrieved' });
});

export const getOpportunity = asyncHandler(async (req, res) => {
  const detail = await bidService.getVendorOpportunityDetail(req.vendor.id, req.params.id);
  ok(res, detail, 'Opportunity details retrieved');
});

export const saveOpportunity = asyncHandler(async (req, res) => {
  const data = await bidService.saveVendorOpportunity(req.vendor.id, req.params.id, true);
  ok(res, data, 'Opportunity saved');
});

export const unsaveOpportunity = asyncHandler(async (req, res) => {
  const data = await bidService.saveVendorOpportunity(req.vendor.id, req.params.id, false);
  ok(res, data, 'Opportunity removed from saved');
});

export const reportOpportunity = asyncHandler(async (req, res) => {
  const data = await bidService.reportOpportunity(req.vendor.id, req.user.id, req.params.id, req.body);
  created(res, data, 'Report submitted');
});

export const createBid = asyncHandler(async (req, res) => {
  const normalized = schema.normalizeBidInput(req.body);
  const parsed = schema.createBidBodySchema.parse(normalized);
  const uploadedFiles = extractBidFiles(req);
  const bid = await bidService.createBid(req.vendor.id, parsed, uploadedFiles);
  created(res, bid, 'Bid submitted for verification');
});

export const updateBid = asyncHandler(async (req, res) => {
  const normalized = schema.normalizeBidInput(req.body);
  const parsed = schema.updateBidBodySchema.parse(normalized);
  const uploadedFiles = extractBidFiles(req);
  const bid = await bidService.updateBid(req.vendor.id, req.params.id, parsed, uploadedFiles);
  ok(res, bid, 'Bid updated and resubmitted for verification');
});

export const withdrawBid = asyncHandler(async (req, res) => {
  const data = await bidService.withdrawBid(req.vendor.id, req.params.id);
  ok(res, data, 'Bid withdrawn');
});

export const listMyBids = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, type } = req.query;
  const { items, total } = await bidService.listVendorBids(req.vendor.id, {
    status,
    type,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Vendor bids retrieved' });
});

export const replyInfoRequest = asyncHandler(async (req, res) => {
  const data = await bidService.replyBidInfoRequest(req.vendor.id, req.params.id, req.body.answer);
  ok(res, data, 'Reply sent');
});

// ============ ADMIN CONTROLLERS ============

export const adminBidsSummary = asyncHandler(async (_req, res) => {
  const data = await bidService.adminBidsSummary();
  ok(res, data, 'Bids summary retrieved');
});

export const adminListPendingBids = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { type, propertyType, requirementId, search } = req.query;
  const { items, total } = await bidService.adminListBids({
    status: 'pending_verification',
    type,
    propertyType,
    requirementId,
    search,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Pending bids retrieved' });
});

export const adminListBids = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, type, propertyType, requirementId, search } = req.query;
  const { items, total } = await bidService.adminListBids({
    status: status || 'all',
    type,
    propertyType,
    requirementId,
    search,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Bids retrieved' });
});

export const adminGetBid = asyncHandler(async (req, res) => {
  const detail = await bidService.adminGetBidDetail(req.params.id);
  ok(res, detail, 'Bid details retrieved');
});

export const adminApproveBid = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await bidService.adminApproveBid(id, req.user.id);

  await audit({
    actorId: req.user.id,
    action: 'bid.approve',
    entity: 'bid',
    entityId: String(id),
    before: result.before,
    after: { status: 'verified' },
    ip: req.ip,
  });

  ok(res, result.after, 'Bid verified and published to customer');
});

export const adminRejectBid = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await bidService.adminRejectBid(id, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'bid.reject',
    entity: 'bid',
    entityId: String(id),
    before: result.before,
    after: { status: 'rejected', reason: req.body.reason },
    ip: req.ip,
  });

  ok(res, result.after, 'Bid rejected');
});

export const adminExtendBidding = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await bidService.adminExtendBiddingDeadline(id, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'requirement.extend_bidding',
    entity: 'requirement',
    entityId: String(id),
    before: result.before,
    after: { biddingDeadline: result.after.biddingDeadline },
    ip: req.ip,
  });

  ok(res, result.after, 'Bidding deadline extended');
});

// ============ CUSTOMER CONTROLLERS ============

export const customerListBids = asyncHandler(async (req, res) => {
  const { sort, includeRejected } = req.query;
  const data = await bidService.listCustomerRequirementBids(req.user.id, req.params.requirementId, {
    sort,
    includeRejected,
  });
  ok(res, data, 'Bids retrieved');
});

export const unlockBids = asyncHandler(async (req, res) => {
  const data = await bidService.unlockRequirementBids(req.user.id, req.params.requirementId, req.body || {});
  ok(res, data, data.alreadyUnlocked ? 'Bids already unlocked' : 'All bids unlocked');
});

export const shortlistBid = asyncHandler(async (req, res) => {
  const data = await bidService.shortlistBid(req.user.id, req.params.id, true);
  ok(res, data, 'Bid shortlisted');
});

export const unshortlistBid = asyncHandler(async (req, res) => {
  const data = await bidService.shortlistBid(req.user.id, req.params.id, false);
  ok(res, data, 'Bid removed from shortlist');
});

export const customerRejectBid = asyncHandler(async (req, res) => {
  const data = await bidService.customerRejectBid(req.user.id, req.params.id, req.body);
  ok(res, data, 'Bid rejected');
});

export const requestBidInfo = asyncHandler(async (req, res) => {
  const data = await bidService.customerRequestBidInfo(req.user.id, req.params.id, req.body);
  created(res, data, 'Question sent to vendor');
});

export const getVendorProfileForCustomer = asyncHandler(async (req, res) => {
  const data = await bidService.getVendorPublicProfileForCustomer(req.user.id, req.params.vendorId);
  ok(res, data, 'Vendor profile retrieved');
});

export const finalizeBid = asyncHandler(async (req, res) => {
  const data = await bidService.finalizeBid(req.user.id, req.params.id, req.body || {});
  created(
    res,
    data,
    data?.type === 'amc' ? 'Vendor finalized and AMC subscription created' : 'Vendor finalized and project created'
  );
});

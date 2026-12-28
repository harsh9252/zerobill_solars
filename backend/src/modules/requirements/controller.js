import { ok, created, asyncHandler } from '../../utils/response.js';
import { parsePagination, paged } from '../../utils/pagination.js';
import { audit } from '../../services/audit.js';
import * as schema from './schema.js';
import * as reqService from './service.js';

function extractUploadedFiles(req) {
  const files = req.files || {};
  const photos = [
    ...(files.photos || []),
    ...(files['photos[]'] || []),
    ...(Array.isArray(files) ? files : []),
  ];
  const electricityBills = [
    ...(files.electricityBills || []),
    ...(files['electricityBills[]'] || []),
  ];
  return { photos, electricityBills };
}

// ============ CUSTOMER CONTROLLERS ============

export const createRequirement = asyncHandler(async (req, res) => {
  const normalized = schema.normalizeRequirementInput(req.body);
  const parsed = schema.createRequirementBodySchema.parse(normalized);
  const uploaded = extractUploadedFiles(req);
  const detail = await reqService.createRequirement(req.user.id, parsed, uploaded);
  created(res, detail, 'Requirement submitted');
});

export const listMyRequirements = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, type } = req.query;
  const { items, total } = await reqService.listCustomerRequirements(req.user.id, {
    status,
    type,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Requirements retrieved' });
});

export const getMyRequirement = asyncHandler(async (req, res) => {
  const detail = await reqService.getCustomerRequirementDetail(req.user.id, req.params.id);
  ok(res, detail, 'Requirement retrieved');
});

export const updateMyRequirement = asyncHandler(async (req, res) => {
  const normalized = schema.normalizeRequirementInput(req.body);
  const parsed = schema.updateRequirementBodySchema.parse(normalized);
  const uploaded = extractUploadedFiles(req);
  const detail = await reqService.updateCustomerRequirement(req.user.id, req.params.id, parsed, uploaded);
  ok(res, detail, 'Requirement updated');
});

export const deleteRequirementFile = asyncHandler(async (req, res) => {
  const data = await reqService.deleteRequirementFile(req.user.id, req.params.id, req.params.fileId);
  ok(res, data, 'File deleted');
});

export const addCustomerNote = asyncHandler(async (req, res) => {
  const data = await reqService.addCustomerNote(req.user.id, req.params.id, req.body.note);
  created(res, data, 'Note added');
});

export const cancelMyRequirement = asyncHandler(async (req, res) => {
  const detail = await reqService.cancelCustomerRequirement(req.user.id, req.params.id, req.body);
  ok(res, detail, 'Requirement cancelled');
});

export const duplicateMyRequirement = asyncHandler(async (req, res) => {
  const detail = await reqService.duplicateCustomerRequirement(req.user.id, req.params.id);
  created(res, detail, 'Requirement duplicated');
});

// ============ ADMIN CONTROLLERS ============

export const adminRequirementsSummary = asyncHandler(async (req, res) => {
  const data = await reqService.adminRequirementsSummary();
  ok(res, data, 'Requirements summary retrieved');
});

export const adminListRequirements = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, city, state, propertyType, type, capacityPath, search } = req.query;
  const { items, total } = await reqService.adminListRequirements({
    status,
    city,
    state,
    propertyType,
    type,
    capacityPath,
    search,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Requirements retrieved' });
});

export const adminGetRequirement = asyncHandler(async (req, res) => {
  const detail = await reqService.adminGetRequirementDetail(req.params.id);
  ok(res, detail, 'Requirement details retrieved');
});

export const adminModifyRequirement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await reqService.adminModifyRequirement(id, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'requirement.modify',
    entity: 'requirement',
    entityId: String(id),
    before: result.before,
    after: req.body,
    ip: req.ip,
  });

  ok(res, result.after, 'Requirement updated');
});

export const adminAddNote = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const note = await reqService.adminAddNote(id, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'requirement.note',
    entity: 'requirement',
    entityId: String(id),
    after: req.body,
    ip: req.ip,
  });

  created(res, note, 'Note added');
});

export const adminStartReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await reqService.adminStartReview(id, req.user.id);

  await audit({
    actorId: req.user.id,
    action: 'requirement.start_review',
    entity: 'requirement',
    entityId: String(id),
    before: result.before,
    after: { status: 'under_review' },
    ip: req.ip,
  });

  ok(res, result.after, 'Requirement is now under review');
});

export const adminRequestChanges = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await reqService.adminRequestChanges(id, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'requirement.request_changes',
    entity: 'requirement',
    entityId: String(id),
    before: result.before,
    after: { status: 'needs_changes', message: req.body.message },
    ip: req.ip,
  });

  ok(res, result.after, 'Changes requested');
});

export const adminEstimateCapacity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await reqService.adminEstimateCapacity(id, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'requirement.estimate',
    entity: 'requirement',
    entityId: String(id),
    before: result.before,
    after: req.body,
    ip: req.ip,
  });

  ok(res, result.after, 'Capacity estimate saved');
});

export const adminApproveRequirement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await reqService.adminApproveRequirement(id, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'requirement.approve',
    entity: 'requirement',
    entityId: String(id),
    before: result.before,
    after: {
      status: 'open_for_bidding',
      biddingDeadline: result.after.biddingDeadline,
      eligibleVendorsCount: result.eligibleVendorsCount,
    },
    ip: req.ip,
  });

  ok(
    res,
    { ...result.after, eligibleVendorsCount: result.eligibleVendorsCount },
    'Requirement approved and published to eligible vendors'
  );
});

export const adminRejectRequirement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await reqService.adminRejectRequirement(id, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'requirement.reject',
    entity: 'requirement',
    entityId: String(id),
    before: result.before,
    after: { status: 'rejected', reason: req.body.reason },
    ip: req.ip,
  });

  ok(res, result.after, 'Requirement rejected');
});

export const adminUpdateDeadline = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await reqService.adminUpdateDeadline(id, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'requirement.deadline_update',
    entity: 'requirement',
    entityId: String(id),
    before: result.before,
    after: { biddingDeadline: result.after.biddingDeadline },
    ip: req.ip,
  });

  ok(res, result.after, 'Bidding deadline updated');
});

export const adminCancelRequirement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await reqService.adminCancelRequirement(id, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'requirement.cancel',
    entity: 'requirement',
    entityId: String(id),
    before: result.before,
    after: { status: 'cancelled', reason: req.body?.reason },
    ip: req.ip,
  });

  ok(res, result.after, 'Requirement cancelled');
});

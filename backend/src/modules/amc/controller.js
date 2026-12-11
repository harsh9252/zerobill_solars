import { ok, created, asyncHandler } from '../../utils/response.js';
import { parsePagination, paged } from '../../utils/pagination.js';
import { audit } from '../../services/audit.js';
import * as reqSchema from '../requirements/schema.js';
import * as reqService from '../requirements/service.js';
import * as service from './service.js';

function extractUploadedFiles(req) {
  if (Array.isArray(req.files)) return req.files;
  const files = req.files || {};
  return [
    ...(files.files || []),
    ...(files.photos || []),
    ...(files['photos[]'] || []),
    ...(files.attachments || []),
    ...(files.report ? (Array.isArray(files.report) ? files.report : [files.report]) : []),
  ];
}

// ============ CONFIG & PLANS ============

export const getConfig = asyncHandler(async (_req, res) => {
  const data = await service.getAmcConfig();
  ok(res, data, 'AMC config retrieved');
});

export const listPlans = asyncHandler(async (_req, res) => {
  const data = await service.listPublicAmcPlans();
  ok(res, data, 'AMC plans retrieved');
});

export const subscribePlan = asyncHandler(async (req, res) => {
  const data = await service.subscribeToPlan(req.user.id, req.body);
  created(res, data, 'AMC plan subscription created');
});

// ============ CUSTOMER REQUIREMENTS & SUBSCRIPTIONS ============

export const createAmcRequirement = asyncHandler(async (req, res) => {
  const normalized = reqSchema.normalizeRequirementInput({ ...req.body, type: 'om' });
  const parsed = reqSchema.createRequirementBodySchema.parse(normalized);
  const photos = extractUploadedFiles(req);
  const detail = await reqService.createRequirement(req.user.id, parsed, { photos, electricityBills: [] });
  created(res, detail, 'AMC requirement submitted');
});

export const listAmcRequirements = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { items, total } = await service.listCustomerAmcRequirements(req.user.id, {
    status: req.query.status,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'AMC requirements retrieved' });
});

export const listCustomerSubscriptions = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination({ limit: 50, ...req.query });
  const { items, total } = await service.listCustomerSubscriptions(req.user.id, {
    status: req.query.status,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'AMC subscriptions retrieved' });
});

export const getSubscriptionDetail = asyncHandler(async (req, res) => {
  const data = await service.getSubscriptionDetail(req.user, req.params.id);
  ok(res, data, 'AMC subscription details');
});

export const customerScheduleVisit = asyncHandler(async (req, res) => {
  const files = extractUploadedFiles(req);
  const data = await service.customerScheduleVisit(req.user.id, req.params.id, req.body, files);
  ok(res, data, 'AMC visit scheduled');
});

export const renewSubscription = asyncHandler(async (req, res) => {
  const data = await service.renewSubscription(req.user.id, req.params.id, req.body);
  created(res, data, data.mode === 'rebid' ? 'AMC renewal requirement posted' : 'AMC contract renewed');
});

// ============ VENDOR ASSIGNED & VISITS ============

export const listVendorAssigned = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination({ limit: 50, ...req.query });
  const { items, total } = await service.listVendorAssignedSubscriptions(req.vendor.id, {
    status: req.query.status,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Assigned AMC contracts retrieved' });
});

export const vendorScheduleVisit = asyncHandler(async (req, res) => {
  const files = extractUploadedFiles(req);
  const data = await service.vendorScheduleVisit(req.vendor.id, req.params.id, req.body, files);
  ok(res, data, 'Visit scheduled');
});

export const vendorCompleteVisit = asyncHandler(async (req, res) => {
  const files = extractUploadedFiles(req);
  const data = await service.vendorCompleteVisit(req.vendor.id, req.params.id, req.body, files);
  ok(res, data, 'Visit completed and service report saved');
});

export const downloadVisitReport = asyncHandler(async (req, res) => {
  const { fullPath, fileName } = await service.getVisitServiceReportFile(req.user, req.params.id);
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.sendFile(fullPath);
});

// ============ ADMIN AMC MANAGEMENT ============

export const adminListPlans = asyncHandler(async (_req, res) => {
  const items = await service.adminListPlans();
  ok(res, { items }, 'Admin AMC plans');
});

export const adminCreatePlan = asyncHandler(async (req, res) => {
  const plan = await service.adminCreatePlan(req.body);
  await audit({
    actorId: req.user.id,
    action: 'amc.plan.create',
    entity: 'amc_plan',
    entityId: String(plan.id),
    after: plan,
    ip: req.ip,
  });
  created(res, plan, 'AMC plan created');
});

export const adminUpdatePlan = asyncHandler(async (req, res) => {
  const out = await service.adminUpdatePlan(req.params.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'amc.plan.update',
    entity: 'amc_plan',
    entityId: String(req.params.id),
    before: out.before,
    after: out.after,
    ip: req.ip,
  });
  ok(res, out.after, 'AMC plan updated');
});

export const adminListSubscriptions = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { items, total } = await service.adminListSubscriptions({ ...req.query, page, limit });
  return paged(res, { items, page, limit, total, message: 'Admin AMC subscriptions' });
});

export const adminAssignVendor = asyncHandler(async (req, res) => {
  const out = await service.adminAssignVendor(req.params.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'amc.assign_vendor',
    entity: 'amc_subscription',
    entityId: String(req.params.id),
    before: out.before,
    after: out.after,
    ip: req.ip,
  });
  ok(res, out.detail, 'Vendor assigned to AMC subscription');
});

export const adminListReports = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { items, total } = await service.adminListServiceReports({ page, limit });
  return paged(res, { items, page, limit, total, message: 'Admin AMC service reports' });
});

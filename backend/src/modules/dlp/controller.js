import { ok, created, asyncHandler } from '../../utils/response.js';
import { parsePagination } from '../../utils/pagination.js';
import { audit } from '../../services/audit.js';
import * as service from './service.js';

export const listCustomerRecords = asyncHandler(async (req, res) => {
  const items = await service.listCustomerDlpRecords(req.user.id);
  return ok(res, { items }, 'DLP records');
});

export const createRequest = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files)
    ? req.files
    : [...(req.files?.files || []), ...(req.files?.attachments || [])];
  const data = await service.createDlpRequest(req.user.id, req.body, files);
  return created(res, data, 'DLP service request submitted');
});

export const listRequests = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination({ limit: 20, ...req.query });
  const { items, total } = await service.listMyDlpRequests(req.user, { ...req.query, page, limit });
  return ok(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } }, 'DLP requests');
});

export const vendorListAssigned = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination({ limit: 20, ...req.query });
  const { items, total } = await service.listVendorAssignedDlpRequests(req.vendor.id, { ...req.query, page, limit });
  return ok(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } }, 'Assigned DLP requests');
});

export const getRequestDetail = asyncHandler(async (req, res) => {
  const data = await service.getDlpRequestDetail(req.user, req.params.id);
  return ok(res, data, 'DLP request details');
});

export const vendorReviewRequest = asyncHandler(async (req, res) => {
  const data = await service.vendorReviewDlpRequest(req.vendor.id, req.params.id);
  return ok(res, data, 'DLP request marked under review');
});

export const vendorResolveRequest = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files)
    ? req.files
    : [...(req.files?.files || []), ...(req.files?.attachments || []), ...(req.files?.photos || [])];
  const data = await service.vendorResolveDlpRequest(req.vendor.id, req.params.id, req.body, files);
  return ok(res, data, 'DLP response submitted');
});

export const vendorRespondRequest = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files)
    ? req.files
    : [...(req.files?.files || []), ...(req.files?.attachments || []), ...(req.files?.photos || [])];
  const data = await service.vendorRespondDlpRequest(req.vendor.id, req.params.id, req.body, files);
  return ok(res, data, 'DLP response recorded');
});

export const customerConfirmRequest = asyncHandler(async (req, res) => {
  const data = await service.customerConfirmDlpRequest(req.user.id, req.params.id, req.body);
  return ok(res, data, req.body.confirmed ? 'DLP request closed' : 'DLP request escalated');
});

export const customerRejectResolution = asyncHandler(async (req, res) => {
  const data = await service.customerConfirmDlpRequest(req.user.id, req.params.id, {
    confirmed: false,
    note: req.body?.note,
  });
  return ok(res, data, 'DLP request escalated');
});

export const adminListRequests = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination({ limit: 20, ...req.query });
  const { items, total } = await service.adminListDlpRequests({ ...req.query, page, limit });
  return ok(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } }, 'Admin DLP requests');
});

export const adminListEscalated = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination({ limit: 20, ...req.query });
  const { items, total } = await service.adminListDlpRequests({ ...req.query, status: 'escalated', page, limit });
  return ok(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } }, 'Escalated DLP requests');
});

export const adminDecideRequest = asyncHandler(async (req, res) => {
  const out = await service.adminDecideDlpRequest(req.params.id, req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'dlp.decide',
    entity: 'dlp_request',
    entityId: String(req.params.id),
    before: out.before,
    after: out.after,
    ip: req.ip,
  });
  return ok(res, out.detail, 'DLP decision recorded');
});

export const adminMarkGenuine = asyncHandler(async (req, res) => {
  const out = await service.adminMarkGenuineDlpRequest(req.params.id, req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'dlp.genuine',
    entity: 'dlp_request',
    entityId: String(req.params.id),
    before: out.before,
    after: out.after,
    ip: req.ip,
  });
  return ok(res, out.detail, 'DLP request marked genuine');
});

export const adminMarkFraud = asyncHandler(async (req, res) => {
  const out = await service.adminMarkFraudDlpRequest(req.params.id, req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'dlp.fraud',
    entity: 'dlp_request',
    entityId: String(req.params.id),
    before: out.before,
    after: out.after,
    ip: req.ip,
  });
  return ok(res, out.detail, 'DLP request denied and fraud action applied');
});

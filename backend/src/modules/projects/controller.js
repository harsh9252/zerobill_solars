import { ok, created, asyncHandler } from '../../utils/response.js';
import { parsePagination, paged } from '../../utils/pagination.js';
import { audit } from '../../services/audit.js';
import * as projectService from './service.js';

function collectUploadedFiles(req) {
  if (Array.isArray(req.files)) return req.files;
  if (req.files && typeof req.files === 'object') {
    return Object.values(req.files).flat();
  }
  if (req.file) return [req.file];
  return [];
}

// ============ UNIFIED & CUSTOMER CONTROLLERS ============

export const listMyProjects = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, type } = req.query;
  const { items, total } = await projectService.listProjectsForUser(req.user, {
    status,
    type,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Projects retrieved' });
});

export const getProjectByCode = asyncHandler(async (req, res) => {
  const detail = await projectService.getProjectDetailForUser(req.user, req.params.code);
  ok(res, detail, 'Project details retrieved');
});

export const downloadAgreement = asyncHandler(async (req, res) => {
  const { fullPath, downloadName } = await projectService.getAuthorizedAgreementFile(req.user, req.params.code);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
  res.sendFile(fullPath);
});

export const cancelCustomerProject = asyncHandler(async (req, res) => {
  const detail = await projectService.cancelCustomerProject(req.user.id, req.params.code, req.body);
  ok(res, detail, 'Project cancelled successfully');
});

// ============ VENDOR CONTROLLERS ============

export const listVendorProjects = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, type } = req.query;
  const { items, total } = await projectService.listVendorProjects(req.vendor.id, {
    status,
    type,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Vendor projects retrieved' });
});

export const getVendorProject = asyncHandler(async (req, res) => {
  const detail = await projectService.getVendorProjectDetail(req.vendor.id, req.params.code);
  ok(res, detail, 'Vendor project details retrieved');
});

export const postVendorProjectUpdate = asyncHandler(async (req, res) => {
  const files = collectUploadedFiles(req);
  const detail = await projectService.postVendorProjectUpdate(
    req.vendor.id,
    req.user.id,
    req.params.code,
    req.body,
    files
  );
  created(res, detail, 'Project update posted');
});

export const uploadProjectDocuments = asyncHandler(async (req, res) => {
  const files = collectUploadedFiles(req);
  const result = await projectService.uploadProjectDocuments(req.user, req.params.code, req.body, files);
  created(res, result, 'Project documents uploaded');
});

export const updateVendorMilestone = asyncHandler(async (req, res) => {
  const files = collectUploadedFiles(req);
  const detail = await projectService.updateVendorMilestone(
    req.vendor.id,
    req.user.id,
    req.params.code,
    Number(req.params.id),
    req.body,
    files
  );
  ok(res, detail, 'Milestone status updated');
});

export const scheduleVendorProjectDates = asyncHandler(async (req, res) => {
  const detail = await projectService.scheduleVendorProjectDates(
    req.vendor.id,
    req.user.id,
    req.params.code,
    req.body
  );
  ok(res, detail, 'Installation schedule updated');
});

// ============ ADMIN CONTROLLERS ============

export const adminProjectsSummary = asyncHandler(async (_req, res) => {
  const data = await projectService.adminProjectsSummary();
  ok(res, data, 'Projects summary retrieved');
});

export const adminListProjects = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { status, propertyType, type, delayed, pending, search } = req.query;
  const { items, total } = await projectService.adminListProjects({
    status,
    propertyType,
    type,
    delayed,
    pending,
    search,
    page,
    limit,
  });
  return paged(res, { items, page, limit, total, message: 'Admin projects retrieved' });
});

export const adminGetProject = asyncHandler(async (req, res) => {
  const detail = await projectService.adminGetProjectDetail(req.params.code);
  ok(res, detail, 'Admin project details retrieved');
});

export const adminDownloadAgreement = asyncHandler(async (req, res) => {
  const { fullPath, downloadName } = await projectService.getAuthorizedAgreementFile(req.user, req.params.code);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
  res.sendFile(fullPath);
});

export const adminReassignVendor = asyncHandler(async (req, res) => {
  const { code } = req.params;
  const result = await projectService.adminReassignVendor(code, req.user.id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'project.reassign_vendor',
    entity: 'project',
    entityId: String(result.after.id),
    before: result.before,
    after: result.reassignment,
    ip: req.ip,
  });

  ok(res, result.after, 'Vendor reassigned successfully');
});

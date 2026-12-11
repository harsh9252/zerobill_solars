import { ok, created, asyncHandler } from '../../utils/response.js';
import { parsePagination } from '../../utils/pagination.js';
import { audit } from '../../services/audit.js';
import * as service from './service.js';

export const createIssue = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files)
    ? req.files
    : [...(req.files?.attachments || []), ...(req.files?.files || [])];
  const data = await service.createIssue(req.user.id, req.body, files);
  return created(res, data, 'Issue raised successfully');
});

export const listMyIssues = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination({ limit: 20, ...req.query });
  const { items, total } = await service.listMyIssues(req.user, { ...req.query, page, limit });
  return ok(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } }, 'Issues list');
});

export const getIssueDetail = asyncHandler(async (req, res) => {
  const data = await service.getIssueDetail(req.user, req.params.id);
  return ok(res, data, 'Issue details');
});

export const addComment = asyncHandler(async (req, res) => {
  const text = req.body.body || req.body.message || req.body.comment;
  const data = await service.addIssueComment(req.user, req.params.id, { body: text });
  return created(res, data, 'Comment added');
});

export const reopenIssue = asyncHandler(async (req, res) => {
  const data = await service.reopenIssue(req.user, req.params.id, req.body);
  return ok(res, data, 'Issue reopened');
});

export const resolveIssue = asyncHandler(async (req, res) => {
  const data = await service.userResolveIssue(req.user, req.params.id, req.body);
  return ok(res, data, 'Issue resolved');
});

// ============ ADMIN ============

export const adminIssuesSummary = asyncHandler(async (_req, res) => {
  const data = await service.adminIssuesSummary();
  return ok(res, data, 'Issues summary');
});

export const adminListAssignees = asyncHandler(async (_req, res) => {
  const data = await service.adminListAssignees();
  return ok(res, data, 'Admin assignees');
});

export const adminListIssues = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination({ limit: 20, ...req.query });
  const { items, total } = await service.adminListIssues({ ...req.query, page, limit });
  return ok(res, { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } }, 'Admin issues');
});

export const adminGetIssue = asyncHandler(async (req, res) => {
  const data = await service.adminGetIssueDetail(req.params.id);
  return ok(res, data, 'Issue details');
});

export const adminAssignIssue = asyncHandler(async (req, res) => {
  const out = await service.adminAssignIssue(req.params.id, req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'issue.assign',
    entity: 'issue',
    entityId: String(req.params.id),
    before: out.before,
    after: out.after,
    ip: req.ip,
  });
  return ok(res, out.detail, 'Issue assigned');
});

export const adminUpdateStatus = asyncHandler(async (req, res) => {
  const out = await service.adminUpdateIssueStatus(req.params.id, req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'issue.status.update',
    entity: 'issue',
    entityId: String(req.params.id),
    before: out.before,
    after: out.after,
    ip: req.ip,
  });
  return ok(res, out.detail, 'Issue status updated');
});

export const adminResolveIssue = asyncHandler(async (req, res) => {
  const out = await service.adminResolveIssue(req.params.id, req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'issue.resolve',
    entity: 'issue',
    entityId: String(req.params.id),
    before: out.before,
    after: out.after,
    ip: req.ip,
  });
  return ok(res, out.detail, 'Issue resolved');
});

export const adminMediateIssue = asyncHandler(async (req, res) => {
  const out = await service.adminMediateIssue(req.params.id, req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'issue.mediate',
    entity: 'issue',
    entityId: String(req.params.id),
    before: out.before,
    after: out.after,
    ip: req.ip,
  });
  return created(res, out.detail, 'Mediation message posted');
});

// ============ SUPPORT TICKETS ============

export const createSupportTicket = asyncHandler(async (req, res) => {
  const data = await service.createSupportTicket(req.user.id, req.body, req.file || null);
  return created(res, data, 'Support ticket submitted');
});

export const listMySupportTickets = asyncHandler(async (req, res) => {
  const items = await service.listMySupportTickets(req.user.id);
  return ok(res, { items }, 'My support tickets');
});

export const adminListSupportTickets = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination({ limit: 20, ...req.query });
  const { items, total } = await service.adminListSupportTickets({ ...req.query, page, limit });
  return ok(
    res,
    { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } },
    'Support tickets'
  );
});

export const adminUpdateSupportTicket = asyncHandler(async (req, res) => {
  const out = await service.adminUpdateSupportTicket(req.params.id, req.user.id, req.body);
  await audit({
    actorId: req.user.id,
    action: 'support_ticket.update',
    entity: 'support_ticket',
    entityId: String(req.params.id),
    before: out.before,
    after: out.after,
    ip: req.ip,
  });
  return ok(res, out.ticket, 'Support ticket updated');
});

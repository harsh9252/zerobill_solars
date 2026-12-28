// Admin API: roles, permissions, users, audit logs, dashboard, settings
import { fetchApi, fetchAuthorizedFileUrl } from './client.js';

// ============ DASHBOARD ============

export async function getDashboard() {
  return fetchApi('/admin/dashboard');
}

// ============ ROLES & PERMISSIONS ============

export async function getRoles() {
  return fetchApi('/admin/roles');
}

export async function getRoleById(id) {
  return fetchApi(`/admin/roles/${id}`);
}

export async function createRole(data) {
  return fetchApi('/admin/roles', {
    method: 'POST',
    body: data,
  });
}

export async function updateRole(id, data) {
  return fetchApi(`/admin/roles/${id}`, {
    method: 'PUT',
    body: data,
  });
}

export async function assignPermissions(roleId, permissionIds) {
  return fetchApi(`/admin/roles/${roleId}/permissions`, {
    method: 'PUT',
    body: { permission_ids: permissionIds },
  });
}

export async function getPermissions() {
  return fetchApi('/admin/permissions');
}

// ============ ADMIN USERS ============

export async function getAdminUsers(filters = {}) {
  const query = new URLSearchParams(filters).toString();
  return fetchApi(`/admin/admin-users${query ? '?' + query : ''}`);
}

export async function getAdminUserById(id) {
  return fetchApi(`/admin/admin-users/${id}`);
}

export async function createAdminUser(data) {
  return fetchApi('/admin/admin-users', {
    method: 'POST',
    body: data,
  });
}

export async function updateAdminUserStatus(id, status) {
  return fetchApi(`/admin/admin-users/${id}/status`, {
    method: 'PATCH',
    body: { status },
  });
}

// ============ AUDIT LOGS ============

export async function getAuditLogs(filters = {}) {
  const query = new URLSearchParams(filters).toString();
  return fetchApi(`/admin/audit-logs${query ? '?' + query : ''}`);
}

// ============ PLATFORM CONFIG (via config module routes) ============

export async function getSettings() {
  return fetchApi('/admin/config/settings');
}

export async function getSetting(key) {
  return fetchApi(`/admin/config/settings/${key}`);
}

export async function updateSetting(key, value) {
  return fetchApi(`/admin/config/settings/${key}`, {
    method: 'PUT',
    body: { value },
  });
}

export async function getMilestoneTemplates() {
  return fetchApi('/admin/config/milestone-templates');
}

export async function updateMilestoneTemplate(id, data) {
  return fetchApi(`/admin/config/milestone-templates/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: data,
  });
}

export async function getBanners() {
  return fetchApi('/admin/config/banners');
}

export async function createBanner(data) {
  return fetchApi('/admin/config/banners', {
    method: 'POST',
    body: data,
  });
}

export async function updateBanner(id, data) {
  return fetchApi(`/admin/config/banners/${id}`, {
    method: 'PUT',
    body: data,
  });
}

export async function deleteBanner(id) {
  return fetchApi(`/admin/config/banners/${id}`, {
    method: 'DELETE',
  });
}

export async function getLearnMoreContent() {
  return fetchApi('/admin/config/learn-more');
}

export async function updateLearnMoreContent(systemType, data) {
  return fetchApi(`/admin/config/learn-more/${systemType}`, {
    method: 'PUT',
    body: data,
  });
}

export async function getCmsPages() {
  return fetchApi('/admin/config/pages');
}

export async function getCmsPageBySlug(slug) {
  return fetchApi(`/public/pages/${encodeURIComponent(slug)}`);
}

export async function updateCmsPage(slug, data) {
  return fetchApi(`/admin/config/pages/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    body: data,
  });
}

export async function getNotificationTemplates() {
  return fetchApi('/admin/config/notification-templates');
}

export async function updateNotificationTemplate(templateKey, data) {
  return fetchApi(`/admin/config/notification-templates/${encodeURIComponent(templateKey)}`, {
    method: 'PUT',
    body: data,
  });
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      qs.set(k, String(v).trim());
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

// ============ VENDORS (KYC REVIEW) ============

export async function getVendors(filters = {}) {
  return fetchApi(`/admin/vendors${buildQuery(filters)}`);
}

export async function getVendorById(id) {
  return fetchApi(`/admin/vendors/${id}`);
}

export async function startVendorKycReview(id) {
  return fetchApi(`/admin/vendors/${id}/kyc/start-review`, {
    method: 'POST',
    body: {},
  });
}

export async function approveVendorKyc(id, remarks = '') {
  return fetchApi(`/admin/vendors/${id}/kyc/approve`, {
    method: 'POST',
    body: { remarks },
  });
}

export async function rejectVendorKyc(id, payload) {
  return fetchApi(`/admin/vendors/${id}/kyc/reject`, {
    method: 'POST',
    body: payload,
  });
}

export async function suspendVendor(id, reason = '') {
  return fetchApi(`/admin/vendors/${id}/suspend`, {
    method: 'POST',
    body: { reason },
  });
}

export async function activateVendor(id, reason = '') {
  return fetchApi(`/admin/vendors/${id}/activate`, {
    method: 'POST',
    body: { reason },
  });
}

// ============ CUSTOMERS ============

export async function getCustomers(filters = {}) {
  return fetchApi(`/admin/customers${buildQuery(filters)}`);
}

export async function getCustomerById(id) {
  return fetchApi(`/admin/customers/${id}`);
}

export async function suspendCustomer(id, reason = '') {
  return fetchApi(`/admin/customers/${id}/suspend`, {
    method: 'POST',
    body: { reason },
  });
}

export async function activateCustomer(id, reason = '') {
  return fetchApi(`/admin/customers/${id}/activate`, {
    method: 'POST',
    body: { reason },
  });
}

// ============ REQUIREMENTS (PHASE 6) ============

export async function getAdminRequirementsSummary() {
  return fetchApi('/requirements/admin/summary');
}

export async function getAdminRequirements(filters = {}) {
  return fetchApi(`/requirements/admin${buildQuery(filters)}`);
}

export async function getAdminRequirementById(id) {
  return fetchApi(`/requirements/admin/${id}`);
}

export async function modifyAdminRequirement(id, payload) {
  return fetchApi(`/requirements/admin/${id}`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function addAdminRequirementNote(id, payload) {
  return fetchApi(`/requirements/admin/${id}/notes`, {
    method: 'POST',
    body: payload,
  });
}

export async function requestRequirementChanges(id, message) {
  return fetchApi(`/requirements/admin/${id}/request-changes`, {
    method: 'POST',
    body: { message },
  });
}

export async function estimateRequirementCapacity(id, payload) {
  return fetchApi(`/requirements/admin/${id}/estimate`, {
    method: 'POST',
    body: payload,
  });
}

export async function startReviewRequirement(id) {
  return fetchApi(`/requirements/admin/${id}/start-review`, {
    method: 'POST',
    body: {},
  });
}

export async function approveRequirement(id, biddingDays) {
  return fetchApi(`/requirements/admin/${id}/approve`, {
    method: 'POST',
    body: biddingDays ? { biddingDays: Number(biddingDays) } : {},
  });
}

export async function rejectRequirement(id, reason) {
  return fetchApi(`/requirements/admin/${id}/reject`, {
    method: 'POST',
    body: { reason },
  });
}

export async function updateRequirementDeadline(id, payload) {
  return fetchApi(`/requirements/admin/${id}/deadline`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function cancelAdminRequirement(id, reason = '') {
  return fetchApi(`/requirements/admin/${id}/cancel`, {
    method: 'POST',
    body: reason ? { reason } : {},
  });
}

// ============ BIDS VERIFICATION (PHASE 7) ============

export async function getAdminBidsSummary() {
  return fetchApi('/bids/admin/summary');
}

export async function getAdminPendingBids(filters = {}) {
  return fetchApi(`/bids/admin/pending${buildQuery(filters)}`);
}

export async function getAdminBids(filters = {}) {
  return fetchApi(`/bids/admin${buildQuery(filters)}`);
}

export async function getAdminBidById(id) {
  return fetchApi(`/bids/admin/${id}`);
}

export async function approveAdminBid(id) {
  return fetchApi(`/bids/admin/${id}/approve`, {
    method: 'POST',
  });
}

export async function rejectAdminBid(id, reason) {
  return fetchApi(`/bids/admin/${id}/reject`, {
    method: 'POST',
    body: { reason },
  });
}

export async function extendRequirementBidding(requirementId, payload) {
  return fetchApi(`/bids/admin/requirements/${requirementId}/extend-bidding`, {
    method: 'PATCH',
    body: payload,
  });
}

// ============ PROJECTS & REASSIGNMENT (PHASE 8) ============

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');

export async function getAdminProjectsSummary() {
  return fetchApi('/projects/admin/summary');
}

export async function getAdminProjects(filters = {}) {
  return fetchApi(`/projects/admin${buildQuery(filters)}`);
}

export async function getAdminProjectByCode(code) {
  return fetchApi(`/projects/admin/${encodeURIComponent(code)}`);
}

export function getAdminProjectAgreementUrl(code) {
  return `${API_BASE}/projects/admin/${encodeURIComponent(code)}/agreement`;
}

export async function reassignAdminProjectVendor(code, payload) {
  return fetchApi(`/projects/admin/${encodeURIComponent(code)}/reassign-vendor`, {
    method: 'POST',
    body: payload,
  });
}

export async function getAdminProjectChat(code) {
  return fetchApi(`/chat/admin/project/${encodeURIComponent(code)}`);
}

export function getAdminFileUrl(filePath) {
  if (!filePath) return '';
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) return filePath;
  return `${API_BASE}/files/${filePath.replace(/^\/+/, '')}`;
}

// ============ FINANCE ADMIN: PAYMENTS, SETTLEMENTS, WALLETS, LEDGER, REFUNDS (PHASE 10) ============

export async function getAdminPaymentsSummary() {
  return fetchApi('/payments/admin/summary');
}

export async function getAdminPendingPayments(filters = {}) {
  return fetchApi(`/payments/admin/pending${buildQuery(filters)}`);
}

export async function getAdminPayments(filters = {}) {
  return fetchApi(`/payments/admin${buildQuery(filters)}`);
}

export async function verifyAdminPayment(id) {
  return fetchApi(`/payments/admin/${encodeURIComponent(id)}/verify`, {
    method: 'POST',
  });
}

export async function rejectAdminPayment(id, reason) {
  return fetchApi(`/payments/admin/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    body: { reason },
  });
}

export async function getAdminSettlements(filters = {}) {
  return fetchApi(`/payments/admin/settlements${buildQuery(filters)}`);
}

export async function releaseAdminSettlement(payload) {
  return fetchApi('/payments/admin/settlements/release', {
    method: 'POST',
    body: payload,
  });
}

export async function getAdminVendorWallets() {
  return fetchApi('/payments/admin/wallets');
}

export async function getAdminVendorWalletDetail(vendorId) {
  return fetchApi(`/payments/admin/wallets/${encodeURIComponent(vendorId)}`);
}

export async function getAdminLedgerSummary(filters = {}) {
  return fetchApi(`/payments/admin/ledger${buildQuery(filters)}`);
}

export async function getAdminInvoices(filters = {}) {
  return fetchApi(`/payments/admin/invoices${buildQuery(filters)}`);
}

export async function getAdminRefunds(filters = {}) {
  return fetchApi(`/payments/admin/refunds${buildQuery(filters)}`);
}

export async function createAdminRefund(payload) {
  return fetchApi('/payments/admin/refund', {
    method: 'POST',
    body: payload,
  });
}

export function getAdminInvoicePdfUrl(invoiceId) {
  return `${API_BASE}/payments/invoices/${encodeURIComponent(invoiceId)}/pdf`;
}

// ============ ISSUES, DISPUTES, DLP & SUPPORT TICKETS (PHASE 12) ============

export async function getAdminIssuesSummary() {
  return fetchApi('/issues/admin/summary');
}

export async function getAdminIssueAssignees() {
  return fetchApi('/issues/admin/assignees');
}

export async function getAdminIssues(filters = {}) {
  return fetchApi(`/issues/admin${buildQuery(filters)}`);
}

export async function getAdminIssueById(id) {
  return fetchApi(`/issues/admin/${encodeURIComponent(id)}`);
}

export async function assignAdminIssue(id, adminId) {
  return fetchApi(`/issues/admin/${encodeURIComponent(id)}/assign`, {
    method: 'POST',
    body: { adminId: Number(adminId) },
  });
}

export async function updateAdminIssueStatus(id, payload) {
  return fetchApi(`/issues/admin/${encodeURIComponent(id)}/status`, {
    method: 'POST',
    body: payload,
  });
}

export async function resolveAdminIssue(id, payload) {
  return fetchApi(`/issues/admin/${encodeURIComponent(id)}/resolve`, {
    method: 'POST',
    body: payload,
  });
}

export async function mediateAdminIssue(id, payload) {
  return fetchApi(`/issues/admin/${encodeURIComponent(id)}/mediate`, {
    method: 'POST',
    body: payload,
  });
}

export async function addAdminIssueComment(id, body) {
  return fetchApi(`/issues/${encodeURIComponent(id)}/comments`, {
    method: 'POST',
    body: { body },
  });
}

export async function getAdminSupportTickets(filters = {}) {
  return fetchApi(`/support/admin/tickets${buildQuery(filters)}`);
}

export async function updateAdminSupportTicket(id, payload) {
  return fetchApi(`/support/admin/tickets/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function getAdminDlpRequests(filters = {}) {
  return fetchApi(`/dlp/admin${buildQuery(filters)}`);
}

export async function getAdminEscalatedDlpRequests(filters = {}) {
  return fetchApi(`/dlp/admin/escalated${buildQuery(filters)}`);
}

export async function decideAdminDlpRequest(id, payload) {
  return fetchApi(`/dlp/admin/${encodeURIComponent(id)}/decide`, {
    method: 'POST',
    body: payload,
  });
}

export async function markAdminDlpGenuine(id, payload = {}) {
  return fetchApi(`/dlp/admin/${encodeURIComponent(id)}/genuine`, {
    method: 'POST',
    body: payload,
  });
}

export async function markAdminDlpFraud(id, payload) {
  return fetchApi(`/dlp/admin/${encodeURIComponent(id)}/fraud`, {
    method: 'POST',
    body: payload,
  });
}

// ============ AMC PLANS, SUBSCRIPTIONS, REPORTS & JOBS (PHASE 13) ============

export async function getAdminAmcPlans() {
  return fetchApi('/amc/admin/plans');
}

export async function createAdminAmcPlan(payload) {
  return fetchApi('/amc/admin/plans', {
    method: 'POST',
    body: payload,
  });
}

export async function updateAdminAmcPlan(id, payload) {
  return fetchApi(`/amc/admin/plans/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function getAdminAmcSubscriptions(filters = {}) {
  return fetchApi(`/amc/admin/subscriptions${buildQuery(filters)}`);
}

export async function assignAdminAmcVendor(id, payload) {
  return fetchApi(`/amc/admin/subscriptions/${encodeURIComponent(id)}/assign-vendor`, {
    method: 'POST',
    body: payload,
  });
}

export async function getAdminAmcReports(filters = {}) {
  return fetchApi(`/amc/admin/reports${buildQuery(filters)}`);
}

export async function downloadAdminAmcReport(visitId, filename = 'AMC-Service-Report.pdf') {
  const url = `${API_BASE}/amc/visits/${encodeURIComponent(visitId)}/report`;
  const blobUrl = await fetchAuthorizedFileUrl(url);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
}

export async function getAdminJobs(filters = {}) {
  return fetchApi(`/admin/jobs${buildQuery(filters)}`);
}

export async function runAdminJob(jobName) {
  return fetchApi(`/admin/jobs/${encodeURIComponent(jobName)}/run`, {
    method: 'POST',
  });
}

export async function retryAdminJob(jobId) {
  return fetchApi(`/admin/jobs/${encodeURIComponent(jobId)}/retry`, {
    method: 'POST',
  });
}

// ============ REPORTS & CSV EXPORTS (PHASE 15) ============

export async function getAdminReport(reportName, filters = {}) {
  return fetchApi(`/reports/${encodeURIComponent(reportName)}${buildQuery({ ...filters, format: 'json' })}`);
}

export async function downloadAdminReportCsv(reportName, filters = {}) {
  const url = `${API_BASE}/reports/${encodeURIComponent(reportName)}${buildQuery({ ...filters, format: 'csv' })}`;
  const blobUrl = await fetchAuthorizedFileUrl(url);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = `zbe-${reportName}-report.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
}

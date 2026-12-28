// Admin controller: roles, permissions, users, audit, dashboard, vendors, customers
import { ok, created, fail, asyncHandler } from '../../utils/response.js';
import { parsePagination, paged } from '../../utils/pagination.js';
import { query, queryOne } from '../../config/db.js';
import { audit } from '../../services/audit.js';
import { listJobRuns } from '../../services/jobRunner.js';
import {
  listScheduledJobs,
  listJobRunHistory,
  retryScheduledJob,
} from '../../jobs/queueRunner.js';
import { JOB_REGISTRY } from '../../jobs/aftersalesJobs.js';
import * as adminService from './service.js';

// ============ PERMISSIONS ============

/** GET /admin/permissions - List all permissions */
export const getPermissions = asyncHandler(async (req, res) => {
  const data = await adminService.getAllPermissions();
  ok(res, data, 'Permissions retrieved');
});

// ============ ROLES ============

/** GET /admin/roles - List all admin roles */
export const getRoles = asyncHandler(async (req, res) => {
  const data = await adminService.getAllRoles(true); // Only admin roles
  ok(res, data, 'Admin roles retrieved');
});

/** GET /admin/roles/:id - Get role details with permissions */
export const getRoleById = asyncHandler(async (req, res) => {
  const data = await adminService.getRoleById(req.params.id);
  if (!data) {
    return fail(res, 'Role not found', 404);
  }
  ok(res, data, 'Role retrieved');
});

/** POST /admin/roles - Create new admin role */
export const createRole = asyncHandler(async (req, res) => {
  const id = await adminService.createRole(req.body);

  await audit({
    actorId: req.user.id,
    action: 'role.create',
    entity: 'roles',
    entityId: id.toString(),
    after: req.body,
    ip: req.ip,
  });

  created(res, { id }, 'Role created');
});

/** PUT /admin/roles/:id - Update role name */
export const updateRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await adminService.getRoleById(id);

  if (!existing) {
    return fail(res, 'Role not found', 404);
  }

  await adminService.updateRole(id, req.body);

  await audit({
    actorId: req.user.id,
    action: 'role.update',
    entity: 'roles',
    entityId: id,
    before: existing,
    after: req.body,
    ip: req.ip,
  });

  ok(res, null, 'Role updated');
});

/** PUT /admin/roles/:id/permissions - Assign permissions to role */
export const assignPermissions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await adminService.getRoleById(id);

  if (!existing) {
    return fail(res, 'Role not found', 404);
  }

  const oldPermIds = existing.permissions?.map(p => p.id) || [];

  await adminService.assignRolePermissions(id, req.body.permission_ids);

  await audit({
    actorId: req.user.id,
    action: 'role.permissions_assign',
    entity: 'roles',
    entityId: id,
    before: { permission_ids: oldPermIds },
    after: { permission_ids: req.body.permission_ids },
    ip: req.ip,
  });

  ok(res, null, 'Permissions assigned to role');
});

// ============ ADMIN USERS ============

/** GET /admin/admin-users - List admin users */
export const getAdminUsers = asyncHandler(async (req, res) => {
  const filters = {
    status: req.query.status,
  };
  const data = await adminService.getAllAdminUsers(filters);
  ok(res, data, 'Admin users retrieved');
});

/** GET /admin/admin-users/:id - Get admin user details */
export const getAdminUserById = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminUserById(req.params.id);
  if (!data) {
    return fail(res, 'Admin user not found', 404);
  }
  ok(res, data, 'Admin user retrieved');
});

/** POST /admin/admin-users - Create new admin user (email + temp password) */
export const createAdminUser = asyncHandler(async (req, res) => {
  const { userId, tempPassword } = await adminService.createAdminUser(req.body);

  await audit({
    actorId: req.user.id,
    action: 'admin_user.create',
    entity: 'users',
    entityId: userId.toString(),
    after: { email: req.body.email, full_name: req.body.full_name },
    ip: req.ip,
  });

  created(res, {
    userId,
    email: req.body.email,
    tempPassword,
    message: 'User created with temporary password. Must change on first login.',
  }, 'Admin user created');
});

/** PATCH /admin/admin-users/:id/status - Update admin user status */
export const updateAdminUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await adminService.getAdminUserById(id);

  if (!existing) {
    return fail(res, 'Admin user not found', 404);
  }

  await adminService.updateAdminUserStatus(id, req.body.status);

  await audit({
    actorId: req.user.id,
    action: 'admin_user.status_change',
    entity: 'users',
    entityId: id,
    before: { status: existing.status },
    after: { status: req.body.status },
    ip: req.ip,
  });

  ok(res, null, `Admin user status changed to ${req.body.status}`);
});

// ============ AUDIT LOGS ============

/** GET /admin/audit-logs - List audit logs with filters and pagination */
export const getAuditLogs = asyncHandler(async (req, res) => {
  const filters = {
    actor_id: req.query.actor_id ? parseInt(req.query.actor_id) : undefined,
    action: req.query.action,
    entity_type: req.query.entity_type,
    entity_id: req.query.entity_id,
    start_date: req.query.start_date,
    end_date: req.query.end_date,
    page: req.query.page ? parseInt(req.query.page) : 1,
    limit: req.query.limit ? parseInt(req.query.limit) : 20,
  };

  const result = await adminService.getAuditLogs(filters);
  ok(res, result, 'Audit logs retrieved');
});

// ============ DASHBOARD ============

/** GET /admin/dashboard - Admin dashboard with real SQL counts, revenue, pending queues & activity */
export const getDashboard = asyncHandler(async (req, res) => {
  const [
    adminUserCount,
    recentAuditsCount,
    customerCount,
    vendorCount,
    pendingKycCount,
    requirementCount,
    pendingRequirementsCount,
    bidCount,
    pendingBidsCount,
    projectCount,
    pendingPaymentsCount,
    pendingSettlementsCount,
    openIssuesCount,
    escalatedDlpCount,
    openSupportCount,
    pendingRefundsCount,
    failedJobsCount,
    feeLedgerRow,
    paymentsRevenueRow,
    recentActivityRows,
  ] = await Promise.all([
    queryOne(
      `SELECT COUNT(DISTINCT u.id) as count FROM users u
       JOIN user_roles ur ON u.id = ur.user_id
       JOIN roles r ON ur.role_id = r.id AND r.is_admin = 1`
    ),
    queryOne(
      `SELECT COUNT(*) as count FROM audit_logs
       WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)`
    ),
    queryOne(
      `SELECT COUNT(DISTINCT u.id) as count FROM users u
       JOIN user_roles ur ON u.id = ur.user_id
       JOIN roles r ON ur.role_id = r.id AND r.code = 'customer'`
    ),
    queryOne('SELECT COUNT(*) as count FROM vendors'),
    queryOne("SELECT COUNT(*) as count FROM vendors WHERE kyc_status IN ('submitted', 'under_review')"),
    queryOne('SELECT COUNT(*) as count FROM requirements WHERE deleted_at IS NULL'),
    queryOne("SELECT COUNT(*) as count FROM requirements WHERE deleted_at IS NULL AND status IN ('submitted', 'under_review', 'awaiting_estimation')"),
    queryOne('SELECT COUNT(*) as count FROM bids'),
    queryOne("SELECT COUNT(*) as count FROM bids WHERE status = 'pending_verification'"),
    queryOne('SELECT COUNT(*) as count FROM projects'),
    queryOne("SELECT COUNT(*) as count FROM payments WHERE status IN ('pending', 'proof_submitted')"),
    queryOne("SELECT COUNT(*) as count FROM settlements WHERE status IN ('pending', 'approved')"),
    queryOne("SELECT COUNT(*) as count FROM issues WHERE status IN ('open', 'under_review', 'reopened')"),
    queryOne("SELECT COUNT(*) as count FROM dlp_requests WHERE status = 'escalated'"),
    queryOne("SELECT COUNT(*) as count FROM support_tickets WHERE status IN ('open', 'in_progress')"),
    queryOne("SELECT COUNT(*) as count FROM refunds WHERE status IN ('requested', 'approved')"),
    queryOne("SELECT COUNT(*) as count FROM scheduled_jobs WHERE status = 'failed'"),
    queryOne(
      `SELECT
         COALESCE(SUM(CASE WHEN entry_type = 'fee_collected' THEN amount ELSE 0 END), 0) AS collected,
         COALESCE(SUM(CASE WHEN entry_type = 'fee_due' THEN amount ELSE 0 END), 0) AS due,
         COALESCE(SUM(CASE WHEN entry_type = 'fee_waived' THEN amount ELSE 0 END), 0) AS waived
       FROM platform_fee_ledger`
    ),
    queryOne(
      `SELECT
         COALESCE(SUM(CASE WHEN fee_type = 'bid_unlock' AND status = 'verified' THEN amount ELSE 0 END), 0) AS bid_unlock_fees,
         COALESCE(SUM(CASE WHEN fee_type = 'capacity_estimation' AND status = 'verified' THEN amount ELSE 0 END), 0) AS capacity_fees,
         COALESCE(SUM(CASE WHEN fee_type = 'milestone' AND status = 'verified' THEN amount ELSE 0 END), 0) AS milestone_collections,
         COALESCE(SUM(CASE WHEN fee_type = 'amc' AND status = 'verified' THEN amount ELSE 0 END), 0) AS amc_fees,
         COALESCE(SUM(CASE WHEN fee_type = 'ad_purchase' AND status = 'verified' THEN amount ELSE 0 END), 0) AS ad_fees,
         COALESCE(SUM(CASE WHEN fee_type = 'landbank_access' AND status = 'verified' THEN amount ELSE 0 END), 0) AS landbank_fees,
         COALESCE(SUM(CASE WHEN status = 'verified' THEN gst_amount ELSE 0 END), 0) AS gst_collected
       FROM payments`
    ),
    query(
      `SELECT a.id, a.actor_id, a.actor_role, a.action, a.entity_type, a.entity_id, a.created_at,
              u.full_name AS actor_name, u.email AS actor_email
       FROM audit_logs a
       LEFT JOIN users u ON a.actor_id = u.id
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT 10`
    ),
  ]);

  const platformFeesCollected = Number(feeLedgerRow?.collected || 0);
  const bidUnlockFees = Number(paymentsRevenueRow?.bid_unlock_fees || 0);
  const capacityFees = Number(paymentsRevenueRow?.capacity_fees || 0);
  const amcFees = Number(paymentsRevenueRow?.amc_fees || 0);
  const adFees = Number(paymentsRevenueRow?.ad_fees || 0);
  const landbankFees = Number(paymentsRevenueRow?.landbank_fees || 0);

  const stats = {
    admin_users: Number(adminUserCount?.count || 0),
    recent_audits: Number(recentAuditsCount?.count || 0),
    customers: Number(customerCount?.count || 0),
    vendors: Number(vendorCount?.count || 0),
    pending_kyc: Number(pendingKycCount?.count || 0),
    requirements: Number(requirementCount?.count || 0),
    bids: Number(bidCount?.count || 0),
    projects: Number(projectCount?.count || 0),
    payments_pending: Number(pendingPaymentsCount?.count || 0),
    issues_open: Number(openIssuesCount?.count || 0),
    revenue: {
      platform_fees_collected: platformFeesCollected,
      platform_fees_due: Number(feeLedgerRow?.due || 0),
      platform_fees_waived: Number(feeLedgerRow?.waived || 0),
      bid_unlock_fees: bidUnlockFees,
      capacity_estimation_fees: capacityFees,
      milestone_collections: Number(paymentsRevenueRow?.milestone_collections || 0),
      amc_fees: amcFees,
      ad_fees: adFees,
      landbank_fees: landbankFees,
      gst_collected: Number(paymentsRevenueRow?.gst_collected || 0),
      total_platform_revenue: Number((platformFeesCollected + bidUnlockFees + capacityFees + adFees + landbankFees).toFixed(2)),
    },
    pending_queues: {
      kyc_pending: Number(pendingKycCount?.count || 0),
      requirements_pending: Number(pendingRequirementsCount?.count || 0),
      bids_pending: Number(pendingBidsCount?.count || 0),
      payments_pending: Number(pendingPaymentsCount?.count || 0),
      settlements_pending: Number(pendingSettlementsCount?.count || 0),
      issues_open: Number(openIssuesCount?.count || 0),
      dlp_escalated: Number(escalatedDlpCount?.count || 0),
      support_tickets_open: Number(openSupportCount?.count || 0),
      refunds_pending: Number(pendingRefundsCount?.count || 0),
      jobs_failed: Number(failedJobsCount?.count || 0),
    },
    recent_activity: recentActivityRows,
    generated_at: new Date().toISOString(),
  };

  ok(res, stats, 'Dashboard stats retrieved');
});

// ============ VENDORS (KYC REVIEW) ============

/** GET /admin/vendors */
export const listVendors = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { kyc_status, search } = req.query;
  const { items, total } = await adminService.listVendors({ kyc_status, search, page, limit });
  return paged(res, { items, page, limit, total, message: 'Vendors retrieved' });
});

/** GET /admin/vendors/:id */
export const getVendorDetail = asyncHandler(async (req, res) => {
  const data = await adminService.getVendorDetail(req.params.id);
  ok(res, data, 'Vendor details retrieved');
});

/** POST /admin/vendors/:id/kyc/start-review */
export const startVendorKycReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await adminService.startVendorKycReview(id, req.user.id);

  await audit({
    actorId: req.user.id,
    action: 'vendor.kyc.start_review',
    entity: 'vendor',
    entityId: String(id),
    before: result.before,
    after: result.after,
    ip: req.ip,
  });

  ok(res, result.after, 'Vendor KYC is now under review');
});

/** POST /admin/vendors/:id/kyc/approve */
export const approveVendorKyc = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const remarks = req.body?.remarks || '';
  const result = await adminService.approveVendorKyc(id, req.user.id, remarks);

  await audit({
    actorId: req.user.id,
    action: 'vendor.kyc.approve',
    entity: 'vendor',
    entityId: String(id),
    before: result.before,
    after: result.after,
    ip: req.ip,
  });

  ok(res, result.after, 'Vendor KYC approved');
});

/** POST /admin/vendors/:id/kyc/reject */
export const rejectVendorKyc = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason, mode, perDocument } = req.body;
  const result = await adminService.rejectVendorKyc(id, req.user.id, { reason, mode, perDocument });

  await audit({
    actorId: req.user.id,
    action: result.targetStatus === 'correction_requested' ? 'vendor.kyc.correction_requested' : 'vendor.kyc.reject',
    entity: 'vendor',
    entityId: String(id),
    before: result.before,
    after: result.after,
    ip: req.ip,
  });

  ok(
    res,
    result.after,
    result.targetStatus === 'correction_requested' ? 'KYC corrections requested' : 'Vendor KYC rejected'
  );
});

/** POST /admin/vendors/:id/suspend */
export const suspendVendor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const reason = req.body?.reason || '';
  const result = await adminService.suspendVendor(id, req.user.id, reason);

  await audit({
    actorId: req.user.id,
    action: 'vendor.suspend',
    entity: 'vendor',
    entityId: String(id),
    before: result.before,
    after: result.after,
    ip: req.ip,
  });

  ok(res, result.after, 'Vendor suspended');
});

/** POST /admin/vendors/:id/activate */
export const activateVendor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const reason = req.body?.reason || '';
  const result = await adminService.activateVendor(id, req.user.id, reason);

  await audit({
    actorId: req.user.id,
    action: 'vendor.activate',
    entity: 'vendor',
    entityId: String(id),
    before: result.before,
    after: result.after,
    ip: req.ip,
  });

  ok(res, result.after, 'Vendor activated');
});

// ============ CUSTOMERS ============

/** GET /admin/customers */
export const listCustomers = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination(req.query);
  const { search, status } = req.query;
  const { items, total } = await adminService.listCustomers({ search, status, page, limit });
  return paged(res, { items, page, limit, total, message: 'Customers retrieved' });
});

/** GET /admin/customers/:id */
export const getCustomerDetail = asyncHandler(async (req, res) => {
  const data = await adminService.getCustomerDetail(req.params.id);
  ok(res, data, 'Customer details retrieved');
});

/** POST /admin/customers/:id/suspend */
export const suspendCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await adminService.suspendCustomer(id);

  await audit({
    actorId: req.user.id,
    action: 'customer.suspend',
    entity: 'user',
    entityId: String(id),
    before: result.before,
    after: { ...result.after, reason: req.body?.reason || null },
    ip: req.ip,
  });

  ok(res, result.after, 'Customer suspended');
});

/** POST /admin/customers/:id/activate */
export const activateCustomer = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await adminService.activateCustomer(id);

  await audit({
    actorId: req.user.id,
    action: 'customer.activate',
    entity: 'user',
    entityId: String(id),
    before: result.before,
    after: { ...result.after, reason: req.body?.reason || null },
    ip: req.ip,
  });

  ok(res, result.after, 'Customer activated');
});

// ============ BACKGROUND JOBS MONITOR ============

/** GET /admin/jobs */
export const listJobs = asyncHandler(async (req, res) => {
  const { page, limit } = parsePagination({ limit: 30, ...req.query });
  const { status, jobName, jobKey, view = 'all' } = req.query;

  if (view === 'scheduled') {
    const { items, total } = await listScheduledJobs({
      status,
      jobKey: jobKey || jobName,
      page,
      limit,
    });
    return paged(res, { items, page, limit, total, message: 'Scheduled jobs retrieved' });
  }

  if (view === 'runs') {
    const [queueRuns, legacyRuns] = await Promise.all([
      listJobRunHistory({ status, jobKey: jobKey || jobName, page, limit }),
      listJobRuns({ status, jobName: jobName || jobKey, page, limit }),
    ]);
    const items = queueRuns.total > 0 ? queueRuns.items : legacyRuns.items;
    const total = queueRuns.total > 0 ? queueRuns.total : legacyRuns.total;
    return paged(res, { items, page, limit, total, message: 'Job runs retrieved' });
  }

  // Default combined view: returns scheduled queue items (failed/pending/running/done) + recent runs
  const [scheduled, queueRuns, legacyRuns] = await Promise.all([
    listScheduledJobs({ status, jobKey: jobKey || jobName, page, limit }),
    listJobRunHistory({
      status: status === 'done' ? 'success' : status,
      jobKey: jobKey || jobName,
      page,
      limit,
    }),
    listJobRuns({
      status: status === 'done' ? 'success' : status,
      jobName: jobName || jobKey,
      page,
      limit,
    }),
  ]);

  const runs = queueRuns.total > 0 ? queueRuns.items : legacyRuns.items;
  const runsTotal = queueRuns.total > 0 ? queueRuns.total : legacyRuns.total;

  return ok(
    res,
    {
      items: runs,
      scheduledJobs: scheduled.items,
      pagination: {
        page,
        limit,
        total: runsTotal,
        totalPages: Math.ceil(runsTotal / limit),
        hasMore: page < Math.ceil(runsTotal / limit),
      },
      scheduledPagination: {
        page,
        limit,
        total: scheduled.total,
        totalPages: Math.ceil(scheduled.total / limit),
        hasMore: page < Math.ceil(scheduled.total / limit),
      },
    },
    'Background jobs retrieved'
  );
});

/** POST /admin/jobs/:id/retry */
export const retryJob = asyncHandler(async (req, res) => {
  const updated = await retryScheduledJob(req.params.id);
  await audit({
    actorId: req.user.id,
    action: 'job.retry',
    entity: 'scheduled_job',
    entityId: String(req.params.id),
    after: { status: updated.status, attempts: updated.attempts },
    ip: req.ip,
  });
  ok(res, updated, 'Scheduled job queued for retry');
});

/** POST /admin/jobs/:jobName/run */
export const runJobNow = asyncHandler(async (req, res) => {
  const { jobName } = req.params;
  const fn = JOB_REGISTRY[jobName];
  if (!fn) {
    return fail(res, `Unknown job "${jobName}". Available: ${Object.keys(JOB_REGISTRY).join(', ')}`, 404);
  }
  const result = await fn();
  await audit({
    actorId: req.user.id,
    action: 'job.run',
    entity: 'background_job',
    entityId: jobName,
    after: result,
    ip: req.ip,
  });
  ok(res, result, `Job "${jobName}" executed`);
});

// Admin routes: roles, permissions, admin users, audit logs, dashboard
// All routes require authentication + 'roles.manage' OR 'audit.view' permission
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middlewares/validate.js';
import { authenticate, requirePermission } from '../../middlewares/auth.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();

// ============ PERMISSIONS (requires 'roles.manage') ============

router.get(
  '/permissions',
  authenticate,
  requirePermission('roles.manage'),
  controller.getPermissions
);

// ============ ROLES (requires 'roles.manage') ============

router.get(
  '/roles',
  authenticate,
  requirePermission('roles.manage'),
  controller.getRoles
);

router.get(
  '/roles/:id',
  authenticate,
  requirePermission('roles.manage'),
  validate({
    params: z.object({ id: z.coerce.number().int().positive() })
  }),
  controller.getRoleById
);

router.post(
  '/roles',
  authenticate,
  requirePermission('roles.manage'),
  validate(schema.createRoleSchema),
  controller.createRole
);

router.put(
  '/roles/:id',
  authenticate,
  requirePermission('roles.manage'),
  validate(schema.updateRoleSchema),
  controller.updateRole
);

// ============ ASSIGN PERMISSIONS TO ROLE (requires 'roles.manage') ============

router.put(
  '/roles/:id/permissions',
  authenticate,
  requirePermission('roles.manage'),
  validate(schema.assignPermissionsSchema),
  controller.assignPermissions
);

// ============ ADMIN USERS (requires 'roles.manage') ============

router.get(
  '/admin-users',
  authenticate,
  requirePermission('roles.manage'),
  controller.getAdminUsers
);

router.get(
  '/admin-users/:id',
  authenticate,
  requirePermission('roles.manage'),
  validate({
    params: z.object({ id: z.coerce.number().int().positive() })
  }),
  controller.getAdminUserById
);

router.post(
  '/admin-users',
  authenticate,
  requirePermission('roles.manage'),
  validate(schema.createAdminUserSchema),
  controller.createAdminUser
);

router.patch(
  '/admin-users/:id/status',
  authenticate,
  requirePermission('roles.manage'),
  validate(schema.updateAdminUserStatusSchema),
  controller.updateAdminUserStatus
);

// ============ AUDIT LOGS (requires 'audit.view') ============

router.get(
  '/audit-logs',
  authenticate,
  requirePermission('audit.view'),
  controller.getAuditLogs
);

// ============ DASHBOARD (requires 'dashboard.view') ============

router.get(
  '/dashboard',
  authenticate,
  requirePermission('dashboard.view'),
  controller.getDashboard
);

// ============ VENDORS (requires 'vendors.kyc.review') ============

router.get(
  '/vendors',
  authenticate,
  requirePermission('vendors.kyc.review'),
  validate(schema.listVendorsSchema),
  controller.listVendors
);

router.get(
  '/vendors/:id',
  authenticate,
  requirePermission('vendors.kyc.review'),
  validate(schema.idParamSchema),
  controller.getVendorDetail
);

router.post(
  '/vendors/:id/kyc/start-review',
  authenticate,
  requirePermission('vendors.kyc.review'),
  validate(schema.idParamSchema),
  controller.startVendorKycReview
);

router.post(
  '/vendors/:id/kyc/approve',
  authenticate,
  requirePermission('vendors.kyc.review'),
  validate(schema.approveVendorKycSchema),
  controller.approveVendorKyc
);

router.post(
  '/vendors/:id/kyc/reject',
  authenticate,
  requirePermission('vendors.kyc.review'),
  validate(schema.rejectVendorKycSchema),
  controller.rejectVendorKyc
);

router.post(
  '/vendors/:id/suspend',
  authenticate,
  requirePermission('vendors.kyc.review'),
  validate(schema.reasonOptionalSchema),
  controller.suspendVendor
);

router.post(
  '/vendors/:id/activate',
  authenticate,
  requirePermission('vendors.kyc.review'),
  validate(schema.reasonOptionalSchema),
  controller.activateVendor
);

// ============ CUSTOMERS (requires 'customers.manage') ============

router.get(
  '/customers',
  authenticate,
  requirePermission('customers.manage'),
  validate(schema.listCustomersSchema),
  controller.listCustomers
);

router.get(
  '/customers/:id',
  authenticate,
  requirePermission('customers.manage'),
  validate(schema.idParamSchema),
  controller.getCustomerDetail
);

router.post(
  '/customers/:id/suspend',
  authenticate,
  requirePermission('customers.manage'),
  validate(schema.reasonOptionalSchema),
  controller.suspendCustomer
);

router.post(
  '/customers/:id/activate',
  authenticate,
  requirePermission('customers.manage'),
  validate(schema.reasonOptionalSchema),
  controller.activateCustomer
);

// ============ BACKGROUND JOBS MONITOR (requires 'dlp.manage') ============

router.get(
  '/jobs',
  authenticate,
  requirePermission('dlp.manage'),
  controller.listJobs
);

router.post(
  '/jobs/:id/retry',
  authenticate,
  requirePermission('dlp.manage'),
  validate(schema.idParamSchema),
  controller.retryJob
);

router.post(
  '/jobs/:jobName/run',
  authenticate,
  requirePermission('dlp.manage'),
  controller.runJobNow
);

export default router;

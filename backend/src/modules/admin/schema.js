// Admin module validation schemas
import { z } from 'zod';

// ============ ROLES & PERMISSIONS ============

export const createRoleSchema = {
  body: z.object({
    code: z.string().min(1).max(40, 'Role code too long'),
    name: z.string().min(1).max(80, 'Role name too long'),
  }),
};

export const updateRoleSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    name: z.string().min(1).max(80).optional(),
  }),
};

export const assignPermissionsSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(), // role_id
  }),
  body: z.object({
    permission_ids: z.array(z.number().int().positive(), {
      errorMap: () => ({ message: 'permission_ids must be array of numbers' })
    }),
  }),
};

// ============ ADMIN USERS ============

export const createAdminUserSchema = {
  body: z.object({
    email: z.string().email('Invalid email'),
    full_name: z.string().min(1).max(120, 'Name too long'),
    role_ids: z.array(z.number().int().positive(), {
      errorMap: () => ({ message: 'role_ids must be array of admin role IDs' })
    }).min(1, 'At least one role required'),
  }),
};

export const updateAdminUserStatusSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    status: z.enum(['active', 'suspended', 'deactivated']),
  }),
};

export const changeAdminPasswordSchema = {
  body: z.object({
    email: z.string().email(),
    old_password: z.string().min(1),
    new_password: z.string().min(8, 'Password must be at least 8 characters'),
  }),
};

// ============ AUDIT LOGS ============

export const getAuditLogsSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
    actor_id: z.coerce.number().int().positive().optional(),
    action: z.string().optional(),
    entity_type: z.string().optional(),
    entity_id: z.string().optional(),
    start_date: z.string().optional(),
    end_date: z.string().optional(),
  }).optional(),
};

// ============ VENDORS (KYC REVIEW) ============

export const idParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};

export const listVendorsSchema = {
  query: z.object({
    kyc_status: z.enum(['draft', 'submitted', 'under_review', 'correction_requested', 'approved', 'rejected', 'suspended']).optional(),
    search: z.string().max(120).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const approveVendorKycSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    remarks: z.string().max(500).optional(),
  }).optional().default({}),
};

export const rejectVendorKycSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    reason: z.string().trim().min(1, 'Reason is required').max(500),
    mode: z.enum(['reject', 'correction']).optional(),
    perDocument: z.array(z.object({
      docId: z.coerce.number().int().positive(),
      reason: z.string().trim().min(1).max(255),
    })).optional().default([]),
  }),
};

export const reasonOptionalSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    reason: z.string().max(500).optional(),
  }).optional().default({}),
};

// ============ CUSTOMERS ============

export const listCustomersSchema = {
  query: z.object({
    search: z.string().max(120).optional(),
    status: z.enum(['active', 'suspended', 'deactivated']).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

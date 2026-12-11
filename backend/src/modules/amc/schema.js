import { z } from 'zod';

const emptyToUndefined = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  return val;
};

const parseBool = (val) => {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1;
  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    if (['true', '1', 'yes', 'y'].includes(s)) return true;
    if (['false', '0', 'no', 'n'].includes(s)) return false;
  }
  return val;
};

const parseStringArray = (val) => {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === 'string') {
    const t = val.trim();
    if (!t) return [];
    if (t.startsWith('[')) {
      try {
        const parsed = JSON.parse(t);
        return Array.isArray(parsed) ? parsed.map((v) => String(v).trim()).filter(Boolean) : [];
      } catch {
        return [];
      }
    }
    return t.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return undefined;
};

export const idParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};

export const listSubscriptionsSchema = {
  query: z.object({
    status: z.enum(['pending', 'active', 'expired', 'cancelled']).optional(),
    unassigned: z.preprocess((v) => (v === undefined ? undefined : parseBool(v)), z.boolean().optional()),
    expiringSoon: z.preprocess((v) => (v === undefined ? undefined : parseBool(v)), z.boolean().optional()),
    search: z.string().trim().max(120).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
};

export const subscribePlanSchema = {
  body: z.object({
    planId: z.coerce.number().int().positive(),
    projectId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    siteName: z.preprocess(emptyToUndefined, z.string().trim().max(160).optional()),
    capacityKw: z.preprocess(emptyToUndefined, z.coerce.number().positive('Capacity (kW) must be positive').optional()),
    propertyType: z.preprocess(emptyToUndefined, z.enum(['residential', 'commercial', 'industrial']).optional()),
    city: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
    state: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
    paymentMethod: z.enum(['online', 'offline']).optional().default('online'),
    utrReference: z.preprocess(emptyToUndefined, z.string().trim().max(60).optional()),
    notes: z.preprocess(emptyToUndefined, z.string().trim().max(1000).optional()),
  }),
};

export const customerScheduleVisitSchema = {
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    reason: z.string().trim().min(2, 'Visit reason is required').max(80),
    description: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
    scheduledOn: z.preprocess(emptyToUndefined, z.string().trim().max(30).optional()),
  }),
};

export const renewSubscriptionSchema = {
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z
    .object({
      mode: z.enum(['same_vendor', 'rebid']).optional().default('same_vendor'),
      durationMonths: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(60).optional()),
      notes: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
      paymentMethod: z.enum(['online', 'offline']).optional().default('online'),
      utrReference: z.preprocess(emptyToUndefined, z.string().trim().max(60).optional()),
    })
    .optional()
    .default({}),
};

export const vendorScheduleVisitSchema = {
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z
    .object({
      scheduledOn: z.preprocess(emptyToUndefined, z.string().trim().max(30).optional()),
      reason: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
      description: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
      notes: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
    })
    .optional()
    .default({}),
};

export const vendorCompleteVisitSchema = {
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z
    .object({
      report: z.preprocess(emptyToUndefined, z.string().trim().max(3000).optional()),
      summary: z.preprocess(emptyToUndefined, z.string().trim().max(3000).optional()),
      notes: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
      nextVisitDate: z.preprocess(emptyToUndefined, z.string().trim().max(30).optional()),
      checklist: z.any().optional(),
    })
    .optional()
    .default({}),
};

export const adminCreatePlanSchema = {
  body: z.object({
    code: z.string().trim().min(2).max(30).regex(/^[a-z0-9_-]+$/i, 'Alphanumeric code required'),
    name: z.string().trim().min(2).max(80),
    visitsPerYear: z.coerce.number().int().min(1).max(365),
    ratePerKwpYear: z.coerce.number().nonnegative(),
    coverage: z.preprocess(parseStringArray, z.array(z.string().trim().min(1).max(80)).optional().default([])),
    isActive: z.preprocess((v) => (v === undefined ? true : parseBool(v)), z.boolean()).optional().default(true),
  }),
};

export const adminUpdatePlanSchema = {
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    visitsPerYear: z.coerce.number().int().min(1).max(365).optional(),
    ratePerKwpYear: z.coerce.number().nonnegative().optional(),
    coverage: z.preprocess(parseStringArray, z.array(z.string().trim().min(1).max(80)).optional()),
    isActive: z.preprocess((v) => (v === undefined ? undefined : parseBool(v)), z.boolean().optional()),
  }),
};

export const adminAssignVendorSchema = {
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    vendorId: z.coerce.number().int().positive(),
    note: z.preprocess(emptyToUndefined, z.string().trim().max(500).optional()),
  }),
};

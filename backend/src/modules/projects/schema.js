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
  return undefined;
};

export const codeParamSchema = {
  params: z.object({
    code: z.string().trim().min(1).max(40),
  }),
};

export const listMyProjectsSchema = {
  query: z.object({
    status: z.string().trim().max(60).optional(),
    type: z.enum(['new', 'om']).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const adminListProjectsSchema = {
  query: z.object({
    status: z.string().trim().max(60).optional(),
    propertyType: z.enum(['residential', 'commercial', 'industrial']).optional(),
    type: z.enum(['new', 'om']).optional(),
    delayed: z.preprocess((v) => (v === undefined || v === '' ? undefined : parseBool(v)), z.boolean().optional()),
    pending: z.preprocess((v) => (v === undefined || v === '' ? undefined : parseBool(v)), z.boolean().optional()),
    search: z.string().trim().max(120).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const reassignVendorSchema = {
  params: z.object({
    code: z.string().trim().min(1).max(40),
  }),
  body: z.object({
    newBidId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    newVendorId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    reason: z.string().trim().min(2, 'Reason for reassignment is required').max(500),
    remarks: z.preprocess(emptyToUndefined, z.string().trim().max(500).optional()),
    autoPick: z.boolean().optional(),
  }),
};

export const postUpdateSchema = {
  params: z.object({
    code: z.string().trim().min(1).max(40),
  }),
  body: z.object({
    title: z.preprocess(emptyToUndefined, z.string().trim().max(160).optional()),
    description: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
    note: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
    progressPct: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(100).optional()),
  }),
};

export const uploadDocumentsSchema = {
  params: z.object({
    code: z.string().trim().min(1).max(40),
  }),
  body: z.object({
    docType: z.preprocess(
      emptyToUndefined,
      z
        .enum(['warranty', 'installation_photo', 'invoice', 'agreement', 'completion', 'milestone_proof', 'other'])
        .optional()
    ),
    title: z.preprocess(emptyToUndefined, z.string().trim().max(160).optional()),
    milestoneId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  }),
};

export const updateMilestoneSchema = {
  params: z.object({
    code: z.string().trim().min(1).max(40),
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    status: z.preprocess(emptyToUndefined, z.enum(['upcoming', 'due', 'paid', 'verified', 'completed']).optional()),
    dueOn: z.preprocess(emptyToUndefined, z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'dueOn must be YYYY-MM-DD').optional()),
    payMode: z.preprocess(emptyToUndefined, z.enum(['full', 'partial']).optional()),
    receivedAmount: z.preprocess(emptyToUndefined, z.coerce.number().min(0).optional()),
    note: z.preprocess(emptyToUndefined, z.string().trim().max(500).optional()),
  }),
};

export const scheduleProjectSchema = {
  params: z.object({
    code: z.string().trim().min(1).max(40),
  }),
  body: z.object({
    scheduledStart: z.preprocess(
      emptyToUndefined,
      z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'scheduledStart must be YYYY-MM-DD').optional()
    ),
    expectedCompletionAt: z.preprocess(emptyToUndefined, z.string().trim().max(40).optional()),
    milestones: z
      .array(
        z.object({
          id: z.coerce.number().int().positive(),
          dueOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'dueOn must be YYYY-MM-DD').nullable(),
        })
      )
      .optional(),
    note: z.preprocess(emptyToUndefined, z.string().trim().max(500).optional()),
  }),
};

export const cancelProjectSchema = {
  params: z.object({
    code: z.string().trim().min(1).max(40),
  }),
  body: z.object({
    reason: z.string().trim().min(2, 'Cancellation reason is required').max(100),
    description: z.preprocess(emptyToUndefined, z.string().trim().max(500).optional()),
  }),
};

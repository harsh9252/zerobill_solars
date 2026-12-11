import { z } from 'zod';

const emptyToUndefined = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  return val;
};

export const projectCodeParamSchema = {
  params: z.object({
    code: z.string().trim().min(1).max(40),
  }),
};

export const scheduleIdParamSchema = {
  params: z.object({
    scheduleId: z.coerce.number().int().positive(),
  }),
};

export const idParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};

export const payScheduleSchema = {
  params: z.object({
    scheduleId: z.coerce.number().int().positive(),
  }),
  body: z.object({
    method: z.preprocess(emptyToUndefined, z.enum(['online', 'offline']).default('online')),
    flow: z.preprocess(emptyToUndefined, z.enum(['instant', 'order']).default('instant')),
    amount: z.preprocess(emptyToUndefined, z.coerce.number().positive().optional()),
    utrReference: z.preprocess(emptyToUndefined, z.string().trim().max(60).optional()),
    idempotencyKey: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  }),
};

export const payMilestoneSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    method: z.preprocess(emptyToUndefined, z.enum(['online', 'offline']).default('online')),
    flow: z.preprocess(emptyToUndefined, z.enum(['instant', 'order']).default('instant')),
    amount: z.preprocess(emptyToUndefined, z.coerce.number().positive().optional()),
    utrReference: z.preprocess(emptyToUndefined, z.string().trim().max(60).optional()),
    idempotencyKey: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  }),
};

export const submitProofSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    amount: z.preprocess(emptyToUndefined, z.coerce.number().positive().optional()),
    utrReference: z.preprocess(emptyToUndefined, z.string().trim().max(60).optional()),
    idempotencyKey: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  }),
};

export const payFeeSchema = {
  body: z.object({
    feeType: z.enum(['bid_unlock', 'capacity_estimation', 'landbank_access', 'ad_purchase', 'amc', 'other']),
    requirementId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    amount: z.preprocess(emptyToUndefined, z.coerce.number().nonnegative().optional()),
    method: z.preprocess(emptyToUndefined, z.enum(['online', 'offline']).default('online')),
    utrReference: z.preprocess(emptyToUndefined, z.string().trim().max(60).optional()),
    idempotencyKey: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
    note: z.preprocess(emptyToUndefined, z.string().trim().max(255).optional()),
  }),
};

export const listMyPaymentsSchema = {
  query: z.object({
    status: z.string().trim().max(40).optional(),
    feeType: z.string().trim().max(40).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const listInvoicesSchema = {
  query: z.object({
    invoiceType: z.string().trim().max(40).optional(),
    projectCode: z.string().trim().max(40).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const adminListPaymentsSchema = {
  query: z.object({
    status: z.string().trim().max(40).optional(),
    feeType: z.string().trim().max(40).optional(),
    method: z.enum(['online', 'offline']).optional(),
    projectCode: z.string().trim().max(40).optional(),
    search: z.string().trim().max(80).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const rejectPaymentSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    reason: z.string().trim().min(2, 'Rejection reason is required').max(255),
  }),
};

export const adminListSettlementsSchema = {
  query: z.object({
    status: z.string().trim().max(40).optional(),
    projectCode: z.string().trim().max(40).optional(),
    vendorId: z.coerce.number().int().positive().optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const releaseSettlementSchema = {
  body: z
    .object({
      projectCode: z.preprocess(emptyToUndefined, z.string().trim().min(1).max(40).optional()),
      milestoneId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
      scheduleId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
      settlementId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
      payoutReference: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
      note: z.preprocess(emptyToUndefined, z.string().trim().max(255).optional()),
    })
    .refine(
      (data) => Boolean(data.projectCode || data.milestoneId || data.scheduleId || data.settlementId),
      { message: 'Provide projectCode, milestoneId, scheduleId, or settlementId' }
    ),
};

export const refundSchema = {
  body: z.object({
    paymentId: z.coerce.number().int().positive(),
    amount: z.preprocess(emptyToUndefined, z.coerce.number().positive().optional()),
    reason: z.string().trim().min(2, 'Refund reason is required').max(255),
  }),
};

export const vendorIdParamSchema = {
  params: z.object({
    vendorId: z.coerce.number().int().positive(),
  }),
};

import { z } from 'zod';

export const idParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};

export const listSlotsSchema = {
  query: z.object({
    isActive: z.enum(['true', 'false', '1', '0']).optional(),
    placement: z.string().max(60).optional(),
  }),
};

export const createSlotSchema = {
  body: z.object({
    code: z.string().trim().min(2).max(60).regex(/^[a-z0-9_-]+$/i, 'Invalid slot code'),
    name: z.string().trim().min(2).max(120),
    placement: z.string().trim().min(2).max(60),
    pricePerDay: z.coerce.number().min(0).default(0),
    rules: z.record(z.any()).nullable().optional(),
    isActive: z.boolean().optional().default(true),
  }),
};

export const updateSlotSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    placement: z.string().trim().min(2).max(60).optional(),
    pricePerDay: z.coerce.number().min(0).optional(),
    rules: z.record(z.any()).nullable().optional(),
    isActive: z.boolean().optional(),
  }),
};

export const listCampaignsSchema = {
  query: z.object({
    status: z.enum(['pending', 'active', 'paused', 'ended', 'rejected']).optional(),
    slotId: z.coerce.number().int().positive().optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD');

export const createCampaignSchema = {
  body: z.object({
    slotId: z.coerce.number().int().positive(),
    buyerUserId: z.coerce.number().int().positive().optional(),
    title: z.string().trim().min(2).max(160),
    imagePath: z.string().trim().max(255).nullable().optional(),
    targetUrl: z.string().trim().max(255).nullable().optional(),
    startsOn: dateStr,
    endsOn: dateStr,
    amount: z.coerce.number().min(0).optional(),
    status: z.enum(['pending', 'active', 'paused', 'ended', 'rejected']).optional().default('pending'),
  }),
};

export const updateCampaignSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    slotId: z.coerce.number().int().positive().optional(),
    title: z.string().trim().min(2).max(160).optional(),
    imagePath: z.string().trim().max(255).nullable().optional(),
    targetUrl: z.string().trim().max(255).nullable().optional(),
    startsOn: dateStr.optional(),
    endsOn: dateStr.optional(),
    amount: z.coerce.number().min(0).optional(),
    status: z.enum(['pending', 'active', 'paused', 'ended', 'rejected']).optional(),
  }),
};

export const updateCampaignStatusSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    status: z.enum(['pending', 'active', 'paused', 'ended', 'rejected']),
  }),
};

export const activeAdsQuerySchema = {
  query: z.object({
    placement: z.string().max(60).optional(),
  }),
};

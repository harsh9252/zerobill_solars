import { z } from 'zod';

const idParams = z.object({
  id: z.coerce.number().int().positive(),
});

export const dlpIdParamSchema = { params: idParams };

export const createDlpRequestSchema = {
  body: z
    .object({
      projectCode: z.string().trim().max(40).optional(),
      projectId: z.coerce.number().int().positive().optional(),
      reason: z.string().trim().min(2, 'Reason is required').max(80).optional().default('Other'),
      description: z.string().trim().min(3, 'Description is required').max(2000),
      attachments: z
        .array(
          z.union([
            z.string().trim().min(1).max(255),
            z.object({
              filePath: z.string().trim().min(1).max(255),
              originalName: z.string().trim().max(190).optional(),
              sizeBytes: z.coerce.number().int().nonnegative().optional(),
            }),
          ])
        )
        .optional()
        .default([]),
    })
    .refine((d) => Boolean(d.projectCode || d.projectId), {
      message: 'projectCode or projectId is required',
      path: ['projectCode'],
    }),
};

export const listDlpSchema = {
  query: z.object({
    status: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
};

export const vendorResolveDlpSchema = {
  params: idParams,
  body: z
    .object({
      note: z.string().trim().max(2000).optional(),
      vendorResponse: z.string().trim().max(2000).optional(),
    })
    .optional()
    .default({}),
};

export const vendorRespondDlpSchema = {
  params: idParams,
  body: z
    .object({
      status: z.enum(['in_progress', 'under_review', 'resolved']).optional().default('resolved'),
      note: z.string().trim().max(2000).optional(),
      vendorResponse: z.string().trim().max(2000).optional(),
    })
    .optional()
    .default({}),
};

export const customerConfirmDlpSchema = {
  params: idParams,
  body: z.object({
    confirmed: z.boolean(),
    note: z.string().trim().max(500).optional(),
  }),
};

export const customerRejectResolutionSchema = {
  params: idParams,
  body: z
    .object({
      note: z.string().trim().max(500).optional(),
    })
    .optional()
    .default({}),
};

export const adminDecideDlpSchema = {
  params: idParams,
  body: z.object({
    decision: z.enum(['genuine', 'fraudulent']),
    note: z.string().trim().max(500).optional(),
    action: z.enum(['push_to_vendor', 'resolve']).optional(),
    block: z.enum(['customer', 'vendor', 'none']).optional(),
  }),
};

export const adminGenuineDlpSchema = {
  params: idParams,
  body: z
    .object({
      action: z.enum(['push_to_vendor', 'resolve']).optional().default('push_to_vendor'),
      note: z.string().trim().max(500).optional(),
    })
    .optional()
    .default({}),
};

export const adminFraudDlpSchema = {
  params: idParams,
  body: z.object({
    block: z.enum(['customer', 'vendor', 'none']).optional().default('customer'),
    reason: z.string().trim().min(2, 'Reason is required').max(500),
  }),
};

import { z } from 'zod';

const idParams = z.object({
  id: z.coerce.number().int().positive(),
});

export const issueIdParamSchema = { params: idParams };

export const createIssueSchema = {
  body: z.object({
    projectCode: z.string().trim().max(40).optional().nullable(),
    projectId: z.coerce.number().int().positive().optional().nullable(),
    category: z.string().trim().min(2, 'Category is required').max(80),
    description: z.string().trim().min(5, 'Description must be at least 5 characters').max(3000),
  }),
};

export const listIssuesSchema = {
  query: z.object({
    status: z.string().trim().optional(),
    projectCode: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
};

export const addCommentSchema = {
  params: idParams,
  body: z
    .object({
      body: z.string().trim().min(1).max(2000).optional(),
      message: z.string().trim().min(1).max(2000).optional(),
      comment: z.string().trim().min(1).max(2000).optional(),
    })
    .refine((d) => Boolean(d.body || d.message || d.comment), {
      message: 'Comment body is required',
      path: ['body'],
    }),
};

export const reopenIssueSchema = {
  params: idParams,
  body: z
    .object({
      reason: z.string().trim().max(500).optional(),
    })
    .optional()
    .default({}),
};

export const resolveIssueSchema = {
  params: idParams,
  body: z
    .object({
      resolutionNote: z.string().trim().max(500).optional(),
      note: z.string().trim().max(500).optional(),
      status: z.enum(['resolved', 'closed']).optional().default('resolved'),
    })
    .optional()
    .default({}),
};

export const adminListIssuesSchema = {
  query: z.object({
    status: z.string().trim().optional(),
    category: z.string().trim().optional(),
    assignedTo: z.coerce.number().int().positive().optional(),
    projectCode: z.string().trim().optional(),
    search: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
};

export const adminAssignSchema = {
  params: idParams,
  body: z.object({
    adminId: z.coerce.number().int().positive(),
  }),
};

export const adminStatusSchema = {
  params: idParams,
  body: z.object({
    status: z.enum(['open', 'under_review', 'resolved', 'closed', 'reopened']),
    expectedResolutionOn: z.string().trim().optional().nullable(),
    note: z.string().trim().max(500).optional(),
  }),
};

export const adminMediateSchema = {
  params: idParams,
  body: z
    .object({
      body: z.string().trim().min(2).max(2000).optional(),
      message: z.string().trim().min(2).max(2000).optional(),
      expectedResolutionOn: z.string().trim().optional().nullable(),
    })
    .refine((d) => Boolean(d.body || d.message), {
      message: 'Mediation comment is required',
      path: ['body'],
    }),
};

export const createSupportTicketSchema = {
  body: z.object({
    subject: z.string().trim().min(2, 'Subject is required').max(160),
    message: z.string().trim().min(2, 'Message is required').max(3000),
  }),
};

export const adminListTicketsSchema = {
  query: z.object({
    status: z.enum(['open', 'in_progress', 'closed']).optional(),
    search: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
};

export const adminUpdateTicketSchema = {
  params: idParams,
  body: z
    .object({
      status: z.enum(['open', 'in_progress', 'closed']).optional(),
      adminReply: z.string().trim().max(2000).optional(),
    })
    .refine((d) => Boolean(d.status || d.adminReply !== undefined), {
      message: 'Provide status or adminReply',
    }),
};

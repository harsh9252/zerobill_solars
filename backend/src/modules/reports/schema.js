import { z } from 'zod';

const dateStr = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .optional();

export const reportQuerySchema = {
  query: z.object({
    from: dateStr,
    to: dateStr,
    status: z.string().trim().max(40).optional(),
    feeType: z.string().trim().max(40).optional(),
    format: z.enum(['json', 'csv']).optional().default('json'),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

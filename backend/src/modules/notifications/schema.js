// Notifications validation schemas
import { z } from 'zod';

export const getNotificationsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    unreadOnly: z.enum(['true', 'false']).default('false'),
  }),
});

export const markReadSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});

export const markAllReadSchema = z.object({
  body: z.object({}),
});

export const preferencesSchema = z.object({
  body: z.object({
    in_app: z.boolean().default(true),
    email: z.boolean().default(true),
    sms: z.boolean().default(true),
  }),
});

import { z } from 'zod';

const emptyToUndefined = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  return val;
};

export const threadIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};

export const adminProjectCodeParamSchema = {
  params: z.object({
    code: z.string().trim().min(1).max(40),
  }),
};

export const listThreadsSchema = {
  query: z.object({
    status: z.preprocess(emptyToUndefined, z.enum(['all', 'awaiting', 'ongoing', 'completed']).optional()),
    search: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  }),
};

export const listMessagesSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({
    after: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).optional()),
    limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(100).optional()),
  }),
};

export const sendMessageSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    body: z.preprocess(emptyToUndefined, z.string().trim().max(4000).optional()),
    message: z.preprocess(emptyToUndefined, z.string().trim().max(4000).optional()),
  }),
};

export const markReadSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    lastReadMessageId: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).optional()),
  }),
};

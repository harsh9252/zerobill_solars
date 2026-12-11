import { z } from 'zod';

const codeParams = z.object({
  code: z.string().trim().min(1, 'Project code is required').max(40),
});

export const codeParamSchema = {
  params: codeParams,
};

export const requestCompletionSchema = {
  params: codeParams,
  body: z
    .object({
      note: z.string().trim().max(500).optional(),
      photos: z.any().optional(),
      documents: z.any().optional(),
    })
    .optional()
    .default({}),
};

export const withholdSchema = {
  params: codeParams,
  body: z.object({
    reason: z.string().trim().min(3, 'Please provide a reason (at least 3 characters)').max(500),
  }),
};

export const verifyOtpSchema = {
  params: codeParams,
  body: z.object({
    otp: z.string().trim().regex(/^\d{4,8}$/, 'OTP must be 4 to 8 digits'),
  }),
};

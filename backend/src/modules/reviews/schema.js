import { z } from 'zod';

const ratingField = z.coerce.number().int().min(1).max(5);

export const createReviewSchema = {
  body: z
    .object({
      projectCode: z.string().trim().min(1).max(40).optional(),
      projectId: z.coerce.number().int().positive().optional(),
      overall: ratingField.optional(),
      ratingOverall: ratingField.optional(),
      vendorRating: ratingField.optional(),
      installationQuality: ratingField.optional(),
      ratingQuality: ratingField.optional(),
      professionalism: ratingField.optional(),
      ratingProfessionalism: ratingField.optional(),
      timeline: ratingField.optional(),
      ratingTimeline: ratingField.optional(),
      platformRating: ratingField.optional(),
      ratingPlatform: ratingField.optional(),
      comment: z.string().trim().max(2000).optional(),
      feedback: z.string().trim().max(2000).optional(),
    })
    .refine((d) => Boolean(d.projectCode || d.projectId), {
      message: 'projectCode is required',
      path: ['projectCode'],
    })
    .refine((d) => Boolean(d.overall ?? d.ratingOverall ?? d.vendorRating), {
      message: 'overall rating (1-5) is required',
      path: ['overall'],
    }),
};

export const updateReviewSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    overall: ratingField.optional(),
    ratingOverall: ratingField.optional(),
    vendorRating: ratingField.optional(),
    installationQuality: ratingField.optional(),
    ratingQuality: ratingField.optional(),
    professionalism: ratingField.optional(),
    ratingProfessionalism: ratingField.optional(),
    timeline: ratingField.optional(),
    ratingTimeline: ratingField.optional(),
    platformRating: ratingField.optional(),
    ratingPlatform: ratingField.optional(),
    comment: z.string().trim().max(2000).optional(),
    feedback: z.string().trim().max(2000).optional(),
    removePhotoIds: z.array(z.coerce.number().int().positive()).optional(),
  }),
};

export const vendorReviewsParamSchema = {
  params: z.object({
    vendorId: z.coerce.number().int().positive(),
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  }),
};

export const projectCodeParamSchema = {
  params: z.object({
    code: z.string().trim().min(1).max(40),
  }),
};

export const replyReviewSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    reply: z.string().trim().min(2, 'Reply must be at least 2 characters').max(1000),
  }),
};

import { z } from 'zod';

export const listingsQuerySchema = z.object({
  query: z.object({
    tab: z.enum(['all', 'mine']).optional().default('all'),
    type: z.enum(['available', 'wanted']).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  }),
});

export const createListingSchema = z.object({
  body: z.object({
    listingType: z.enum(['available', 'wanted']).default('available'),
    title: z.string().trim().min(2).max(160).optional(),
    city: z.string().trim().min(1).max(80),
    description: z.string().trim().max(2000).optional().default(''),
    chips: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

export const updateListingSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    listingType: z.enum(['available', 'wanted']).optional(),
    title: z.string().trim().min(2).max(160).optional(),
    city: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(2000).optional(),
    chips: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
});

export const requirementsQuerySchema = z.object({
  query: z.object({
    scope: z.enum(['opportunities', 'mine']).optional().default('opportunities'),
    status: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  }),
});

export const createRequirementSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2).max(160),
    category: z.string().trim().max(60).optional(),
    propertyType: z.string().trim().min(1).max(60),
    city: z.string().trim().min(1).max(80),
    items: z.union([
      z.string().min(2),
      z.array(z.object({
        product: z.string().trim().min(1),
        qty: z.coerce.number().positive(),
        unit: z.string().trim().optional().default('Unit'),
      })).min(1),
    ]),
    notes: z.string().trim().max(2000).optional().default(''),
  }),
});

export const submitBidSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    items: z.union([
      z.string().min(2),
      z.array(z.object({
        name: z.string().trim().min(1),
        qty: z.coerce.number().positive(),
        unit: z.string().trim().optional().default('Unit'),
        brand: z.string().trim().min(1),
        unitPrice: z.coerce.number().positive(),
      })).min(1),
    ]),
    deliveryDays: z.coerce.number().int().positive().max(365).optional().default(21),
    notes: z.string().trim().max(2000).optional().default(''),
  }),
});

export const updateBidSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    items: z.union([
      z.string().min(2),
      z.array(z.object({
        name: z.string().trim().min(1),
        qty: z.coerce.number().positive(),
        unit: z.string().trim().optional().default('Unit'),
        brand: z.string().trim().min(1),
        unitPrice: z.coerce.number().positive(),
      })).min(1),
    ]),
    deliveryDays: z.coerce.number().int().positive().max(365).optional(),
    notes: z.string().trim().max(2000).optional(),
  }),
});

export const finalizeSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    bidId: z.coerce.number().int().positive(),
    method: z.enum(['platform', 'outside']).default('platform'),
  }),
});

export const ordersQuerySchema = z.object({
  query: z.object({
    scope: z.enum(['opps', 'requested']).optional().default('opps'),
  }),
});

export const payOrderSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    reference: z.string().trim().max(80).optional(),
  }).optional().default({}),
});

export const disputeOrderSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    reason: z.string().trim().min(2).max(120),
    description: z.string().trim().max(2000).optional().default(''),
  }),
});

export const reportSchema = z.object({
  body: z.object({
    targetType: z.enum(['listing', 'requirement', 'order']),
    targetId: z.coerce.number().int().positive(),
    reason: z.string().trim().min(2).max(80),
    details: z.string().trim().max(500).optional().default(''),
  }),
});

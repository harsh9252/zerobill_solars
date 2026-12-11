// Config & admin validation schemas
import { z } from 'zod';

// Settings update: validate value_type matches the actual value
export const updateSettingSchema = {
  params: z.object({
    setting_key: z.string().min(1),
  }),
  body: z.object({
    value: z.union([z.string(), z.number()]),
  }),
};

// Category (master data) CRUD
export const createCategorySchema = z.object({
  body: z.object({
    category: z.string().min(1).max(60),
    code: z.string().min(1).max(80),
    label: z.string().min(1).max(160),
    sort_order: z.number().int().default(0),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    label: z.string().min(1).max(160).optional(),
    sort_order: z.number().int().optional(),
    is_active: z.boolean().optional(),
  }),
});

// Banner CRUD
export const createBannerSchema = z.object({
  body: z.object({
    placement: z.string().min(1).max(40),
    title: z.string().min(1).max(160).optional(),
    body: z.string().optional(),
    audience: z.enum(['all', 'customer', 'vendor']).default('all'),
    is_dismissible: z.boolean().default(true),
    is_active: z.boolean().default(true),
    starts_at: z.string().datetime().optional(),
    ends_at: z.string().datetime().optional(),
  }),
});

export const updateBannerSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    title: z.string().min(1).max(160).optional(),
    body: z.string().optional(),
    audience: z.enum(['all', 'customer', 'vendor']).optional(),
    is_dismissible: z.boolean().optional(),
    is_active: z.boolean().optional(),
    starts_at: z.string().datetime().optional(),
    ends_at: z.string().datetime().optional(),
  }),
});

// Learn more (on-grid, off-grid, hybrid)
export const updateLearnMoreSchema = z.object({
  params: z.object({
    slug: z.string().min(1),
  }),
  body: z.object({
    title: z.string().min(1).max(160),
    body: z.string().min(1),
  }),
});

// CMS pages
export const updatePageSchema = z.object({
  params: z.object({
    slug: z.string().min(1),
  }),
  body: z.object({
    title: z.string().min(1).max(160),
    body: z.string().min(1),
  }),
});

// Notification templates
export const updateNotificationTemplateSchema = z.object({
  params: z.object({
    template_key: z.string().min(1),
  }),
  body: z.object({
    subject: z.string().min(1).optional(),
    body: z.string().min(1).optional(),
    channel: z.enum(['in_app', 'email', 'sms', 'push']).optional(),
    is_active: z.boolean().optional(),
  }),
});

// Milestone template items - must total 100%
export const updateMilestoneTemplateSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    items: z.array(
      z.object({
        seq: z.number().int().positive(),
        title: z.string().min(1).max(120),
        description: z.string().optional(),
        percent: z.number().min(0).max(100),
        is_final: z.boolean().optional().default(false),
      })
    ),
  }).refine(
    (data) => {
      const total = data.items.reduce((sum, item) => sum + item.percent, 0);
      return total === 100;
    },
    { message: 'Milestone percentages must total 100' }
  ),
});

// Pagination
export const paginationSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

// Query filters
export const settingFiltersSchema = z.object({
  query: z.object({
    group_name: z.string().optional(),
  }),
});

export const categoryFiltersSchema = z.object({
  query: z.object({
    category: z.string().optional(),
  }),
});

export const bannerFiltersSchema = z.object({
  query: z.object({
    placement: z.string().optional(),
    audience: z.enum(['all', 'customer', 'vendor']).optional(),
  }),
});

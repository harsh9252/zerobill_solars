// Config routes: public endpoints at /api/v1/public, admin at /api/v1/admin/config
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middlewares/validate.js';
import { authenticate, requirePermission } from '../../middlewares/auth.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();
const publicRouter = Router();
const adminRouter = Router();

// ============ PUBLIC ROUTES (no auth required) ============
// Base: /api/v1/public

publicRouter.get('/settings', controller.getPublicSettings);
publicRouter.get('/categories', validate(schema.categoryFiltersSchema), controller.getCategories);
publicRouter.get('/banners', validate(schema.bannerFiltersSchema), controller.getBanners);
publicRouter.get('/learn-more/:slug', controller.getLearnMore);
publicRouter.get('/pages/:slug', controller.getPage);
publicRouter.get('/milestone-templates', controller.getMilestoneTemplates);
publicRouter.get('/locations', controller.getLocations);

// ============ ADMIN ROUTES (requires authentication + 'config.manage' permission) ============
// Base: /api/v1/admin/config

// Settings
adminRouter.get(
  '/settings',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.settingFiltersSchema),
  controller.getAdminSettings
);

adminRouter.put(
  '/settings/:setting_key',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.updateSettingSchema),
  controller.updateSetting
);

// Categories
adminRouter.get(
  '/categories',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.categoryFiltersSchema),
  controller.getAdminCategories
);

adminRouter.post(
  '/categories',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.createCategorySchema),
  controller.createCategory
);

adminRouter.put(
  '/categories/:id',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.updateCategorySchema),
  controller.updateCategory
);

adminRouter.delete(
  '/categories/:id',
  authenticate,
  requirePermission('config.manage'),
  validate(z.object({ params: z.object({ id: z.coerce.number().int().positive() }) })),
  controller.deleteCategory
);

// Banners
adminRouter.get(
  '/banners',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.bannerFiltersSchema),
  controller.getAdminBanners
);

adminRouter.post(
  '/banners',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.createBannerSchema),
  controller.createBanner
);

adminRouter.put(
  '/banners/:id',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.updateBannerSchema),
  controller.updateBanner
);

adminRouter.delete(
  '/banners/:id',
  authenticate,
  requirePermission('config.manage'),
  validate(z.object({ params: z.object({ id: z.coerce.number().int().positive() }) })),
  controller.deleteBanner
);

// Learn More
adminRouter.get(
  '/learn-more',
  authenticate,
  requirePermission('config.manage'),
  controller.getAdminLearnMore
);

adminRouter.put(
  '/learn-more/:slug',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.updateLearnMoreSchema),
  controller.updateAdminLearnMore
);

// CMS Pages
adminRouter.get(
  '/pages',
  authenticate,
  requirePermission('config.manage'),
  controller.getAdminPages
);

adminRouter.put(
  '/pages/:slug',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.updatePageSchema),
  controller.updateAdminPage
);

// Notification Templates
adminRouter.get(
  '/notification-templates',
  authenticate,
  requirePermission('config.manage'),
  controller.getAdminNotificationTemplates
);

adminRouter.put(
  '/notification-templates/:template_key',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.updateNotificationTemplateSchema),
  controller.updateAdminNotificationTemplate
);

// Milestone Templates
adminRouter.get(
  '/milestone-templates',
  authenticate,
  requirePermission('config.manage'),
  controller.getAdminMilestoneTemplates
);

adminRouter.put(
  '/milestone-templates/:id',
  authenticate,
  requirePermission('config.manage'),
  validate(schema.updateMilestoneTemplateSchema),
  controller.updateAdminMilestoneTemplate
);

export { publicRouter, adminRouter };
export default router;

// Config controller: settings, categories, banners, learn-more, pages, templates
import { ok, created, fail, asyncHandler } from '../../utils/response.js';
import { query as auditLog, query } from '../../config/db.js';
import * as configService from './service.js';
import { clearCache as clearRuntimeSettingsCache } from '../../services/settings.js';

// ============ PUBLIC ENDPOINTS (no auth) ============

/** GET /api/v1/public/settings - Public settings only (is_public=1) */
export const getPublicSettings = asyncHandler(async (req, res) => {
  const settings = await configService.getPublicSettings();
  const data = {};
  settings.forEach((s) => {
    data[s.setting_key] = s.setting_value;
  });
  ok(res, data, 'Settings retrieved');
});

/** GET /api/v1/public/categories - Master categories */
export const getCategories = asyncHandler(async (req, res) => {
  const filters = {
    category: req.query.category,
  };
  const data = await configService.getCategories(filters);
  ok(res, data, 'Categories retrieved');
});

/** GET /api/v1/public/banners - Banners by placement */
export const getBanners = asyncHandler(async (req, res) => {
  const filters = {
    placement: req.query.placement,
    audience: req.query.audience || (req.user?.role === 'customer' ? 'customer' : req.user?.role === 'vendor' ? 'vendor' : undefined),
  };
  const data = await configService.getBanners(filters);
  ok(res, data, 'Banners retrieved');
});

/** GET /api/v1/public/learn-more/:slug - Learn more content (on_grid, off_grid, hybrid) */
export const getLearnMore = asyncHandler(async (req, res) => {
  const data = await configService.getLearnMoreContent(req.params.slug);
  if (!data) {
    return fail(res, `Learn more content "${req.params.slug}" not found`, 404);
  }
  ok(res, data, 'Learn more retrieved');
});

/** GET /api/v1/public/pages/:slug - CMS pages (terms, privacy, etc.) */
export const getPage = asyncHandler(async (req, res) => {
  const data = await configService.getPage(req.params.slug);
  if (!data) {
    return fail(res, `Page "${req.params.slug}" not found`, 404);
  }
  ok(res, data, 'Page retrieved');
});

/** GET /api/v1/public/milestone-templates - Milestone templates */
export const getMilestoneTemplates = asyncHandler(async (req, res) => {
  const data = await configService.getMilestoneTemplates();
  ok(res, data, 'Milestone templates retrieved');
});

/** GET /api/v1/public/locations - States and cities */
export const getLocations = asyncHandler(async (req, res) => {
  const data = configService.getLocations();
  ok(res, data, 'Locations retrieved');
});

// ============ ADMIN ENDPOINTS (requires 'config.manage' permission) ============

/** GET /api/v1/admin/config/settings - All settings with descriptions */
export const getAdminSettings = asyncHandler(async (req, res) => {
  const filters = {
    group_name: req.query.group_name,
  };
  const data = await configService.getAllSettings(filters);
  ok(res, data, 'Settings retrieved');
});

/** PUT /api/v1/admin/config/settings/:setting_key - Update a setting */
export const updateSetting = asyncHandler(async (req, res) => {
  const { setting_key } = req.params;
  const { value } = req.body;

  const auditData = await configService.updateSettingByKey(setting_key, value, req.user.id);

  // Log to audit_logs
  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_value, new_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      req.user.role || req.decoded?.role || 'admin',
      'settings.update',
      'platform_settings',
      setting_key,
      JSON.stringify(auditData.old_value ?? null),
      JSON.stringify(auditData.new_value ?? null),
      req.ip,
    ]
  );

  configService.clearSettingsCache();
  clearRuntimeSettingsCache(setting_key);
  ok(res, { setting_key, setting_value: value }, 'Setting updated');
});

/** GET /api/v1/admin/config/categories - All categories */
export const getAdminCategories = asyncHandler(async (req, res) => {
  const filters = {
    category: req.query.category,
  };
  // Include inactive
  const data = await query(
    'SELECT * FROM master_categories WHERE 1=1' +
    (filters.category ? ' AND category = ?' : '') +
    ' ORDER BY category, sort_order',
    filters.category ? [filters.category] : []
  );
  ok(res, data, 'Categories retrieved');
});

/** POST /api/v1/admin/config/categories - Create category */
export const createCategory = asyncHandler(async (req, res) => {
  const id = await configService.createCategory(req.body);

  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, new_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, req.user.role, 'category.create', 'master_categories', id, JSON.stringify(req.body), req.ip]
  );

  created(res, { id }, 'Category created');
});

/** PUT /api/v1/admin/config/categories/:id - Update category */
export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await configService.getCategoryById(id);

  if (!existing) {
    return fail(res, 'Category not found', 404);
  }

  await configService.updateCategory(id, req.body);

  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_value, new_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      req.user.role,
      'category.update',
      'master_categories',
      id,
      JSON.stringify(existing),
      JSON.stringify(req.body),
      req.ip,
    ]
  );

  ok(res, null, 'Category updated');
});

/** DELETE /api/v1/admin/config/categories/:id - Delete category */
export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await configService.getCategoryById(id);

  if (!existing) {
    return fail(res, 'Category not found', 404);
  }

  await configService.updateCategory(id, { is_active: false });

  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, req.user.role, 'category.delete', 'master_categories', id, JSON.stringify(existing), req.ip]
  );

  ok(res, null, 'Category deleted');
});

/** GET /api/v1/admin/config/banners - All banners */
export const getAdminBanners = asyncHandler(async (req, res) => {
  const filters = {
    placement: req.query.placement,
  };
  const data = await configService.getBanners(filters);
  ok(res, data, 'Banners retrieved');
});

/** POST /api/v1/admin/config/banners - Create banner */
export const createBanner = asyncHandler(async (req, res) => {
  const id = await configService.createBanner(req.body, req.user.id);

  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, new_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, req.user.role, 'banner.create', 'banners', id, JSON.stringify(req.body), req.ip]
  );

  created(res, { id }, 'Banner created');
});

/** PUT /api/v1/admin/config/banners/:id - Update banner */
export const updateBanner = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await configService.getBannerById(id);

  if (!existing) {
    return fail(res, 'Banner not found', 404);
  }

  await configService.updateBanner(id, req.body, req.user.id);

  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_value, new_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      req.user.role,
      'banner.update',
      'banners',
      id,
      JSON.stringify(existing),
      JSON.stringify(req.body),
      req.ip,
    ]
  );

  ok(res, null, 'Banner updated');
});

/** DELETE /api/v1/admin/config/banners/:id - Delete banner */
export const deleteBanner = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await configService.getBannerById(id);

  if (!existing) {
    return fail(res, 'Banner not found', 404);
  }

  await configService.deleteBanner(id);

  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, req.user.role, 'banner.delete', 'banners', id, JSON.stringify(existing), req.ip]
  );

  ok(res, null, 'Banner deleted');
});

/** GET /api/v1/admin/config/learn-more - All learn-more content */
export const getAdminLearnMore = asyncHandler(async (req, res) => {
  const data = await configService.getAllLearnMore();
  ok(res, data, 'Learn more content retrieved');
});

/** PUT /api/v1/admin/config/learn-more/:slug - Update learn-more */
export const updateAdminLearnMore = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const existing = await configService.getLearnMoreContent(slug);

  if (!existing) {
    return fail(res, `Learn more content "${slug}" not found`, 404);
  }

  await configService.updateLearnMore(slug, req.body);

  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_value, new_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      req.user.role,
      'learn_more.update',
      'learn_more_content',
      slug,
      JSON.stringify(existing),
      JSON.stringify(req.body),
      req.ip,
    ]
  );

  ok(res, null, 'Learn more updated');
});

/** GET /api/v1/admin/config/pages - All CMS pages */
export const getAdminPages = asyncHandler(async (req, res) => {
  const data = await configService.getAllPages();
  ok(res, data, 'Pages retrieved');
});

/** PUT /api/v1/admin/config/pages/:slug - Update CMS page */
export const updateAdminPage = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const existing = await configService.getPage(slug);

  if (!existing) {
    return fail(res, `Page "${slug}" not found`, 404);
  }

  await configService.updatePage(slug, req.body);

  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_value, new_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      req.user.role,
      'cms_page.update',
      'cms_pages',
      slug,
      JSON.stringify(existing),
      JSON.stringify(req.body),
      req.ip,
    ]
  );

  ok(res, null, 'Page updated');
});

/** GET /api/v1/admin/config/notification-templates - All templates */
export const getAdminNotificationTemplates = asyncHandler(async (req, res) => {
  const data = await configService.getAllNotificationTemplates();
  ok(res, data, 'Notification templates retrieved');
});

/** PUT /api/v1/admin/config/notification-templates/:template_key - Update template */
export const updateAdminNotificationTemplate = asyncHandler(async (req, res) => {
  const { template_key } = req.params;
  const existing = await configService.getNotificationTemplate(template_key);

  if (!existing) {
    return fail(res, `Template "${template_key}" not found`, 404);
  }

  await configService.updateNotificationTemplate(template_key, req.body);

  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_value, new_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      req.user.role,
      'notification_template.update',
      'notification_templates',
      template_key,
      JSON.stringify(existing),
      JSON.stringify(req.body),
      req.ip,
    ]
  );

  ok(res, null, 'Notification template updated');
});

/** GET /api/v1/admin/config/milestone-templates - All milestone templates */
export const getAdminMilestoneTemplates = asyncHandler(async (req, res) => {
  const data = await configService.getMilestoneTemplates();
  ok(res, data, 'Milestone templates retrieved');
});

/** PUT /api/v1/admin/config/milestone-templates/:id - Update milestone template items */
export const updateAdminMilestoneTemplate = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await configService.getMilestoneTemplateById(id);

  if (!existing) {
    return fail(res, 'Milestone template not found', 404);
  }

  // Validate percentages sum to 100
  const totalPercent = req.body.items.reduce((sum, item) => sum + item.percent, 0);
  if (totalPercent !== 100) {
    return fail(res, `Milestone percentages must total 100 (got ${totalPercent})`, 400);
  }

  await configService.updateMilestoneTemplate(id, req.body);

  await auditLog(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_value, new_value, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      req.user.role,
      'milestone_template.update',
      'milestone_templates',
      id,
      JSON.stringify(existing),
      JSON.stringify(req.body),
      req.ip,
    ]
  );

  ok(res, null, 'Milestone template updated');
});

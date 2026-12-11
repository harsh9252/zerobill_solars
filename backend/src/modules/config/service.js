// Config service: settings, categories, banners, learn-more, pages, templates, notifications
import { query, queryOne, withTransaction } from '../../config/db.js';
import { INDIA_STATES, getCitiesForState } from '../../data/indiaLocations.js';
import { badRequest, notFound } from '../../utils/response.js';

// In-memory cache for settings (invalidate on update)
let settingsCache = null;
let cacheTimestamp = null;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export function clearSettingsCache() {
  settingsCache = null;
  cacheTimestamp = null;
}

// Get all public settings (is_public = 1)
export async function getPublicSettings() {
  try {
    const settings = await query('SELECT * FROM platform_settings WHERE is_public = 1');
    return settings.map((s) => ({
      setting_key: s.setting_key,
      setting_value: parseSettingValue(s.setting_value, s.value_type),
      value_type: s.value_type,
      group_name: s.group_name,
    }));
  } catch (err) {
    throw err;
  }
}

// Get all settings (admin only)
export async function getAllSettings(filters = {}) {
  try {
    let sql = 'SELECT * FROM platform_settings';
    const params = [];

    if (filters.group_name) {
      sql += ' WHERE group_name = ?';
      params.push(filters.group_name);
    }

    sql += ' ORDER BY group_name, setting_key';
    const settings = await query(sql, params);

    return settings.map((s) => ({
      setting_key: s.setting_key,
      setting_value: parseSettingValue(s.setting_value, s.value_type),
      value_type: s.value_type,
      group_name: s.group_name,
      description: s.description,
      is_public: s.is_public,
      is_placeholder: s.description && s.description.startsWith('PLACEHOLDER'),
      updated_by: s.updated_by,
      updated_at: s.updated_at,
    }));
  } catch (err) {
    throw err;
  }
}

// Parse setting value based on type
function parseSettingValue(value, type) {
  if (type === 'number') return Number(value);
  if (type === 'boolean') return value === 'true' || value === '1' || value === 1;
  if (type === 'json') return JSON.parse(value);
  return value;
}

// Update a single setting by key (simple version for API)
export async function updateSettingByKey(settingKey, newValue, updatedBy) {
  return withTransaction(async (conn) => {
    // Get old value for audit
    const old = await queryOne('SELECT * FROM platform_settings WHERE setting_key = ?', [settingKey]);

    if (!old) {
      throw notFound(`Setting ${settingKey} not found`);
    }

    // Convert value to string for storage
    let storageValue = String(newValue);
    if (old.value_type === 'json') {
      storageValue = JSON.stringify(newValue);
    }

    // Update
    const sql = 'UPDATE platform_settings SET setting_value = ?, updated_by = ? WHERE setting_key = ?';
    await query(sql, [storageValue, updatedBy, settingKey]);

    // Return audit data
    return {
      setting_key: settingKey,
      old_value: old.setting_value,
      new_value: storageValue,
    };
  });
}

// Update a single setting (with before/after audit)
export async function updateSetting(settingKey, newValue, valueType, updatedBy) {
  return withTransaction(async (conn) => {
    // Get old value for audit
    const old = await (conn.execute
      ? conn.query('SELECT * FROM platform_settings WHERE setting_key = ?', [settingKey])
      : Promise.resolve([await queryOne('SELECT * FROM platform_settings WHERE setting_key = ?', [settingKey])])
    ).then((result) => (Array.isArray(result) ? result[0]?.[0] : result));

    if (!old) {
      throw notFound(`Setting ${settingKey} not found`);
    }

    // Validate value_type matches
    if (valueType !== old.value_type) {
      throw badRequest(`Type mismatch: expected ${old.value_type}, got ${valueType}`);
    }

    // Convert value to string for storage
    let storageValue = String(newValue);
    if (valueType === 'json') {
      storageValue = JSON.stringify(newValue);
    }

    // Update
    const sql = 'UPDATE platform_settings SET setting_value = ?, updated_by = ? WHERE setting_key = ?';
    const params = [storageValue, updatedBy, settingKey];

    if (conn.execute) {
      await conn.execute(sql, params);
    } else {
      await query(sql, params);
    }

    // Audit log (emit as separate record outside transaction if needed)
    return {
      setting_key: settingKey,
      old_value: old.setting_value,
      new_value: storageValue,
    };
  });
}

// Categories
export async function getCategories(filters = {}) {
  try {
    let sql = 'SELECT * FROM master_categories WHERE is_active = 1';
    const params = [];

    if (filters.category) {
      sql += ' AND category = ?';
      params.push(filters.category);
    }

    sql += ' ORDER BY category, sort_order';
    return await query(sql, params);
  } catch (err) {
    throw err;
  }
}

export async function getCategoryById(id) {
  try {
    return await queryOne('SELECT * FROM master_categories WHERE id = ?', [id]);
  } catch (err) {
    throw err;
  }
}

export async function createCategory(data) {
  try {
    const sql = 'INSERT INTO master_categories (category, code, label, sort_order) VALUES (?, ?, ?, ?)';
    const result = await query(sql, [data.category, data.code, data.label, data.sort_order || 0]);
    return result.insertId;
  } catch (err) {
    throw err;
  }
}

export async function updateCategory(id, data) {
  try {
    const fields = [];
    const params = [];

    if (data.label !== undefined) {
      fields.push('label = ?');
      params.push(data.label);
    }
    if (data.sort_order !== undefined) {
      fields.push('sort_order = ?');
      params.push(data.sort_order);
    }
    if (data.is_active !== undefined) {
      fields.push('is_active = ?');
      params.push(data.is_active ? 1 : 0);
    }

    if (fields.length === 0) return;

    params.push(id);
    const sql = `UPDATE master_categories SET ${fields.join(', ')} WHERE id = ?`;
    await query(sql, params);
  } catch (err) {
    throw err;
  }
}

// Banners
export async function getBanners(filters = {}) {
  try {
    let sql = 'SELECT * FROM banners WHERE is_active = 1';
    const params = [];

    if (filters.placement) {
      sql += ' AND placement = ?';
      params.push(filters.placement);
    }
    if (filters.audience) {
      sql += ' AND (audience = ? OR audience = "all")';
      params.push(filters.audience);
    }

    sql += ' ORDER BY placement, id';
    return await query(sql, params);
  } catch (err) {
    throw err;
  }
}

export async function getBannerById(id) {
  try {
    return await queryOne('SELECT * FROM banners WHERE id = ?', [id]);
  } catch (err) {
    throw err;
  }
}

export async function createBanner(data, updatedBy) {
  try {
    const sql = `INSERT INTO banners (placement, title, body, audience, is_dismissible, is_active, starts_at, ends_at, updated_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const result = await query(sql, [
      data.placement,
      data.title || null,
      data.body || null,
      data.audience || 'all',
      data.is_dismissible ? 1 : 0,
      data.is_active ? 1 : 0,
      data.starts_at || null,
      data.ends_at || null,
      updatedBy,
    ]);
    return result.insertId;
  } catch (err) {
    throw err;
  }
}

export async function updateBanner(id, data, updatedBy) {
  try {
    const fields = [];
    const params = [];

    if (data.title !== undefined) {
      fields.push('title = ?');
      params.push(data.title);
    }
    if (data.body !== undefined) {
      fields.push('body = ?');
      params.push(data.body);
    }
    if (data.audience !== undefined) {
      fields.push('audience = ?');
      params.push(data.audience);
    }
    if (data.is_dismissible !== undefined) {
      fields.push('is_dismissible = ?');
      params.push(data.is_dismissible ? 1 : 0);
    }
    if (data.is_active !== undefined) {
      fields.push('is_active = ?');
      params.push(data.is_active ? 1 : 0);
    }
    if (data.starts_at !== undefined) {
      fields.push('starts_at = ?');
      params.push(data.starts_at);
    }
    if (data.ends_at !== undefined) {
      fields.push('ends_at = ?');
      params.push(data.ends_at);
    }

    if (fields.length === 0) return;

    fields.push('updated_by = ?');
    params.push(updatedBy);
    params.push(id);

    const sql = `UPDATE banners SET ${fields.join(', ')} WHERE id = ?`;
    await query(sql, params);
  } catch (err) {
    throw err;
  }
}

export async function deleteBanner(id) {
  try {
    await query('DELETE FROM banners WHERE id = ?', [id]);
  } catch (err) {
    throw err;
  }
}

// Learn More Content
export async function getLearnMoreContent(slug) {
  try {
    return await queryOne('SELECT * FROM learn_more_content WHERE system_type = ?', [slug]);
  } catch (err) {
    throw err;
  }
}

export async function getAllLearnMore() {
  try {
    return await query('SELECT * FROM learn_more_content ORDER BY system_type');
  } catch (err) {
    throw err;
  }
}

export async function updateLearnMore(slug, data) {
  try {
    const sql = 'UPDATE learn_more_content SET title = ?, body = ? WHERE system_type = ?';
    await query(sql, [data.title, data.body, slug]);
  } catch (err) {
    throw err;
  }
}

// CMS Pages
export async function getPage(slug) {
  try {
    return await queryOne('SELECT * FROM cms_pages WHERE slug = ?', [slug]);
  } catch (err) {
    throw err;
  }
}

export async function getAllPages() {
  try {
    return await query('SELECT * FROM cms_pages ORDER BY slug');
  } catch (err) {
    throw err;
  }
}

export async function updatePage(slug, data) {
  try {
    const existing = await getPage(slug);
    if (!existing) {
      throw notFound(`Page ${slug} not found`);
    }
    const sql = 'UPDATE cms_pages SET title = ?, body = ? WHERE slug = ?';
    await query(sql, [data.title, data.body, slug]);
  } catch (err) {
    throw err;
  }
}

// Notification templates
export async function getNotificationTemplate(templateKey) {
  try {
    return await queryOne('SELECT * FROM notification_templates WHERE template_key = ?', [templateKey]);
  } catch (err) {
    throw err;
  }
}

export async function getAllNotificationTemplates() {
  try {
    return await query('SELECT * FROM notification_templates ORDER BY template_key');
  } catch (err) {
    throw err;
  }
}

export async function updateNotificationTemplate(templateKey, data) {
  try {
    const existing = data.channel
      ? await queryOne(
          'SELECT * FROM notification_templates WHERE template_key = ? AND channel = ?',
          [templateKey, data.channel]
        )
      : await getNotificationTemplate(templateKey);
    if (!existing) {
      throw notFound(`Template ${templateKey} not found`);
    }

    const fields = [];
    const params = [];

    if (data.subject !== undefined) {
      fields.push('subject = ?');
      params.push(data.subject);
    }
    if (data.body !== undefined) {
      fields.push('body = ?');
      params.push(data.body);
    }
    if (data.is_active !== undefined) {
      fields.push('is_active = ?');
      params.push(data.is_active ? 1 : 0);
    }

    if (fields.length === 0) return;

    params.push(existing.id);
    const sql = `UPDATE notification_templates SET ${fields.join(', ')} WHERE id = ?`;
    await query(sql, params);
  } catch (err) {
    throw err;
  }
}

// Milestone templates
export async function getMilestoneTemplates() {
  try {
    const templates = await query(`
      SELECT * FROM milestone_templates ORDER BY property_type, min_kw
    `);

    // For each template, fetch its items
    const result = [];
    for (const template of templates) {
      const items = await query(`
        SELECT * FROM milestone_template_items WHERE template_id = ? ORDER BY seq
      `, [template.id]);
      result.push({ ...template, items });
    }

    return result;
  } catch (err) {
    throw err;
  }
}

export async function getMilestoneTemplateById(id) {
  try {
    const template = await queryOne(`
      SELECT mt.* FROM milestone_templates mt WHERE mt.id = ?
    `, [id]);

    if (!template) return null;

    const items = await query(`
      SELECT * FROM milestone_template_items WHERE template_id = ? ORDER BY seq
    `, [id]);

    return { ...template, items };
  } catch (err) {
    throw err;
  }
}

export async function updateMilestoneTemplate(id, data) {
  return withTransaction(async (conn) => {
    // Delete existing items
    const deleteSql = 'DELETE FROM milestone_template_items WHERE template_id = ?';
    if (conn.execute) {
      await conn.execute(deleteSql, [id]);
    } else {
      await query(deleteSql, [id]);
    }

    // Insert new items
    for (const item of data.items) {
      const insertSql = `
        INSERT INTO milestone_template_items (template_id, seq, title, description, percent, is_final)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      const params = [id, item.seq, item.title, item.description || null, item.percent, item.is_final ? 1 : 0];

      if (conn.execute) {
        await conn.execute(insertSql, params);
      } else {
        await query(insertSql, params);
      }
    }
  });
}

// Locations (from indiaLocations.js)
export function getLocations() {
  const result = {
    states: INDIA_STATES,
    cities_by_state: {},
  };

  for (const state of INDIA_STATES) {
    result.cities_by_state[state] = getCitiesForState(state);
  }

  return result;
}

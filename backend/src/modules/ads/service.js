import { query, queryOne } from '../../config/db.js';
import { badRequest, conflict, notFound } from '../../utils/response.js';
import { notify } from '../../services/notify.js';

function parseRules(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function formatSlot(row) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    placement: row.placement,
    pricePerDay: Number(row.price_per_day || 0),
    rules: parseRules(row.rules),
    isActive: Boolean(row.is_active),
  };
}

function formatCampaign(row) {
  return {
    id: row.id,
    slotId: row.slot_id,
    slotCode: row.slot_code || null,
    slotName: row.slot_name || null,
    placement: row.placement || null,
    buyerUserId: row.buyer_user_id,
    buyerName: row.buyer_name || null,
    title: row.title,
    imagePath: row.image_path,
    targetUrl: row.target_url,
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    amount: Number(row.amount || 0),
    paymentId: row.payment_id || null,
    status: row.status,
    impressions: Number(row.impressions || 0),
    clicks: Number(row.clicks || 0),
    createdAt: row.created_at,
  };
}

// ============ ACTIVE ADS (PUBLIC/APP DISPLAY) ============

export async function listActiveCampaigns({ placement } = {}) {
  let where = `c.status = 'active' AND s.is_active = 1 AND c.starts_on <= CURDATE() AND c.ends_on >= CURDATE()`;
  const params = [];
  if (placement) {
    where += ' AND s.placement = ?';
    params.push(placement);
  }

  const rows = await query(
    `SELECT c.*, s.code AS slot_code, s.name AS slot_name, s.placement
     FROM ad_campaigns c
     JOIN ad_slots s ON c.slot_id = s.id
     WHERE ${where}
     ORDER BY c.id DESC`,
    params
  );

  return rows.map(formatCampaign);
}

// ============ ADMIN AD SLOTS CRUD ============

export async function listSlots({ isActive, placement } = {}) {
  let where = '1=1';
  const params = [];
  if (isActive !== undefined) {
    where += ' AND is_active = ?';
    params.push(isActive === 'true' || isActive === '1' ? 1 : 0);
  }
  if (placement) {
    where += ' AND placement = ?';
    params.push(placement);
  }
  const rows = await query(`SELECT * FROM ad_slots WHERE ${where} ORDER BY id ASC`, params);
  return rows.map(formatSlot);
}

export async function createSlot(data) {
  const existing = await queryOne('SELECT id FROM ad_slots WHERE code = ?', [data.code]);
  if (existing) {
    throw conflict(`Ad slot code "${data.code}" already exists`);
  }

  const res = await query(
    `INSERT INTO ad_slots (code, name, placement, price_per_day, rules, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.code,
      data.name,
      data.placement,
      data.pricePerDay ?? 0,
      data.rules ? JSON.stringify(data.rules) : null,
      data.isActive !== false ? 1 : 0,
    ]
  );

  const created = await queryOne('SELECT * FROM ad_slots WHERE id = ?', [res.insertId]);
  return formatSlot(created);
}

export async function updateSlot(id, data) {
  const existing = await queryOne('SELECT * FROM ad_slots WHERE id = ?', [id]);
  if (!existing) throw notFound('Ad slot not found');

  const nextName = data.name ?? existing.name;
  const nextPlacement = data.placement ?? existing.placement;
  const nextPrice = data.pricePerDay !== undefined ? data.pricePerDay : existing.price_per_day;
  const nextRules = data.rules !== undefined ? (data.rules ? JSON.stringify(data.rules) : null) : existing.rules;
  const nextActive = data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.is_active;

  await query(
    `UPDATE ad_slots
     SET name = ?, placement = ?, price_per_day = ?, rules = ?, is_active = ?
     WHERE id = ?`,
    [nextName, nextPlacement, nextPrice, nextRules, nextActive, id]
  );

  const updated = await queryOne('SELECT * FROM ad_slots WHERE id = ?', [id]);
  return { before: formatSlot(existing), after: formatSlot(updated) };
}

export async function deleteSlot(id) {
  const existing = await queryOne('SELECT * FROM ad_slots WHERE id = ?', [id]);
  if (!existing) throw notFound('Ad slot not found');

  const inUse = await queryOne('SELECT id FROM ad_campaigns WHERE slot_id = ? LIMIT 1', [id]);
  if (inUse) {
    throw conflict('Cannot delete an ad slot that has existing campaigns; deactivate it instead');
  }

  await query('DELETE FROM ad_slots WHERE id = ?', [id]);
  return formatSlot(existing);
}

// ============ ADMIN AD CAMPAIGNS CRUD ============

export async function listCampaigns({ status, slotId, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (status) {
    where += ' AND c.status = ?';
    params.push(status);
  }
  if (slotId) {
    where += ' AND c.slot_id = ?';
    params.push(slotId);
  }

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM ad_campaigns c WHERE ${where}`, params);
  const rows = await query(
    `SELECT c.*, s.code AS slot_code, s.name AS slot_name, s.placement,
            COALESCE(u.full_name, u.email, CONCAT('User #', u.id)) AS buyer_name
     FROM ad_campaigns c
     JOIN ad_slots s ON c.slot_id = s.id
     JOIN users u ON c.buyer_user_id = u.id
     WHERE ${where}
     ORDER BY c.created_at DESC, c.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map(formatCampaign),
    total: Number(countRow?.total || 0),
  };
}

export async function createCampaign(adminUserId, data) {
  const slot = await queryOne('SELECT * FROM ad_slots WHERE id = ?', [data.slotId]);
  if (!slot) throw notFound('Ad slot not found');

  const buyerId = data.buyerUserId || adminUserId;
  const buyer = await queryOne('SELECT id FROM users WHERE id = ?', [buyerId]);
  if (!buyer) throw notFound('Buyer user not found');

  if (new Date(data.endsOn) < new Date(data.startsOn)) {
    throw badRequest('endsOn must be on or after startsOn');
  }

  const days = Math.max(
    1,
    Math.ceil((new Date(data.endsOn).getTime() - new Date(data.startsOn).getTime()) / (24 * 60 * 60 * 1000)) + 1
  );
  const computedAmount =
    data.amount !== undefined ? Number(data.amount) : Number((Number(slot.price_per_day || 0) * days).toFixed(2));

  const res = await query(
    `INSERT INTO ad_campaigns (slot_id, buyer_user_id, title, image_path, target_url, starts_on, ends_on, amount, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.slotId,
      buyerId,
      data.title,
      data.imagePath || null,
      data.targetUrl || null,
      data.startsOn,
      data.endsOn,
      computedAmount,
      data.status || 'pending',
    ]
  );

  const created = await queryOne(
    `SELECT c.*, s.code AS slot_code, s.name AS slot_name, s.placement,
            COALESCE(u.full_name, u.email, CONCAT('User #', u.id)) AS buyer_name
     FROM ad_campaigns c
     JOIN ad_slots s ON c.slot_id = s.id
     JOIN users u ON c.buyer_user_id = u.id
     WHERE c.id = ?`,
    [res.insertId]
  );

  return formatCampaign(created);
}

export async function updateCampaign(id, data) {
  const existing = await queryOne('SELECT * FROM ad_campaigns WHERE id = ?', [id]);
  if (!existing) throw notFound('Ad campaign not found');

  const nextSlotId = data.slotId ?? existing.slot_id;
  if (data.slotId) {
    const slot = await queryOne('SELECT id FROM ad_slots WHERE id = ?', [data.slotId]);
    if (!slot) throw notFound('Ad slot not found');
  }

  const nextStarts = data.startsOn ?? new Date(existing.starts_on).toISOString().slice(0, 10);
  const nextEnds = data.endsOn ?? new Date(existing.ends_on).toISOString().slice(0, 10);
  if (new Date(nextEnds) < new Date(nextStarts)) {
    throw badRequest('endsOn must be on or after startsOn');
  }

  await query(
    `UPDATE ad_campaigns
     SET slot_id = ?, title = ?, image_path = ?, target_url = ?, starts_on = ?, ends_on = ?, amount = ?, status = ?
     WHERE id = ?`,
    [
      nextSlotId,
      data.title ?? existing.title,
      data.imagePath !== undefined ? data.imagePath : existing.image_path,
      data.targetUrl !== undefined ? data.targetUrl : existing.target_url,
      nextStarts,
      nextEnds,
      data.amount !== undefined ? data.amount : existing.amount,
      data.status ?? existing.status,
      id,
    ]
  );

  const updated = await queryOne(
    `SELECT c.*, s.code AS slot_code, s.name AS slot_name, s.placement,
            COALESCE(u.full_name, u.email, CONCAT('User #', u.id)) AS buyer_name
     FROM ad_campaigns c
     JOIN ad_slots s ON c.slot_id = s.id
     JOIN users u ON c.buyer_user_id = u.id
     WHERE c.id = ?`,
    [id]
  );

  if (data.status && data.status !== existing.status) {
    try {
      await notify({
        userId: existing.buyer_user_id,
        templateKey: 'ad.campaign_status',
        substitutions: { title: updated.title, status: data.status },
        data: { campaignId: id, status: data.status },
      });
    } catch (err) {
      console.error('[ads.notify]', err.message);
    }
  }

  return { before: formatCampaign(existing), after: formatCampaign(updated) };
}

export async function updateCampaignStatus(id, status) {
  return updateCampaign(id, { status });
}

export async function deleteCampaign(id) {
  const existing = await queryOne('SELECT * FROM ad_campaigns WHERE id = ?', [id]);
  if (!existing) throw notFound('Ad campaign not found');

  await query('DELETE FROM ad_campaigns WHERE id = ?', [id]);
  return formatCampaign(existing);
}

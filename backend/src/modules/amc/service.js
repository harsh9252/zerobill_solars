import fs from 'node:fs';
import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, forbidden, conflict } from '../../utils/response.js';
import { relPath } from '../../middlewares/upload.js';
import { getSetting, getNumber } from '../../services/settings.js';
import { notify, notifyAdmins } from '../../services/notify.js';
import { createPayment, verifyPayment } from '../../adapters/paymentGateway.js';
import { nextAmcCode } from '../../utils/amcCode.js';
import { generateServiceReportPdf } from '../../utils/serviceReportPdf.js';
import { getFilePath, fileExists } from '../../services/files.js';
import { recordNonProjectFeeInConn } from '../payments/service.js';
import * as reqService from '../requirements/service.js';

function safeJsonParse(val, fallback = []) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function normalizeDateInput(val) {
  if (!val) return null;
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function formatDateLong(dt) {
  if (!dt) return '';
  return new Date(dt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error('[amc.notify]', err.message);
  }
}

async function userHasDlpManagePerm(userId) {
  const row = await queryOne(
    `SELECT 1 FROM user_roles ur
     JOIN roles r ON ur.role_id = r.id
     JOIN role_permissions rp ON r.id = rp.role_id
     JOIN permissions p ON rp.permission_id = p.id
     WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'dlp.manage'
     LIMIT 1`,
    [userId]
  );
  return Boolean(row);
}

// ============ CONFIG & FIXED PLANS ============

export async function getAmcConfig() {
  const rawMode = await getSetting('amc_mode', 'bidding');
  const mode = ['bidding', 'plans', 'both'].includes(String(rawMode)) ? String(rawMode) : 'bidding';
  return {
    amcMode: mode,
    biddingEnabled: mode === 'bidding' || mode === 'both',
    plansEnabled: mode === 'plans' || mode === 'both',
  };
}

export async function listPublicAmcPlans() {
  const cfg = await getAmcConfig();
  if (!cfg.plansEnabled) {
    return { ...cfg, items: [] };
  }
  const rows = await query(
    `SELECT * FROM amc_plans WHERE is_active = 1 ORDER BY visits_per_year ASC, id ASC`
  );
  return {
    ...cfg,
    items: rows.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      visitsPerYear: Number(p.visits_per_year),
      ratePerKwpYear: Number(p.rate_per_kwp_year || 0),
      coverage: safeJsonParse(p.coverage, []),
      isActive: Boolean(p.is_active),
    })),
  };
}

export async function subscribeToPlan(customerId, data) {
  const cfg = await getAmcConfig();
  if (!cfg.plansEnabled) {
    throw badRequest('Fixed AMC plans are currently disabled (amc_mode is bidding-only)');
  }

  const plan = await queryOne('SELECT * FROM amc_plans WHERE id = ? AND is_active = 1 LIMIT 1', [data.planId]);
  if (!plan) throw notFound('AMC plan not found or inactive');

  let project = null;
  if (data.projectId) {
    project = await queryOne(
      `SELECT p.*, r.city AS req_city, r.state AS req_state
       FROM projects p
       LEFT JOIN requirements r ON p.requirement_id = r.id
       WHERE p.id = ? LIMIT 1`,
      [data.projectId]
    );
    if (!project) throw notFound('Linked project not found');
    if (project.customer_id !== customerId) throw forbidden('You do not own this project');
  }

  const capacityKw = Number(data.capacityKw ?? project?.capacity_kw ?? 0);
  if (!capacityKw || capacityKw <= 0) {
    throw badRequest('capacityKw is required to calculate AMC plan cost');
  }

  const rate = Number(plan.rate_per_kwp_year || 0);
  const totalCost = Math.round(rate * capacityKw * 100) / 100;
  const monthlyPrice = Math.round((totalCost / 12) * 100) / 100;
  const paymentMethod = data.paymentMethod || 'online';
  const gstPercent = await getNumber('gst_percent', 18);

  let order = null;
  let verified = null;
  if (paymentMethod === 'online' && totalCost > 0) {
    order = await createPayment({
      amount: totalCost,
      currency: 'INR',
      reference: `amc_plan_${plan.id}_${customerId}_${Date.now()}`,
    });
    verified = await verifyPayment({ gatewayOrderId: order.gatewayOrderId });
    if (verified.status !== 'paid') {
      throw badRequest('AMC plan payment failed');
    }
  } else if (paymentMethod === 'offline' && !data.utrReference) {
    throw badRequest('UTR reference is required for offline AMC payment');
  }

  const out = await withTransaction(async (conn) => {
    const contractCode = await nextAmcCode(conn);
    const startsOn = new Date();
    const endsOn = new Date(startsOn);
    endsOn.setMonth(endsOn.getMonth() + 12);
    const startsStr = startsOn.toISOString().slice(0, 10);
    const endsStr = endsOn.toISOString().slice(0, 10);

    let payRes = null;
    if (totalCost > 0) {
      payRes = await recordNonProjectFeeInConn(conn, {
        payerId: customerId,
        feeType: 'amc',
        amount: totalCost,
        method: paymentMethod,
        utrReference: data.utrReference || null,
        idempotencyKey: `amc_plan_${contractCode}`,
        note: `AMC ${plan.name} (${contractCode})`,
        gatewayProvider: verified?.provider || order?.provider || 'dev',
        gatewayOrderId: order?.gatewayOrderId || null,
        gatewayPaymentId: verified?.gatewayPaymentId || null,
        gstPercent,
      });
    }

    const totalVisits = Number(plan.visits_per_year || 4);
    const vendorId = project?.vendor_id || null;
    const siteName = data.siteName || project?.title || `${plan.name} (${capacityKw} kW)`;

    const [ins] = await conn.query(
      `INSERT INTO amc_subscriptions (
        contract_code, project_id, requirement_id, bid_id, plan_id,
        customer_id, vendor_id, site_name, capacity_kw, property_type, city, state,
        total_visits, consumed_visits, coverage, total_cost, monthly_price,
        payment_id, payment_status, duration_months, starts_on, ends_on, status, notes
      ) VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, 12, ?, ?, ?, ?)`,
      [
        contractCode,
        project?.id || null,
        plan.id,
        customerId,
        vendorId,
        siteName,
        capacityKw,
        data.propertyType || project?.property_type || 'residential',
        data.city || project?.req_city || null,
        data.state || project?.req_state || null,
        totalVisits,
        typeof plan.coverage === 'string' ? plan.coverage : JSON.stringify(plan.coverage || []),
        totalCost,
        monthlyPrice,
        payRes?.paymentId || null,
        paymentMethod === 'online' || totalCost === 0 ? 'paid' : 'pending',
        startsStr,
        endsStr,
        paymentMethod === 'online' || totalCost === 0 ? 'active' : 'pending',
        data.notes || null,
      ]
    );
    const subscriptionId = ins.insertId;

    for (let i = 1; i <= totalVisits; i++) {
      await conn.query(
        `INSERT INTO amc_visits (subscription_id, visit_no, status, scheduled_by)
         VALUES (?, ?, 'pending', 'vendor')`,
        [subscriptionId, i]
      );
    }

    return { subscriptionId, contractCode, vendorId, siteName, totalVisits, totalCost };
  });

  await safeNotify(() =>
    notify({
      userId: customerId,
      templateKey: 'amc.created',
      channels: ['in_app'],
      substitutions: {
        contractCode: out.contractCode,
        vendorName: out.vendorId ? 'your project vendor' : 'ZBE Service Team (assignment pending)',
        visits: String(out.totalVisits),
        totalCost: String(out.totalCost),
      },
      data: { subscriptionId: out.subscriptionId, contractCode: out.contractCode },
    })
  );

  if (!out.vendorId) {
    await safeNotify(() =>
      notifyAdmins('dlp.manage', {
        templateKey: 'amc.assigned',
        substitutions: { contractCode: out.contractCode, siteName: `${out.siteName} (Needs Vendor Assignment)` },
        data: { subscriptionId: out.subscriptionId, contractCode: out.contractCode },
      })
    );
  }

  return getSubscriptionDetail({ id: customerId, activeRole: 'customer' }, out.subscriptionId);
}

// ============ CUSTOMER AMC REQUIREMENTS (REUSING REQUIREMENTS MODULE) ============

export async function listCustomerAmcRequirements(customerId, queryParams = {}) {
  const { items, total } = await reqService.listCustomerRequirements(customerId, {
    ...queryParams,
    type: 'om',
  });
  if (!items.length) return { items, total };

  const reqIds = items.map((r) => r.id);
  const ph = reqIds.map(() => '?').join(',');
  const bidRows = await query(
    `SELECT b.requirement_id, b.monthly_price, b.total_price, v.company_name
     FROM bids b
     JOIN vendors v ON b.vendor_id = v.id
     WHERE b.requirement_id IN (${ph}) AND b.status IN ('verified','shortlisted','won')
     ORDER BY COALESCE(b.monthly_price, b.total_price) ASC`,
    reqIds
  );

  const byReq = {};
  for (const b of bidRows) {
    if (!byReq[b.requirement_id]) byReq[b.requirement_id] = [];
    byReq[b.requirement_id].push(b);
  }

  const enriched = items.map((r) => {
    const bids = byReq[r.id] || [];
    const lowest = bids[0];
    return {
      ...r,
      bidsCount: bids.length,
      lowestMonthlyPrice: lowest?.monthly_price !== null && lowest?.monthly_price !== undefined ? Number(lowest.monthly_price) : null,
      bidders: bids.slice(0, 3).map((b) => ({ name: b.company_name || 'Vendor', avatar: '' })),
    };
  });

  return { items: enriched, total };
}

// ============ SUBSCRIPTIONS HYDRATION ============

const SUB_BASE_SELECT = `
  SELECT s.*,
         pl.code AS plan_code, pl.name AS plan_name,
         p.project_code, p.title AS project_title,
         rq.requirement_code, rq.location_text,
         v.user_id AS vendor_user_id, v.company_name AS vendor_name, v.initials AS vendor_initials,
         v.city AS vendor_city, v.state AS vendor_state,
         cu.full_name AS customer_name, cu.phone AS customer_phone, cu.created_at AS customer_since
  FROM amc_subscriptions s
  LEFT JOIN amc_plans pl ON s.plan_id = pl.id
  LEFT JOIN projects p ON s.project_id = p.id
  LEFT JOIN requirements rq ON s.requirement_id = rq.id
  LEFT JOIN vendors v ON s.vendor_id = v.id
  JOIN users cu ON s.customer_id = cu.id
`;

async function hydrateSubscriptions(rows) {
  if (!rows.length) return [];
  const subIds = rows.map((r) => r.id);
  const ph = subIds.map(() => '?').join(',');

  const [visits, attachments] = await Promise.all([
    query(`SELECT * FROM amc_visits WHERE subscription_id IN (${ph}) ORDER BY visit_no ASC`, subIds),
    query(`SELECT * FROM amc_attachments WHERE subscription_id IN (${ph}) ORDER BY id ASC`, subIds),
  ]);

  const visitIds = visits.map((v) => v.id);
  const reports = visitIds.length
    ? await query(
        `SELECT sr.*, v.company_name AS vendor_name
         FROM service_reports sr
         LEFT JOIN vendors v ON sr.vendor_id = v.id
         WHERE sr.visit_id IN (${visitIds.map(() => '?').join(',')})
         ORDER BY sr.id DESC`,
        visitIds
      )
    : [];

  const reportByVisit = {};
  for (const rep of reports) {
    if (!reportByVisit[rep.visit_id]) {
      reportByVisit[rep.visit_id] = {
        id: rep.id,
        visitId: rep.visit_id,
        vendorId: rep.vendor_id,
        vendorName: rep.vendor_name,
        summary: rep.summary,
        checklist: safeJsonParse(rep.checklist, []),
        filePath: rep.file_path,
        originalName: rep.original_name || `Service-Report-${rep.id}.pdf`,
        createdAt: rep.created_at,
      };
    }
  }

  const attBySub = {};
  const attByVisit = {};
  for (const a of attachments) {
    const item = {
      id: a.id,
      subscriptionId: a.subscription_id,
      visitId: a.visit_id,
      uploadedByRole: a.uploaded_by_role,
      filePath: a.file_path,
      originalName: a.original_name || a.file_path,
      mimeType: a.mime_type,
      sizeBytes: a.size_bytes !== null ? Number(a.size_bytes) : null,
      createdAt: a.created_at,
    };
    if (!attBySub[a.subscription_id]) attBySub[a.subscription_id] = [];
    attBySub[a.subscription_id].push(item);
    if (a.visit_id) {
      if (!attByVisit[a.visit_id]) attByVisit[a.visit_id] = [];
      attByVisit[a.visit_id].push(item);
    }
  }

  const visitsBySub = {};
  for (const v of visits) {
    if (!visitsBySub[v.subscription_id]) visitsBySub[v.subscription_id] = [];
    visitsBySub[v.subscription_id].push({
      id: v.id,
      subscriptionId: v.subscription_id,
      visitNo: Number(v.visit_no),
      reason: v.reason || null,
      description: v.description || null,
      notes: v.notes || null,
      scheduledOn: v.scheduled_on,
      completedOn: v.completed_on,
      nextVisitOn: v.next_visit_on,
      status: v.status,
      scheduledBy: v.scheduled_by || 'vendor',
      report: reportByVisit[v.id] || null,
      attachments: attByVisit[v.id] || [],
    });
  }

  const todayStr = new Date().toISOString().slice(0, 10);

  return rows.map((r) => {
    const subVisits = visitsBySub[r.id] || [];
    const completedVisitsCount = subVisits.filter((v) => v.status === 'completed').length;
    const consumedVisits = Math.max(Number(r.consumed_visits || 0), completedVisitsCount);
    const totalVisits = Number(r.total_visits || subVisits.length || 0);
    const nextScheduled = subVisits.find((v) => v.status === 'scheduled' && v.scheduledOn);
    const endsStr = r.ends_on ? new Date(r.ends_on).toISOString().slice(0, 10) : '';
    const effectiveStatus = r.status === 'active' && endsStr && endsStr < todayStr ? 'expired' : r.status;
    const coverage = safeJsonParse(r.coverage, []);

    return {
      id: r.id,
      contractCode: r.contract_code,
      projectId: r.project_id,
      projectCode: r.project_code || null,
      requirementId: r.requirement_id,
      requirementCode: r.requirement_code || null,
      bidId: r.bid_id,
      planId: r.plan_id,
      planName: r.plan_name || (r.bid_id ? 'Custom Bid Plan' : 'Annual Maintenance'),
      customerId: r.customer_id,
      customer: {
        id: r.customer_id,
        name: r.customer_name || 'Customer',
        phone: r.customer_phone || null,
        since: r.customer_since ? new Date(r.customer_since).getFullYear() : 2024,
      },
      vendorId: r.vendor_id,
      vendorUserId: r.vendor_user_id || null,
      vendorName: r.vendor_name || null,
      siteName: r.site_name || r.project_title || `Contract ${r.contract_code}`,
      capacityKw: r.capacity_kw !== null && r.capacity_kw !== undefined ? Number(r.capacity_kw) : null,
      propertyType: r.property_type || null,
      city: r.city || null,
      state: r.state || null,
      locationText: r.location_text || [r.city, r.state].filter(Boolean).join(', '),
      totalVisits,
      consumedVisits,
      coverage: Array.isArray(coverage) ? coverage : [],
      totalCost: Number(r.total_cost || 0),
      monthlyPrice: r.monthly_price !== null && r.monthly_price !== undefined ? Number(r.monthly_price) : null,
      durationMonths: Number(r.duration_months || 12),
      paymentId: r.payment_id || null,
      paymentStatus: r.payment_status || 'paid',
      startsOn: r.starts_on,
      endsOn: r.ends_on,
      validity: `${formatDateLong(r.starts_on)} - ${formatDateLong(r.ends_on)}`,
      nextVisit: nextScheduled ? formatDateLong(nextScheduled.scheduledOn) : null,
      status: effectiveStatus,
      renewedFromId: r.renewed_from_id || null,
      renewalReminderSentAt: r.renewal_reminder_sent_at || null,
      createdAt: r.created_at,
      visits: subVisits,
      attachments: attBySub[r.id] || [],
    };
  });
}

export async function listCustomerSubscriptions(customerId, { status, page = 1, limit = 50 } = {}) {
  const offset = (page - 1) * limit;
  let where = 's.customer_id = ?';
  const params = [customerId];
  if (status) {
    where += ' AND s.status = ?';
    params.push(status);
  }
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM amc_subscriptions s WHERE ${where}`, params);
  const rows = await query(
    `${SUB_BASE_SELECT} WHERE ${where} ORDER BY s.created_at DESC, s.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const items = await hydrateSubscriptions(rows);
  return { items, total: Number(countRow?.total || 0) };
}

export async function listVendorAssignedSubscriptions(vendorId, { status, page = 1, limit = 50 } = {}) {
  const offset = (page - 1) * limit;
  let where = 's.vendor_id = ?';
  const params = [vendorId];
  if (status) {
    where += ' AND s.status = ?';
    params.push(status);
  }
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM amc_subscriptions s WHERE ${where}`, params);
  const rows = await query(
    `${SUB_BASE_SELECT} WHERE ${where} ORDER BY s.created_at DESC, s.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const items = await hydrateSubscriptions(rows);
  return { items, total: Number(countRow?.total || 0) };
}

export async function getSubscriptionDetail(user, subscriptionId) {
  const row = await queryOne(`${SUB_BASE_SELECT} WHERE s.id = ? LIMIT 1`, [subscriptionId]);
  if (!row) throw notFound('AMC subscription not found');

  const isMember = row.customer_id === user.id || row.vendor_user_id === user.id;
  const isAdmin = isMember ? false : await userHasDlpManagePerm(user.id);
  if (!isMember && !isAdmin) throw forbidden('You do not have access to this AMC subscription');

  const [hydrated] = await hydrateSubscriptions([row]);
  return hydrated;
}

// ============ VISITS & SERVICE REPORTS ============

export async function customerScheduleVisit(customerId, subscriptionId, data, uploadedFiles = []) {
  const sub = await queryOne(
    `SELECT s.*, v.user_id AS vendor_user_id
     FROM amc_subscriptions s
     LEFT JOIN vendors v ON s.vendor_id = v.id
     WHERE s.id = ? LIMIT 1`,
    [subscriptionId]
  );
  if (!sub) throw notFound('AMC subscription not found');
  if (sub.customer_id !== customerId) throw forbidden('You do not own this AMC subscription');
  if (sub.status !== 'active') throw badRequest(`Cannot schedule visit while contract is "${sub.status}"`);

  const scheduledDate = normalizeDateInput(data.scheduledOn) || new Date().toISOString().slice(0, 10);

  const visitInfo = await withTransaction(async (conn) => {
    const [[pendingVisit]] = await conn.query(
      `SELECT * FROM amc_visits
       WHERE subscription_id = ? AND status = 'pending'
       ORDER BY visit_no ASC LIMIT 1 FOR UPDATE`,
      [subscriptionId]
    );

    let visitId;
    let visitNo;
    if (pendingVisit) {
      visitId = pendingVisit.id;
      visitNo = pendingVisit.visit_no;
      await conn.query(
        `UPDATE amc_visits
         SET reason = ?, description = ?, scheduled_on = ?, status = 'scheduled', scheduled_by = 'customer', updated_at = NOW()
         WHERE id = ?`,
        [data.reason, data.description || null, scheduledDate, visitId]
      );
    } else {
      const [[maxRow]] = await conn.query(
        'SELECT COALESCE(MAX(visit_no), 0) AS max_no, COUNT(*) AS cnt FROM amc_visits WHERE subscription_id = ?',
        [subscriptionId]
      );
      if (Number(maxRow?.cnt || 0) >= Number(sub.total_visits || 0)) {
        throw badRequest('All visits in this AMC contract are already scheduled or completed');
      }
      visitNo = Number(maxRow?.max_no || 0) + 1;
      const [ins] = await conn.query(
        `INSERT INTO amc_visits (subscription_id, visit_no, reason, description, scheduled_on, status, scheduled_by)
         VALUES (?, ?, ?, ?, ?, 'scheduled', 'customer')`,
        [subscriptionId, visitNo, data.reason, data.description || null, scheduledDate]
      );
      visitId = ins.insertId;
    }

    for (const file of uploadedFiles || []) {
      await conn.query(
        `INSERT INTO amc_attachments (subscription_id, visit_id, uploaded_by_role, file_path, original_name, mime_type, size_bytes)
         VALUES (?, ?, 'customer', ?, ?, ?, ?)`,
        [subscriptionId, visitId, relPath(file), file.originalname, file.mimetype, file.size ?? null]
      );
    }

    return { visitId, visitNo };
  });

  if (sub.vendor_user_id) {
    await safeNotify(() =>
      notify({
        userId: sub.vendor_user_id,
        templateKey: 'amc.visit_scheduled',
        channels: ['in_app'],
        substitutions: {
          contractCode: sub.contract_code,
          visitNo: String(visitInfo.visitNo),
          date: formatDateLong(scheduledDate),
          reason: data.reason,
        },
        data: { subscriptionId, visitId: visitInfo.visitId, contractCode: sub.contract_code },
      })
    );
  }

  return getSubscriptionDetail({ id: customerId }, subscriptionId);
}

export async function vendorScheduleVisit(vendorId, visitId, data = {}, uploadedFiles = []) {
  const visit = await queryOne(
    `SELECT av.*, s.vendor_id, s.customer_id, s.contract_code, s.status AS sub_status
     FROM amc_visits av
     JOIN amc_subscriptions s ON av.subscription_id = s.id
     WHERE av.id = ? LIMIT 1`,
    [visitId]
  );
  if (!visit) throw notFound('AMC visit not found');
  if (visit.vendor_id !== vendorId) throw forbidden('You are not assigned to this AMC contract');
  if (visit.status === 'completed') throw badRequest('Visit is already completed');

  const scheduledDate = normalizeDateInput(data.scheduledOn) || new Date().toISOString().slice(0, 10);

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE amc_visits
       SET status = 'scheduled',
           scheduled_by = 'vendor',
           scheduled_on = ?,
           reason = COALESCE(?, reason),
           description = COALESCE(?, description),
           notes = COALESCE(?, notes),
           updated_at = NOW()
       WHERE id = ?`,
      [scheduledDate, data.reason || null, data.description || null, data.notes || null, visitId]
    );
    for (const file of uploadedFiles || []) {
      await conn.query(
        `INSERT INTO amc_attachments (subscription_id, visit_id, uploaded_by_role, file_path, original_name, mime_type, size_bytes)
         VALUES (?, ?, 'vendor', ?, ?, ?, ?)`,
        [visit.subscription_id, visitId, relPath(file), file.originalname, file.mimetype, file.size ?? null]
      );
    }
  });

  await safeNotify(() =>
    notify({
      userId: visit.customer_id,
      templateKey: 'amc.visit_scheduled',
      channels: ['in_app'],
      substitutions: {
        contractCode: visit.contract_code,
        visitNo: String(visit.visit_no),
        date: formatDateLong(scheduledDate),
        reason: data.reason || visit.reason || 'Routine Maintenance',
      },
      data: { subscriptionId: visit.subscription_id, visitId, contractCode: visit.contract_code },
    })
  );

  return getSubscriptionDetail({ id: visit.customer_id }, visit.subscription_id);
}

export async function vendorCompleteVisit(vendorId, visitId, data = {}, uploadedFiles = []) {
  const visit = await queryOne(
    `SELECT av.*, s.vendor_id, s.customer_id, s.contract_code, s.site_name, s.capacity_kw,
            s.property_type, s.city, s.state, cu.full_name AS customer_name, v.company_name AS vendor_name
     FROM amc_visits av
     JOIN amc_subscriptions s ON av.subscription_id = s.id
     JOIN users cu ON s.customer_id = cu.id
     JOIN vendors v ON s.vendor_id = v.id
     WHERE av.id = ? LIMIT 1`,
    [visitId]
  );
  if (!visit) throw notFound('AMC visit not found');
  if (visit.vendor_id !== vendorId) throw forbidden('You are not assigned to this AMC contract');
  if (visit.status === 'completed') throw conflict('Visit is already completed');

  const summary = (data.report ?? data.summary ?? data.notes ?? '').trim() || 'Routine AMC service visit completed.';
  const nextVisitDate = normalizeDateInput(data.nextVisitDate);
  const checklist = Array.isArray(data.checklist)
    ? data.checklist
    : typeof data.checklist === 'string'
      ? safeJsonParse(data.checklist, [])
      : [];

  const pdfDoc = uploadedFiles.find((f) => /\.pdf$/i.test(f.originalname || f.filename || ''));
  let reportFilePath = pdfDoc ? relPath(pdfDoc) : null;
  let reportOrigName = pdfDoc ? pdfDoc.originalname : null;
  let generatedFullPath = null;

  if (!reportFilePath) {
    const generated = await generateServiceReportPdf({
      contractCode: visit.contract_code,
      visitNo: visit.visit_no,
      siteName: visit.site_name,
      capacityKw: visit.capacity_kw,
      propertyType: visit.property_type,
      city: visit.city,
      state: visit.state,
      customerName: visit.customer_name,
      vendorName: visit.vendor_name,
      reason: visit.reason || 'Routine Maintenance',
      scheduledOn: visit.scheduled_on,
      completedOn: new Date(),
      summary,
      checklist,
    });
    reportFilePath = generated.filePath;
    reportOrigName = generated.originalName;
    generatedFullPath = generated.fullPath;
  }

  try {
    const out = await withTransaction(async (conn) => {
      await conn.query(
        `UPDATE amc_visits
         SET status = 'completed',
             completed_on = CURDATE(),
             notes = ?,
             next_visit_on = ?,
             updated_at = NOW()
         WHERE id = ?`,
        [summary, nextVisitDate, visitId]
      );

      if (nextVisitDate) {
        const [[nextVisit]] = await conn.query(
          `SELECT id FROM amc_visits
           WHERE subscription_id = ? AND visit_no > ? AND status = 'pending'
           ORDER BY visit_no ASC LIMIT 1 FOR UPDATE`,
          [visit.subscription_id, visit.visit_no]
        );
        if (nextVisit) {
          await conn.query(
            `UPDATE amc_visits
             SET scheduled_on = ?, status = 'scheduled', scheduled_by = 'vendor', updated_at = NOW()
             WHERE id = ?`,
            [nextVisitDate, nextVisit.id]
          );
        }
      }

      const [repIns] = await conn.query(
        `INSERT INTO service_reports (visit_id, vendor_id, summary, checklist, file_path, original_name)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [visitId, vendorId, summary, JSON.stringify(checklist), reportFilePath, reportOrigName]
      );

      for (const file of uploadedFiles || []) {
        await conn.query(
          `INSERT INTO amc_attachments (subscription_id, visit_id, report_id, uploaded_by_role, file_path, original_name, mime_type, size_bytes)
           VALUES (?, ?, ?, 'vendor', ?, ?, ?, ?)`,
          [
            visit.subscription_id,
            visitId,
            repIns.insertId,
            relPath(file),
            file.originalname,
            file.mimetype,
            file.size ?? null,
          ]
        );
      }

      const [[cntRow]] = await conn.query(
        `SELECT COUNT(*) AS completed_cnt FROM amc_visits WHERE subscription_id = ? AND status = 'completed'`,
        [visit.subscription_id]
      );
      await conn.query(`UPDATE amc_subscriptions SET consumed_visits = ?, updated_at = NOW() WHERE id = ?`, [
        Number(cntRow?.completed_cnt || 0),
        visit.subscription_id,
      ]);

      return { reportId: repIns.insertId };
    });

    await safeNotify(() =>
      notify({
        userId: visit.customer_id,
        templateKey: 'amc.visit_completed',
        channels: ['in_app'],
        substitutions: { contractCode: visit.contract_code, visitNo: String(visit.visit_no) },
        data: {
          subscriptionId: visit.subscription_id,
          visitId,
          reportId: out.reportId,
          contractCode: visit.contract_code,
        },
      })
    );

    const detail = await getSubscriptionDetail({ id: visit.customer_id }, visit.subscription_id);
    return {
      ...detail,
      completedVisitId: Number(visitId),
      reportId: out.reportId,
    };
  } catch (err) {
    if (generatedFullPath && fs.existsSync(generatedFullPath)) {
      try {
        fs.unlinkSync(generatedFullPath);
      } catch {
        // ignore cleanup error
      }
    }
    throw err;
  }
}

export async function getVisitServiceReportFile(user, visitId) {
  const row = await queryOne(
    `SELECT sr.*, av.visit_no, av.reason, av.scheduled_on, av.completed_on, av.notes,
            s.id AS subscription_id, s.contract_code, s.customer_id, s.vendor_id,
            s.site_name, s.capacity_kw, s.property_type, s.city, s.state,
            v.user_id AS vendor_user_id, v.company_name AS vendor_name,
            cu.full_name AS customer_name
     FROM service_reports sr
     JOIN amc_visits av ON sr.visit_id = av.id
     JOIN amc_subscriptions s ON av.subscription_id = s.id
     JOIN users cu ON s.customer_id = cu.id
     LEFT JOIN vendors v ON s.vendor_id = v.id
     WHERE sr.visit_id = ?
     ORDER BY sr.id DESC
     LIMIT 1`,
    [visitId]
  );
  if (!row) throw notFound('Service report not found for this visit');

  const isMember = row.customer_id === user.id || row.vendor_user_id === user.id;
  const isAdmin = isMember ? false : await userHasDlpManagePerm(user.id);
  if (!isMember && !isAdmin) throw forbidden('You do not have access to this service report');

  let filePath = row.file_path;
  let fullPath = null;
  if (filePath) {
    const [folder, ...rest] = filePath.split('/');
    try {
      const candidate = getFilePath(folder, rest.join('/'));
      if (fileExists(candidate)) fullPath = candidate;
    } catch {
      fullPath = null;
    }
  }

  if (!fullPath) {
    const generated = await generateServiceReportPdf({
      contractCode: row.contract_code,
      visitNo: row.visit_no,
      siteName: row.site_name,
      capacityKw: row.capacity_kw,
      propertyType: row.property_type,
      city: row.city,
      state: row.state,
      customerName: row.customer_name,
      vendorName: row.vendor_name,
      reason: row.reason,
      scheduledOn: row.scheduled_on,
      completedOn: row.completed_on,
      summary: row.summary || row.notes,
      checklist: safeJsonParse(row.checklist, []),
    });
    fullPath = generated.fullPath;
    filePath = generated.filePath;
    await query('UPDATE service_reports SET file_path = ? WHERE id = ?', [filePath, row.id]);
  }

  return {
    fullPath,
    fileName: row.original_name || `${row.contract_code}-Visit-${row.visit_no}-Report.pdf`,
  };
}

// ============ RENEWAL ============

export async function renewSubscription(customerId, subscriptionId, data = {}) {
  const oldSub = await queryOne(
    `SELECT s.*, v.user_id AS vendor_user_id, v.company_name AS vendor_name
     FROM amc_subscriptions s
     LEFT JOIN vendors v ON s.vendor_id = v.id
     WHERE s.id = ? LIMIT 1`,
    [subscriptionId]
  );
  if (!oldSub) throw notFound('AMC subscription not found');
  if (oldSub.customer_id !== customerId) throw forbidden('You do not own this AMC subscription');

  if (data.mode === 'rebid') {
    const req = await reqService.createRequirement(
      customerId,
      {
        type: 'om',
        projectId: oldSub.project_id || undefined,
        title: `${oldSub.site_name || oldSub.contract_code} (Renewal)`,
        siteName: oldSub.site_name || oldSub.contract_code,
        propertyType: oldSub.property_type || 'residential',
        solutionTypes: ['rooftop-solar'],
        capacityKnown: true,
        capacityKw: oldSub.capacity_kw ? Number(oldSub.capacity_kw) : 5,
        city: oldSub.city || 'Pune',
        state: oldSub.state || 'Maharashtra',
        amcDurationMonths: data.durationMonths || oldSub.duration_months || 12,
        amcVisitsPerYear: oldSub.total_visits || 6,
        amcCoverage: safeJsonParse(oldSub.coverage, []),
        notes: data.notes || `Renewal request for ${oldSub.contract_code}`,
      },
      { photos: [], electricityBills: [] }
    );
    return { mode: 'rebid', requirement: req };
  }

  // Same vendor renewal
  const termMonths = Number(data.durationMonths || oldSub.duration_months || 12);
  const monthlyPrice =
    oldSub.monthly_price !== null && oldSub.monthly_price !== undefined
      ? Number(oldSub.monthly_price)
      : Math.round((Number(oldSub.total_cost) / termMonths) * 100) / 100;
  const totalCost = Math.round(monthlyPrice * termMonths * 100) / 100;
  const paymentMethod = data.paymentMethod || 'online';
  const gstPercent = await getNumber('gst_percent', 18);

  let order = null;
  let verified = null;
  if (paymentMethod === 'online' && totalCost > 0) {
    order = await createPayment({
      amount: totalCost,
      currency: 'INR',
      reference: `amc_renew_${subscriptionId}_${customerId}_${Date.now()}`,
    });
    verified = await verifyPayment({ gatewayOrderId: order.gatewayOrderId });
    if (verified.status !== 'paid') throw badRequest('AMC renewal payment failed');
  }

  const out = await withTransaction(async (conn) => {
    const contractCode = await nextAmcCode(conn);
    const baseStart =
      oldSub.ends_on && new Date(oldSub.ends_on).getTime() > Date.now() ? new Date(oldSub.ends_on) : new Date();
    const endsOn = new Date(baseStart);
    endsOn.setMonth(endsOn.getMonth() + termMonths);
    const startsStr = baseStart.toISOString().slice(0, 10);
    const endsStr = endsOn.toISOString().slice(0, 10);

    let payRes = null;
    if (totalCost > 0) {
      payRes = await recordNonProjectFeeInConn(conn, {
        payerId: customerId,
        feeType: 'amc',
        amount: totalCost,
        method: paymentMethod,
        utrReference: data.utrReference || null,
        idempotencyKey: `amc_renew_${contractCode}`,
        note: `AMC Renewal ${contractCode} (from ${oldSub.contract_code})`,
        gatewayProvider: verified?.provider || order?.provider || 'dev',
        gatewayOrderId: order?.gatewayOrderId || null,
        gatewayPaymentId: verified?.gatewayPaymentId || null,
        gstPercent,
      });
    }

    const totalVisits = Number(oldSub.total_visits || 6);
    const [ins] = await conn.query(
      `INSERT INTO amc_subscriptions (
        contract_code, project_id, requirement_id, bid_id, plan_id,
        customer_id, vendor_id, site_name, capacity_kw, property_type, city, state,
        total_visits, consumed_visits, coverage, total_cost, monthly_price,
        payment_id, payment_status, duration_months, starts_on, ends_on, status, renewed_from_id, notes
      ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        contractCode,
        oldSub.project_id || null,
        oldSub.bid_id || null,
        oldSub.plan_id || null,
        customerId,
        oldSub.vendor_id || null,
        oldSub.site_name,
        oldSub.capacity_kw,
        oldSub.property_type,
        oldSub.city,
        oldSub.state,
        totalVisits,
        typeof oldSub.coverage === 'string' ? oldSub.coverage : JSON.stringify(oldSub.coverage || []),
        totalCost,
        monthlyPrice,
        payRes?.paymentId || null,
        paymentMethod === 'online' || totalCost === 0 ? 'paid' : 'pending',
        termMonths,
        startsStr,
        endsStr,
        paymentMethod === 'online' || totalCost === 0 ? 'active' : 'pending',
        oldSub.id,
        data.notes || null,
      ]
    );

    const newSubId = ins.insertId;
    for (let i = 1; i <= totalVisits; i++) {
      await conn.query(
        `INSERT INTO amc_visits (subscription_id, visit_no, status, scheduled_by)
         VALUES (?, ?, 'pending', 'vendor')`,
        [newSubId, i]
      );
    }

    return { newSubId, contractCode, totalVisits, totalCost };
  });

  if (oldSub.vendor_user_id) {
    await safeNotify(() =>
      notify({
        userId: oldSub.vendor_user_id,
        templateKey: 'amc.assigned',
        channels: ['in_app'],
        substitutions: { contractCode: out.contractCode, siteName: oldSub.site_name || out.contractCode },
        data: { subscriptionId: out.newSubId, contractCode: out.contractCode },
      })
    );
  }

  const subscription = await getSubscriptionDetail({ id: customerId }, out.newSubId);
  return { mode: 'same_vendor', subscription };
}

// ============ ADMIN AMC MANAGEMENT ============

export async function adminListPlans() {
  const rows = await query('SELECT * FROM amc_plans ORDER BY visits_per_year ASC, id ASC');
  return rows.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    visitsPerYear: Number(p.visits_per_year),
    ratePerKwpYear: Number(p.rate_per_kwp_year || 0),
    coverage: safeJsonParse(p.coverage, []),
    isActive: Boolean(p.is_active),
    updatedAt: p.updated_at,
  }));
}

export async function adminCreatePlan(data) {
  const existing = await queryOne('SELECT id FROM amc_plans WHERE code = ?', [data.code]);
  if (existing) throw conflict(`AMC plan code "${data.code}" already exists`);

  const res = await query(
    `INSERT INTO amc_plans (code, name, visits_per_year, rate_per_kwp_year, coverage, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.code, data.name, data.visitsPerYear, data.ratePerKwpYear, JSON.stringify(data.coverage || []), data.isActive ? 1 : 0]
  );
  const created = await queryOne('SELECT * FROM amc_plans WHERE id = ?', [res.insertId]);
  return {
    id: created.id,
    code: created.code,
    name: created.name,
    visitsPerYear: Number(created.visits_per_year),
    ratePerKwpYear: Number(created.rate_per_kwp_year),
    coverage: safeJsonParse(created.coverage, []),
    isActive: Boolean(created.is_active),
  };
}

export async function adminUpdatePlan(planId, data) {
  const existing = await queryOne('SELECT * FROM amc_plans WHERE id = ?', [planId]);
  if (!existing) throw notFound('AMC plan not found');

  await query(
    `UPDATE amc_plans
     SET name = ?, visits_per_year = ?, rate_per_kwp_year = ?, coverage = ?, is_active = ?
     WHERE id = ?`,
    [
      data.name ?? existing.name,
      data.visitsPerYear ?? existing.visits_per_year,
      data.ratePerKwpYear ?? existing.rate_per_kwp_year,
      data.coverage !== undefined ? JSON.stringify(data.coverage) : existing.coverage,
      data.isActive !== undefined ? (data.isActive ? 1 : 0) : existing.is_active,
      planId,
    ]
  );

  const updated = await queryOne('SELECT * FROM amc_plans WHERE id = ?', [planId]);
  return {
    before: {
      name: existing.name,
      visitsPerYear: Number(existing.visits_per_year),
      ratePerKwpYear: Number(existing.rate_per_kwp_year),
      isActive: Boolean(existing.is_active),
    },
    after: {
      id: updated.id,
      code: updated.code,
      name: updated.name,
      visitsPerYear: Number(updated.visits_per_year),
      ratePerKwpYear: Number(updated.rate_per_kwp_year),
      coverage: safeJsonParse(updated.coverage, []),
      isActive: Boolean(updated.is_active),
    },
  };
}

export async function adminListSubscriptions({ status, unassigned, expiringSoon, search, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (status) {
    where += ' AND s.status = ?';
    params.push(status);
  }
  if (unassigned) {
    where += ' AND s.vendor_id IS NULL';
  }
  if (expiringSoon) {
    const daysBefore = await getNumber('amc_renewal_reminder_days_before', 30);
    where += ` AND s.status = 'active' AND s.ends_on >= CURDATE() AND s.ends_on <= DATE_ADD(CURDATE(), INTERVAL ? DAY)`;
    params.push(Math.max(1, daysBefore));
  }
  if (search) {
    const like = `%${search.trim()}%`;
    where += ' AND (s.contract_code LIKE ? OR s.site_name LIKE ? OR cu.full_name LIKE ? OR v.company_name LIKE ?)';
    params.push(like, like, like, like);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total
     FROM amc_subscriptions s
     JOIN users cu ON s.customer_id = cu.id
     LEFT JOIN vendors v ON s.vendor_id = v.id
     WHERE ${where}`,
    params
  );

  const rows = await query(
    `${SUB_BASE_SELECT}
     WHERE ${where}
     ORDER BY (s.vendor_id IS NULL) DESC, s.created_at DESC, s.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const items = await hydrateSubscriptions(rows);
  return { items, total: Number(countRow?.total || 0) };
}

export async function adminAssignVendor(subscriptionId, { vendorId, note }) {
  const existing = await queryOne(
    `SELECT s.*, v.user_id AS old_vendor_user_id, v.company_name AS old_vendor_name
     FROM amc_subscriptions s
     LEFT JOIN vendors v ON s.vendor_id = v.id
     WHERE s.id = ? LIMIT 1`,
    [subscriptionId]
  );
  if (!existing) throw notFound('AMC subscription not found');

  const vendor = await queryOne(
    `SELECT v.id, v.user_id, v.company_name, v.kyc_status, u.status AS user_status
     FROM vendors v JOIN users u ON v.user_id = u.id
     WHERE v.id = ? LIMIT 1`,
    [vendorId]
  );
  if (!vendor) throw notFound('Vendor not found');
  if (vendor.kyc_status !== 'approved' || vendor.user_status !== 'active') {
    throw badRequest('Vendor must be active and KYC approved');
  }

  await query('UPDATE amc_subscriptions SET vendor_id = ?, updated_at = NOW() WHERE id = ?', [
    vendorId,
    subscriptionId,
  ]);

  await safeNotify(() =>
    notify({
      userId: vendor.user_id,
      templateKey: 'amc.assigned',
      channels: ['in_app'],
      substitutions: { contractCode: existing.contract_code, siteName: existing.site_name || existing.contract_code },
      data: { subscriptionId, contractCode: existing.contract_code },
    })
  );

  await safeNotify(() =>
    notify({
      userId: existing.customer_id,
      templateKey: 'amc.created',
      channels: ['in_app'],
      substitutions: {
        contractCode: existing.contract_code,
        vendorName: vendor.company_name,
        visits: String(existing.total_visits),
        totalCost: String(existing.total_cost),
      },
      data: { subscriptionId, contractCode: existing.contract_code },
    })
  );

  const updated = await getSubscriptionDetail({ id: existing.customer_id }, subscriptionId);
  return {
    before: { vendorId: existing.vendor_id, vendorName: existing.old_vendor_name },
    after: { vendorId: vendor.id, vendorName: vendor.company_name, note: note || null },
    detail: updated,
  };
}

export async function adminListServiceReports({ page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const countRow = await queryOne('SELECT COUNT(*) AS total FROM service_reports');
  const rows = await query(
    `SELECT sr.*, av.visit_no, av.completed_on, av.subscription_id,
            s.contract_code, s.site_name,
            cu.full_name AS customer_name, v.company_name AS vendor_name
     FROM service_reports sr
     JOIN amc_visits av ON sr.visit_id = av.id
     JOIN amc_subscriptions s ON av.subscription_id = s.id
     JOIN users cu ON s.customer_id = cu.id
     LEFT JOIN vendors v ON sr.vendor_id = v.id
     ORDER BY sr.created_at DESC, sr.id DESC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );

  return {
    items: rows.map((r) => ({
      id: r.id,
      visitId: r.visit_id,
      visitNo: Number(r.visit_no),
      subscriptionId: r.subscription_id,
      contractCode: r.contract_code,
      siteName: r.site_name,
      customerName: r.customer_name,
      vendorName: r.vendor_name,
      summary: r.summary,
      checklist: safeJsonParse(r.checklist, []),
      filePath: r.file_path,
      originalName: r.original_name || `${r.contract_code}-Visit-${r.visit_no}-Report.pdf`,
      completedOn: r.completed_on,
      createdAt: r.created_at,
    })),
    total: Number(countRow?.total || 0),
  };
}

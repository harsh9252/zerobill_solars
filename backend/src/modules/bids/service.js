import fs from 'node:fs';
import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, forbidden, conflict } from '../../utils/response.js';
import { relPath } from '../../middlewares/upload.js';
import { getNumber } from '../../services/settings.js';
import { notify, notifyAdmins } from '../../services/notify.js';
import { createPayment, verifyPayment } from '../../adapters/paymentGateway.js';
import { nextProjectCode } from '../../utils/projectCode.js';
import { nextAmcCode } from '../../utils/amcCode.js';
import { getSettings as getFeeSettings, platformFee } from '../../utils/feeCalc.js';
import { generateAgreementPdf } from '../../utils/agreementPdf.js';
import { resolveMilestoneItems } from '../projects/milestones.js';
import { recordNonProjectFeeInConn } from '../payments/service.js';

const LIVE_BID_STATUSES = ['verified', 'shortlisted', 'won'];
const OPEN_REQ_STATUSES = ['open_for_bidding', 'bidding'];

function safeJsonParse(val, fallback = null) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function maskPersonName(name) {
  const s = String(name || '').trim();
  if (!s) return 'Customer';
  if (s.length <= 2) return `${s.charAt(0)}***`;
  return `${s.charAt(0)}${'*'.repeat(Math.min(5, s.length - 2))}${s.charAt(s.length - 1)}`;
}

function maskVendorName(name, rank) {
  const s = String(name || '').trim();
  if (!s) return `Vendor #${rank}`;
  if (s.length <= 2) return `Vendor #${rank}`;
  return `${s.charAt(0).toUpperCase()}${'*'.repeat(Math.min(7, Math.max(4, s.length - 1)))}`;
}

function formatRelativeTime(dt) {
  if (!dt) return '';
  const diffMs = Date.now() - new Date(dt).getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1 Day Ago';
  return `${diffDays} Days Ago`;
}

function isDeadlinePassed(deadline) {
  if (!deadline) return false;
  return new Date(deadline).getTime() <= Date.now();
}

async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error('[bids.notify]', err.message);
  }
}

async function addBidHistory(conn, { bidId, fromStatus = null, toStatus, remarks = null, actorId = null }) {
  await conn.query(
    `INSERT INTO bid_status_history (bid_id, from_status, to_status, remarks, actor_id)
     VALUES (?, ?, ?, ?, ?)`,
    [bidId, fromStatus, toStatus, remarks, actorId]
  );
}

function formatBidRow(row, extras = {}) {
  if (!row) return null;
  const warrantyDetails = safeJsonParse(row.warranty_details, null);
  const paymentTerms = safeJsonParse(row.payment_terms, null);
  const specs = safeJsonParse(row.specs, null);
  const amcCoverage = safeJsonParse(row.amc_coverage, []);

  return {
    id: row.id,
    requirementId: row.requirement_id,
    vendorId: row.vendor_id,
    status: row.status,
    totalPrice: Number(row.total_price),
    subsidyEstimate: row.subsidy_estimate !== null && row.subsidy_estimate !== undefined ? Number(row.subsidy_estimate) : null,
    panelBrand: row.panel_brand || null,
    inverterBrand: row.inverter_brand || null,
    cableBrand: row.cable_brand || null,
    batteryBrand: row.battery_oem || null,
    batteryOem: row.battery_oem || null,
    warrantyYears: row.warranty_years !== null && row.warranty_years !== undefined ? Number(row.warranty_years) : null,
    warranty: warrantyDetails || (row.warranty_years ? { panel: `${row.warranty_years} Years` } : null),
    warrantyDetails,
    installWeeks: row.install_weeks !== null && row.install_weeks !== undefined ? Number(row.install_weeks) : null,
    installTimelineDays:
      row.install_timeline_days !== null && row.install_timeline_days !== undefined
        ? Number(row.install_timeline_days)
        : row.install_weeks
          ? Number(row.install_weeks) * 7
          : null,
    emiAvailable: Boolean(row.emi_available),
    financingAssist: Boolean(row.financing_assist),
    paymentTerms,
    specs,
    notes: row.notes || null,
    monthlyPrice: row.monthly_price !== null && row.monthly_price !== undefined ? Number(row.monthly_price) : null,
    amcMonths: row.amc_months !== null && row.amc_months !== undefined ? Number(row.amc_months) : null,
    amcVisits: row.amc_visits !== null && row.amc_visits !== undefined ? Number(row.amc_visits) : null,
    amcCoverage: Array.isArray(amcCoverage) ? amcCoverage : [],
    amcResponseTime: row.amc_response_time || null,
    amcPartsIncluded: row.amc_parts_included !== null && row.amc_parts_included !== undefined ? Boolean(row.amc_parts_included) : null,
    amcTerms: row.amc_terms || null,
    submittedAt: row.submitted_at,
    verifiedBy: row.verified_by || null,
    verifiedAt: row.verified_at || null,
    rejectReason: row.reject_reason || null,
    customerRejected: Boolean(row.customer_rejected_at),
    customerRejectedAt: row.customer_rejected_at || null,
    customerRejectReason: row.customer_reject_reason || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...extras,
  };
}

async function loadBidRelations(bidIds = []) {
  if (!bidIds.length) {
    return { docsByBid: {}, itemsByBid: {}, infoByBid: {} };
  }
  const placeholders = bidIds.map(() => '?').join(',');
  const [docs, items, infoReqs] = await Promise.all([
    query(`SELECT * FROM bid_documents WHERE bid_id IN (${placeholders}) ORDER BY id ASC`, bidIds),
    query(`SELECT * FROM bid_items WHERE bid_id IN (${placeholders}) ORDER BY id ASC`, bidIds),
    query(`SELECT * FROM bid_info_requests WHERE bid_id IN (${placeholders}) ORDER BY created_at DESC, id DESC`, bidIds),
  ]);

  const docsByBid = {};
  for (const d of docs) {
    if (!docsByBid[d.bid_id]) docsByBid[d.bid_id] = [];
    docsByBid[d.bid_id].push({
      id: d.id,
      bidId: d.bid_id,
      filePath: d.file_path,
      originalName: d.original_name,
      mimeType: d.mime_type,
      sizeBytes: d.size_bytes ?? null,
      createdAt: d.created_at,
    });
  }

  const itemsByBid = {};
  for (const it of items) {
    if (!itemsByBid[it.bid_id]) itemsByBid[it.bid_id] = [];
    itemsByBid[it.bid_id].push({
      id: it.id,
      bidId: it.bid_id,
      itemType: it.item_type,
      brand: it.brand,
      model: it.model,
      quantity: it.quantity !== null ? Number(it.quantity) : null,
      unitPrice: it.unit_price !== null ? Number(it.unit_price) : null,
    });
  }

  const infoByBid = {};
  for (const ir of infoReqs) {
    if (!infoByBid[ir.bid_id]) infoByBid[ir.bid_id] = [];
    infoByBid[ir.bid_id].push({
      id: ir.id,
      bidId: ir.bid_id,
      customerId: ir.customer_id,
      question: ir.question,
      answer: ir.answer,
      answeredAt: ir.answered_at,
      createdAt: ir.created_at,
    });
  }

  return { docsByBid, itemsByBid, infoByBid };
}

function validateBidFields(reqRow, data) {
  const errors = [];
  const isAmc = reqRow.type === 'om';

  if (isAmc) {
    const monthly = data.monthlyPrice;
    const total = data.totalPrice;
    if ((!monthly || monthly <= 0) && (!total || total <= 0)) {
      errors.push({ field: 'monthlyPrice', message: 'Monthly price is required for AMC bids' });
    }
    if (!data.amcVisits || data.amcVisits <= 0) {
      errors.push({ field: 'amcVisits', message: 'Total visits per year is required for AMC bids' });
    }
  } else {
    if (!data.totalPrice || data.totalPrice <= 0) {
      errors.push({ field: 'totalPrice', message: 'Total project price must be greater than 0' });
    }
    if (!data.panelBrand || !data.panelBrand.trim()) {
      errors.push({ field: 'panelBrand', message: 'Panel brand is required' });
    }
    if (!data.inverterBrand || !data.inverterBrand.trim()) {
      errors.push({ field: 'inverterBrand', message: 'Inverter brand is required' });
    }
    if (!data.cableBrand || !data.cableBrand.trim()) {
      errors.push({ field: 'cableBrand', message: 'Cable brand is required' });
    }
    if (Boolean(reqRow.includes_battery) && (!data.batteryBrand || !data.batteryBrand.trim())) {
      errors.push({ field: 'batteryBrand', message: 'Battery brand/make is required for battery requirements' });
    }
  }

  if (errors.length > 0) {
    throw badRequest('Validation failed', errors);
  }
}

// ============ VENDOR OPPORTUNITIES & BIDDING ============

export async function listVendorOpportunities(
  vendorId,
  { type, city, state, propertyType, minKw, maxKw, search, savedOnly, page = 1, limit = 20 } = {}
) {
  const offset = (page - 1) * limit;
  let where = `rve.vendor_id = ? AND r.deleted_at IS NULL AND r.status IN ('open_for_bidding', 'bidding')`;
  const params = [vendorId];

  if (type) {
    where += ' AND r.type = ?';
    params.push(type);
  }
  if (city) {
    where += ' AND LOWER(r.city) LIKE LOWER(?)';
    params.push(`%${city.trim()}%`);
  }
  if (state) {
    where += ' AND LOWER(r.state) = LOWER(?)';
    params.push(state.trim());
  }
  if (propertyType) {
    where += ' AND r.property_type = ?';
    params.push(propertyType);
  }
  if (minKw !== undefined) {
    where += ' AND r.capacity_kw >= ?';
    params.push(minKw);
  }
  if (maxKw !== undefined) {
    where += ' AND r.capacity_kw <= ?';
    params.push(maxKw);
  }
  if (search) {
    const like = `%${search.trim()}%`;
    where += ' AND (r.title LIKE ? OR r.requirement_code LIKE ? OR r.city LIKE ? OR r.state LIKE ?)';
    params.push(like, like, like, like);
  }
  if (savedOnly) {
    where += ' AND so.requirement_id IS NOT NULL';
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total
     FROM requirement_vendor_eligibility rve
     JOIN requirements r ON rve.requirement_id = r.id
     LEFT JOIN saved_opportunities so ON so.requirement_id = r.id AND so.vendor_id = rve.vendor_id
     WHERE ${where}`,
    params
  );

  const rows = await query(
    `SELECT r.id, r.requirement_code, r.type, r.title, r.site_name, r.property_type, r.solution_types,
            r.includes_battery, r.capacity_kw, r.location_text, r.city, r.state, r.pincode,
            r.timeline, r.system_type, r.resco_ppa, r.wants_financing, r.status,
            r.bidding_deadline, r.amc_duration_months, r.amc_visits_per_year, r.amc_coverage, r.created_at,
            u.full_name AS customer_name, u.created_at AS customer_since,
            (so.requirement_id IS NOT NULL) AS is_saved,
            (SELECT COUNT(*) FROM bids b WHERE b.requirement_id = r.id AND b.status != 'withdrawn') AS bids_count,
            mb.id AS my_bid_id, mb.status AS my_bid_status, mb.total_price AS my_bid_total_price,
            mb.monthly_price AS my_bid_monthly_price, mb.reject_reason AS my_bid_reject_reason,
            mb.submitted_at AS my_bid_submitted_at
     FROM requirement_vendor_eligibility rve
     JOIN requirements r ON rve.requirement_id = r.id
     JOIN users u ON r.customer_id = u.id
     LEFT JOIN saved_opportunities so ON so.requirement_id = r.id AND so.vendor_id = rve.vendor_id
     LEFT JOIN bids mb ON mb.requirement_id = r.id AND mb.vendor_id = rve.vendor_id AND mb.status != 'withdrawn'
     WHERE ${where}
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const items = rows.map((r) => {
    const deadlinePassed = isDeadlinePassed(r.bidding_deadline);
    const solutionTypes = safeJsonParse(r.solution_types, []);
    return {
      id: r.id,
      requirementCode: r.requirement_code,
      type: r.type,
      kind: r.type === 'om' ? 'amc' : 'jobs',
      title: r.title,
      siteName: r.site_name || r.title,
      propertyType: r.property_type,
      solutionTypes,
      includesBattery: Boolean(r.includes_battery),
      capacityKw: r.capacity_kw !== null ? Number(r.capacity_kw) : null,
      locationText: r.location_text,
      city: r.city,
      state: r.state,
      pincode: r.pincode,
      timeline: r.timeline,
      systemType: r.system_type,
      wantsFinancing: Boolean(r.wants_financing),
      status: r.status,
      biddingDeadline: r.bidding_deadline,
      isDeadlinePassed: deadlinePassed,
      amcDurationMonths: r.amc_duration_months,
      amcVisitsPerYear: r.amc_visits_per_year ?? null,
      amcCoverage: safeJsonParse(r.amc_coverage, []),
      duration: r.amc_duration_months ? `${r.amc_duration_months} Months` : null,
      postedBy: {
        name: maskPersonName(r.customer_name),
        memberSince: r.customer_since ? new Date(r.customer_since).getFullYear() : null,
      },
      timeLabel: formatRelativeTime(r.created_at),
      createdAt: r.created_at,
      isSaved: Boolean(r.is_saved),
      bidsCount: Number(r.bids_count || 0),
      canBid: !deadlinePassed && !r.my_bid_id,
      myBid: r.my_bid_id
        ? {
            id: r.my_bid_id,
            status: r.my_bid_status,
            totalPrice: r.my_bid_total_price !== null ? Number(r.my_bid_total_price) : null,
            monthlyPrice: r.my_bid_monthly_price !== null ? Number(r.my_bid_monthly_price) : null,
            rejectReason: r.my_bid_reject_reason || null,
            submittedAt: r.my_bid_submitted_at,
          }
        : null,
    };
  });

  return { items, total: countRow?.total || 0 };
}

export async function getVendorOpportunityDetail(vendorId, requirementId) {
  const row = await queryOne(
    `SELECT r.id, r.requirement_code, r.type, r.title, r.site_name, r.property_type, r.solution_types,
            r.includes_battery, r.capacity_path, r.capacity_kw, r.location_text, r.city, r.state,
            r.pincode, r.notes, r.resco_ppa, r.wants_financing, r.search_radius_km, r.timeline,
            r.system_type, r.status, r.bidding_deadline, r.amc_duration_months, r.amc_visits_per_year,
            r.amc_coverage, r.created_at,
            u.full_name AS customer_name, u.created_at AS customer_since,
            (so.requirement_id IS NOT NULL) AS is_saved,
            (rve.requirement_id IS NOT NULL) AS is_eligible
     FROM requirements r
     JOIN users u ON r.customer_id = u.id
     LEFT JOIN requirement_vendor_eligibility rve ON rve.requirement_id = r.id AND rve.vendor_id = ?
     LEFT JOIN saved_opportunities so ON so.requirement_id = r.id AND so.vendor_id = ?
     WHERE r.id = ? AND r.deleted_at IS NULL`,
    [vendorId, vendorId, requirementId]
  );

  if (!row) throw notFound('Opportunity not found');

  const existingBid = await queryOne(
    `SELECT * FROM bids WHERE requirement_id = ? AND vendor_id = ? AND status != 'withdrawn' LIMIT 1`,
    [requirementId, vendorId]
  );

  if (!row.is_eligible && !existingBid) {
    throw forbidden('You are not eligible to view this opportunity');
  }

  if (row.is_eligible) {
    await query(
      `UPDATE requirement_vendor_eligibility SET viewed_at = COALESCE(viewed_at, NOW())
       WHERE requirement_id = ? AND vendor_id = ?`,
      [requirementId, vendorId]
    );
  }

  // Strictly exclude electricity_bill files! Vendors must NEVER see electricity bills.
  const [photos, bidCountRow, bidderRows] = await Promise.all([
    query(
      `SELECT id, file_kind, file_path, original_name, mime_type, size_bytes, created_at
       FROM requirement_files
       WHERE requirement_id = ? AND file_kind != 'electricity_bill'
       ORDER BY id ASC`,
      [requirementId]
    ),
    queryOne(
      `SELECT COUNT(*) AS cnt FROM bids WHERE requirement_id = ? AND status != 'withdrawn'`,
      [requirementId]
    ),
    query(
      `SELECT LEFT(v.company_name, 1) AS initial
       FROM bids b
       JOIN vendors v ON b.vendor_id = v.id
       WHERE b.requirement_id = ? AND b.status != 'withdrawn'
       ORDER BY b.submitted_at ASC
       LIMIT 3`,
      [requirementId]
    ),
  ]);

  let myBid = null;
  if (existingBid) {
    const { docsByBid, itemsByBid, infoByBid } = await loadBidRelations([existingBid.id]);
    myBid = formatBidRow(existingBid, {
      documents: docsByBid[existingBid.id] || [],
      items: itemsByBid[existingBid.id] || [],
      infoRequests: infoByBid[existingBid.id] || [],
    });
  }

  const deadlinePassed = isDeadlinePassed(row.bidding_deadline);
  const isOpen = OPEN_REQ_STATUSES.includes(row.status);

  return {
    id: row.id,
    requirementCode: row.requirement_code,
    type: row.type,
    kind: row.type === 'om' ? 'amc' : 'jobs',
    title: row.title,
    siteName: row.site_name || row.title,
    propertyType: row.property_type,
    solutionTypes: safeJsonParse(row.solution_types, []),
    includesBattery: Boolean(row.includes_battery),
    capacityKw: row.capacity_kw !== null ? Number(row.capacity_kw) : null,
    locationText: row.location_text,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    notes: row.notes,
    wantsFinancing: Boolean(row.wants_financing),
    timeline: row.timeline,
    systemType: row.system_type,
    status: row.status,
    biddingDeadline: row.bidding_deadline,
    isDeadlinePassed: deadlinePassed,
    amcDurationMonths: row.amc_duration_months,
    amcVisitsPerYear: row.amc_visits_per_year ?? null,
    amcCoverage: safeJsonParse(row.amc_coverage, []),
    duration: row.amc_duration_months ? `${row.amc_duration_months} Months` : null,
    createdAt: row.created_at,
    postedBy: {
      name: maskPersonName(row.customer_name),
      memberSince: row.customer_since ? new Date(row.customer_since).getFullYear() : null,
    },
    photos: photos.map((p) => ({
      id: p.id,
      fileKind: p.file_kind,
      filePath: p.file_path,
      originalName: p.original_name,
      mimeType: p.mime_type,
      sizeBytes: p.size_bytes,
    })),
    bidsCount: Number(bidCountRow?.cnt || 0),
    bidders: bidderRows.map((b, idx) => ({ name: b.initial || `V${idx + 1}`, avatar: '' })),
    isSaved: Boolean(row.is_saved),
    canBid: isOpen && !deadlinePassed && !myBid,
    canEditBid: Boolean(myBid && isOpen && !deadlinePassed && !['won', 'lost', 'withdrawn'].includes(myBid.status)),
    myBid,
  };
}

export async function saveVendorOpportunity(vendorId, requirementId, save = true) {
  const reqRow = await queryOne(
    `SELECT r.id, r.status, (rve.requirement_id IS NOT NULL) AS is_eligible
     FROM requirements r
     LEFT JOIN requirement_vendor_eligibility rve ON rve.requirement_id = r.id AND rve.vendor_id = ?
     WHERE r.id = ? AND r.deleted_at IS NULL`,
    [vendorId, requirementId]
  );
  if (!reqRow) throw notFound('Opportunity not found');
  if (save && !reqRow.is_eligible) {
    throw forbidden('You are not eligible to save this opportunity');
  }

  if (save) {
    await query('INSERT IGNORE INTO saved_opportunities (vendor_id, requirement_id) VALUES (?, ?)', [
      vendorId,
      requirementId,
    ]);
  } else {
    await query('DELETE FROM saved_opportunities WHERE vendor_id = ? AND requirement_id = ?', [
      vendorId,
      requirementId,
    ]);
  }

  return { requirementId: Number(requirementId), saved: save };
}

export async function reportOpportunity(vendorId, userId, requirementId, { reason, details, desc }) {
  const reqRow = await queryOne(
    `SELECT r.id, r.requirement_code, r.title, (rve.requirement_id IS NOT NULL) AS is_eligible
     FROM requirements r
     LEFT JOIN requirement_vendor_eligibility rve ON rve.requirement_id = r.id AND rve.vendor_id = ?
     WHERE r.id = ? AND r.deleted_at IS NULL`,
    [vendorId, requirementId]
  );
  if (!reqRow) throw notFound('Opportunity not found');
  if (!reqRow.is_eligible) throw forbidden('You are not eligible for this opportunity');

  const finalDetails = details ?? desc ?? null;
  const result = await query(
    `INSERT INTO requirement_reports (requirement_id, reporter_id, reason, details, status)
     VALUES (?, ?, ?, ?, 'open')`,
    [requirementId, userId, reason, finalDetails]
  );

  return {
    id: result.insertId,
    requirementId: Number(requirementId),
    reason,
    details: finalDetails,
    status: 'open',
  };
}

export async function createBid(vendorId, data, uploadedFiles = []) {
  const reqRow = await queryOne(
    'SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL',
    [data.requirementId]
  );
  if (!reqRow) throw notFound('Requirement not found');
  if (!OPEN_REQ_STATUSES.includes(reqRow.status)) {
    throw badRequest(`Requirement is not open for bidding (status: "${reqRow.status}")`);
  }
  if (isDeadlinePassed(reqRow.bidding_deadline)) {
    throw badRequest('Bidding deadline has passed for this requirement');
  }

  const eligible = await queryOne(
    'SELECT 1 FROM requirement_vendor_eligibility WHERE requirement_id = ? AND vendor_id = ? LIMIT 1',
    [data.requirementId, vendorId]
  );
  if (!eligible) {
    throw forbidden('You are not eligible to bid on this requirement');
  }

  validateBidFields(reqRow, data);

  const isAmc = reqRow.type === 'om';
  const amcMonths = isAmc ? (data.amcMonths ?? reqRow.amc_duration_months ?? 12) : null;
  const monthlyPrice = isAmc ? (data.monthlyPrice ?? (data.totalPrice ? Number(data.totalPrice) / amcMonths : null)) : null;
  const totalPrice = isAmc
    ? (data.totalPrice ?? Math.round(Number(monthlyPrice) * Number(amcMonths) * 100) / 100)
    : Number(data.totalPrice);

  const installTimelineDays = data.installTimelineDays ?? (data.installWeeks ? data.installWeeks * 7 : null);
  const installWeeks = data.installWeeks ?? (data.installTimelineDays ? Math.max(1, Math.ceil(data.installTimelineDays / 7)) : null);

  const vendor = await queryOne('SELECT id, company_name FROM vendors WHERE id = ?', [vendorId]);

  const bidId = await withTransaction(async (conn) => {
    const [[existing]] = await conn.query(
      'SELECT * FROM bids WHERE requirement_id = ? AND vendor_id = ? FOR UPDATE',
      [data.requirementId, vendorId]
    );

    if (existing && existing.status !== 'withdrawn') {
      throw conflict('You have already submitted a bid for this requirement');
    }

    let targetBidId;
    if (existing && existing.status === 'withdrawn') {
      targetBidId = existing.id;
      await conn.query(
        `UPDATE bids
         SET status = 'pending_verification', total_price = ?, subsidy_estimate = ?,
             panel_brand = ?, inverter_brand = ?, cable_brand = ?, battery_oem = ?,
             warranty_years = ?, warranty_details = ?, install_weeks = ?, install_timeline_days = ?,
             emi_available = ?, financing_assist = ?, payment_terms = ?, specs = ?, notes = ?,
             monthly_price = ?, amc_months = ?, amc_visits = ?, amc_coverage = ?,
             amc_response_time = ?, amc_parts_included = ?, amc_terms = ?,
             submitted_at = NOW(), verified_by = NULL, verified_at = NULL, reject_reason = NULL,
             customer_rejected_at = NULL, customer_reject_reason = NULL, updated_at = NOW()
         WHERE id = ?`,
        [
          totalPrice,
          data.subsidyEstimate ?? null,
          data.panelBrand || null,
          data.inverterBrand || null,
          data.cableBrand || null,
          data.batteryBrand || null,
          data.warrantyYears ?? null,
          data.warrantyDetails ? JSON.stringify(data.warrantyDetails) : null,
          installWeeks,
          installTimelineDays,
          data.emiAvailable ? 1 : 0,
          data.financingAssist ? 1 : 0,
          data.paymentTerms ? JSON.stringify(data.paymentTerms) : null,
          data.specs ? JSON.stringify(data.specs) : null,
          data.notes || null,
          monthlyPrice,
          amcMonths,
          data.amcVisits ?? null,
          data.amcCoverage ? JSON.stringify(data.amcCoverage) : null,
          data.amcResponseTime || null,
          data.amcPartsIncluded !== undefined ? (data.amcPartsIncluded ? 1 : 0) : null,
          data.amcTerms || null,
          targetBidId,
        ]
      );
      await conn.query('DELETE FROM bid_items WHERE bid_id = ?', [targetBidId]);
      await conn.query('DELETE FROM bid_documents WHERE bid_id = ?', [targetBidId]);
    } else {
      const [res] = await conn.query(
        `INSERT INTO bids (
          requirement_id, vendor_id, status, total_price, subsidy_estimate,
          panel_brand, inverter_brand, cable_brand, battery_oem,
          warranty_years, warranty_details, install_weeks, install_timeline_days,
          emi_available, financing_assist, payment_terms, specs, notes,
          monthly_price, amc_months, amc_visits, amc_coverage,
          amc_response_time, amc_parts_included, amc_terms, submitted_at
        ) VALUES (?, ?, 'pending_verification', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          data.requirementId,
          vendorId,
          totalPrice,
          data.subsidyEstimate ?? null,
          data.panelBrand || null,
          data.inverterBrand || null,
          data.cableBrand || null,
          data.batteryBrand || null,
          data.warrantyYears ?? null,
          data.warrantyDetails ? JSON.stringify(data.warrantyDetails) : null,
          installWeeks,
          installTimelineDays,
          data.emiAvailable ? 1 : 0,
          data.financingAssist ? 1 : 0,
          data.paymentTerms ? JSON.stringify(data.paymentTerms) : null,
          data.specs ? JSON.stringify(data.specs) : null,
          data.notes || null,
          monthlyPrice,
          amcMonths,
          data.amcVisits ?? null,
          data.amcCoverage ? JSON.stringify(data.amcCoverage) : null,
          data.amcResponseTime || null,
          data.amcPartsIncluded !== undefined ? (data.amcPartsIncluded ? 1 : 0) : null,
          data.amcTerms || null,
        ]
      );
      targetBidId = res.insertId;
    }

    if (Array.isArray(data.items) && data.items.length > 0) {
      for (const item of data.items) {
        await conn.query(
          `INSERT INTO bid_items (bid_id, item_type, brand, model, quantity, unit_price)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            targetBidId,
            item.itemType,
            item.brand || null,
            item.model || null,
            item.quantity ?? null,
            item.unitPrice ?? null,
          ]
        );
      }
    }

    for (const file of uploadedFiles) {
      await conn.query(
        `INSERT INTO bid_documents (bid_id, file_path, original_name, mime_type, size_bytes)
         VALUES (?, ?, ?, ?, ?)`,
        [targetBidId, relPath(file), file.originalname, file.mimetype, file.size ?? null]
      );
    }

    await addBidHistory(conn, {
      bidId: targetBidId,
      fromStatus: existing?.status || null,
      toStatus: 'pending_verification',
      remarks: 'Bid submitted by vendor',
      actorId: vendorId,
    });

    return targetBidId;
  });

  await safeNotify(() =>
    notifyAdmins('bids.verify', {
      templateKey: 'bid.submitted',
      substitutions: {
        vendorName: vendor?.company_name || `Vendor #${vendorId}`,
        title: reqRow.title,
        requirementCode: reqRow.requirement_code || `#${reqRow.id}`,
      },
      data: { bidId, requirementId: reqRow.id, requirementCode: reqRow.requirement_code },
    })
  );

  return getVendorBidById(vendorId, bidId);
}

export async function updateBid(vendorId, bidId, data, uploadedFiles = []) {
  const existing = await queryOne('SELECT * FROM bids WHERE id = ?', [bidId]);
  if (!existing) throw notFound('Bid not found');
  if (existing.vendor_id !== vendorId) throw forbidden('You do not own this bid');

  if (['won', 'lost', 'withdrawn'].includes(existing.status)) {
    throw badRequest(`Cannot update bid while status is "${existing.status}"`);
  }

  const reqRow = await queryOne(
    'SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL',
    [existing.requirement_id]
  );
  if (!reqRow) throw notFound('Requirement not found');
  if (!OPEN_REQ_STATUSES.includes(reqRow.status)) {
    throw badRequest(`Requirement is no longer open for bidding (status: "${reqRow.status}")`);
  }
  if (isDeadlinePassed(reqRow.bidding_deadline)) {
    throw badRequest('Bidding deadline has passed; bid can no longer be modified');
  }

  const merged = {
    totalPrice: data.totalPrice ?? Number(existing.total_price),
    subsidyEstimate:
      data.subsidyEstimate !== undefined
        ? data.subsidyEstimate
        : existing.subsidy_estimate !== null
          ? Number(existing.subsidy_estimate)
          : undefined,
    panelBrand: data.panelBrand !== undefined ? data.panelBrand : existing.panel_brand,
    inverterBrand: data.inverterBrand !== undefined ? data.inverterBrand : existing.inverter_brand,
    cableBrand: data.cableBrand !== undefined ? data.cableBrand : existing.cable_brand,
    batteryBrand: data.batteryBrand !== undefined ? data.batteryBrand : existing.battery_oem,
    warrantyYears: data.warrantyYears !== undefined ? data.warrantyYears : existing.warranty_years,
    warrantyDetails:
      data.warrantyDetails !== undefined ? data.warrantyDetails : safeJsonParse(existing.warranty_details, null),
    installWeeks: data.installWeeks !== undefined ? data.installWeeks : existing.install_weeks,
    installTimelineDays:
      data.installTimelineDays !== undefined ? data.installTimelineDays : existing.install_timeline_days,
    emiAvailable: data.emiAvailable !== undefined ? data.emiAvailable : Boolean(existing.emi_available),
    financingAssist: data.financingAssist !== undefined ? data.financingAssist : Boolean(existing.financing_assist),
    paymentTerms: data.paymentTerms !== undefined ? data.paymentTerms : safeJsonParse(existing.payment_terms, null),
    specs: data.specs !== undefined ? data.specs : safeJsonParse(existing.specs, null),
    notes: data.notes !== undefined ? data.notes : existing.notes,
    monthlyPrice:
      data.monthlyPrice !== undefined
        ? data.monthlyPrice
        : existing.monthly_price !== null
          ? Number(existing.monthly_price)
          : undefined,
    amcMonths: data.amcMonths !== undefined ? data.amcMonths : existing.amc_months,
    amcVisits: data.amcVisits !== undefined ? data.amcVisits : existing.amc_visits,
    amcCoverage: data.amcCoverage !== undefined ? data.amcCoverage : safeJsonParse(existing.amc_coverage, []),
    amcResponseTime: data.amcResponseTime !== undefined ? data.amcResponseTime : existing.amc_response_time,
    amcPartsIncluded:
      data.amcPartsIncluded !== undefined
        ? data.amcPartsIncluded
        : existing.amc_parts_included !== null
          ? Boolean(existing.amc_parts_included)
          : undefined,
    amcTerms: data.amcTerms !== undefined ? data.amcTerms : existing.amc_terms,
  };

  validateBidFields(reqRow, merged);

  const isAmc = reqRow.type === 'om';
  const amcMonths = isAmc ? (merged.amcMonths ?? reqRow.amc_duration_months ?? 12) : null;
  const finalTotalPrice =
    isAmc && data.monthlyPrice !== undefined && data.totalPrice === undefined
      ? Math.round(Number(merged.monthlyPrice) * Number(amcMonths) * 100) / 100
      : Number(merged.totalPrice);

  const installTimelineDays =
    merged.installTimelineDays ?? (merged.installWeeks ? merged.installWeeks * 7 : null);
  const installWeeks =
    merged.installWeeks ?? (merged.installTimelineDays ? Math.max(1, Math.ceil(merged.installTimelineDays / 7)) : null);

  const vendor = await queryOne('SELECT id, company_name FROM vendors WHERE id = ?', [vendorId]);

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE bids
       SET status = 'pending_verification', total_price = ?, subsidy_estimate = ?,
           panel_brand = ?, inverter_brand = ?, cable_brand = ?, battery_oem = ?,
           warranty_years = ?, warranty_details = ?, install_weeks = ?, install_timeline_days = ?,
           emi_available = ?, financing_assist = ?, payment_terms = ?, specs = ?, notes = ?,
           monthly_price = ?, amc_months = ?, amc_visits = ?, amc_coverage = ?,
           amc_response_time = ?, amc_parts_included = ?, amc_terms = ?,
           submitted_at = NOW(), verified_by = NULL, verified_at = NULL, reject_reason = NULL,
           updated_at = NOW()
       WHERE id = ?`,
      [
        finalTotalPrice,
        merged.subsidyEstimate ?? null,
        merged.panelBrand || null,
        merged.inverterBrand || null,
        merged.cableBrand || null,
        merged.batteryBrand || null,
        merged.warrantyYears ?? null,
        merged.warrantyDetails ? JSON.stringify(merged.warrantyDetails) : null,
        installWeeks,
        installTimelineDays,
        merged.emiAvailable ? 1 : 0,
        merged.financingAssist ? 1 : 0,
        merged.paymentTerms ? JSON.stringify(merged.paymentTerms) : null,
        merged.specs ? JSON.stringify(merged.specs) : null,
        merged.notes || null,
        merged.monthlyPrice ?? null,
        amcMonths,
        merged.amcVisits ?? null,
        merged.amcCoverage ? JSON.stringify(merged.amcCoverage) : null,
        merged.amcResponseTime || null,
        merged.amcPartsIncluded !== undefined ? (merged.amcPartsIncluded ? 1 : 0) : null,
        merged.amcTerms || null,
        bidId,
      ]
    );

    await conn.query('DELETE FROM shortlists WHERE bid_id = ?', [bidId]);

    if (Array.isArray(data.items)) {
      await conn.query('DELETE FROM bid_items WHERE bid_id = ?', [bidId]);
      for (const item of data.items) {
        await conn.query(
          `INSERT INTO bid_items (bid_id, item_type, brand, model, quantity, unit_price)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [bidId, item.itemType, item.brand || null, item.model || null, item.quantity ?? null, item.unitPrice ?? null]
        );
      }
    }

    if (Array.isArray(data.removeDocumentIds) && data.removeDocumentIds.length > 0) {
      await conn.query(
        `DELETE FROM bid_documents WHERE bid_id = ? AND id IN (${data.removeDocumentIds.map(() => '?').join(',')})`,
        [bidId, ...data.removeDocumentIds]
      );
    }

    for (const file of uploadedFiles) {
      await conn.query(
        `INSERT INTO bid_documents (bid_id, file_path, original_name, mime_type, size_bytes)
         VALUES (?, ?, ?, ?, ?)`,
        [bidId, relPath(file), file.originalname, file.mimetype, file.size ?? null]
      );
    }

    await addBidHistory(conn, {
      bidId,
      fromStatus: existing.status,
      toStatus: 'pending_verification',
      remarks: 'Bid updated by vendor; reset to pending verification',
      actorId: vendorId,
    });
  });

  await safeNotify(() =>
    notifyAdmins('bids.verify', {
      templateKey: 'bid.submitted',
      substitutions: {
        vendorName: vendor?.company_name || `Vendor #${vendorId}`,
        title: reqRow.title,
        requirementCode: reqRow.requirement_code || `#${reqRow.id}`,
      },
      data: { bidId, requirementId: reqRow.id, requirementCode: reqRow.requirement_code },
    })
  );

  return getVendorBidById(vendorId, bidId);
}

export async function withdrawBid(vendorId, bidId) {
  const existing = await queryOne('SELECT * FROM bids WHERE id = ?', [bidId]);
  if (!existing) throw notFound('Bid not found');
  if (existing.vendor_id !== vendorId) throw forbidden('You do not own this bid');

  if (['won', 'lost', 'withdrawn'].includes(existing.status)) {
    throw badRequest(`Cannot withdraw bid while status is "${existing.status}"`);
  }

  const reqRow = await queryOne('SELECT status FROM requirements WHERE id = ?', [existing.requirement_id]);
  if (reqRow && reqRow.status === 'finalized') {
    throw badRequest('Cannot withdraw bid after project has been finalized');
  }

  await withTransaction(async (conn) => {
    await conn.query("UPDATE bids SET status = 'withdrawn', updated_at = NOW() WHERE id = ?", [bidId]);
    await conn.query('DELETE FROM shortlists WHERE bid_id = ?', [bidId]);
    await addBidHistory(conn, {
      bidId,
      fromStatus: existing.status,
      toStatus: 'withdrawn',
      remarks: 'Bid withdrawn by vendor',
      actorId: vendorId,
    });
  });

  return { id: Number(bidId), status: 'withdrawn' };
}

export async function getVendorBidById(vendorId, bidId) {
  const row = await queryOne('SELECT * FROM bids WHERE id = ? AND vendor_id = ?', [bidId, vendorId]);
  if (!row) throw notFound('Bid not found');
  const { docsByBid, itemsByBid, infoByBid } = await loadBidRelations([row.id]);
  return formatBidRow(row, {
    documents: docsByBid[row.id] || [],
    items: itemsByBid[row.id] || [],
    infoRequests: infoByBid[row.id] || [],
  });
}

export async function listVendorBids(vendorId, { status, type, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = 'b.vendor_id = ? AND r.deleted_at IS NULL';
  const params = [vendorId];

  if (status && status !== 'all') {
    if (status === 'pending') {
      where += " AND b.status IN ('pending_verification', 'verified', 'shortlisted')";
    } else {
      const list = String(status).split(',').map((s) => s.trim()).filter(Boolean);
      if (list.length === 1) {
        where += ' AND b.status = ?';
        params.push(list[0]);
      } else if (list.length > 1) {
        where += ` AND b.status IN (${list.map(() => '?').join(',')})`;
        params.push(...list);
      }
    }
  } else {
    where += " AND b.status != 'withdrawn'";
  }

  if (type) {
    where += ' AND r.type = ?';
    params.push(type);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total
     FROM bids b
     JOIN requirements r ON b.requirement_id = r.id
     WHERE ${where}`,
    params
  );

  const rows = await query(
    `SELECT b.*,
            r.requirement_code, r.type AS req_type, r.title AS req_title,
            r.property_type AS req_property_type, r.capacity_kw AS req_capacity_kw,
            r.city AS req_city, r.state AS req_state, r.location_text AS req_location_text,
            r.includes_battery AS req_includes_battery, r.bidding_deadline AS req_bidding_deadline,
            r.status AS req_status, r.amc_duration_months AS req_amc_duration_months,
            (SELECT COUNT(*) FROM bids b2 WHERE b2.requirement_id = r.id AND b2.status != 'withdrawn') AS total_bids_on_req
     FROM bids b
     JOIN requirements r ON b.requirement_id = r.id
     WHERE ${where}
     ORDER BY b.submitted_at DESC, b.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const bidIds = rows.map((r) => r.id);
  const { docsByBid, itemsByBid, infoByBid } = await loadBidRelations(bidIds);

  const items = rows.map((r) =>
    formatBidRow(r, {
      documents: docsByBid[r.id] || [],
      items: itemsByBid[r.id] || [],
      infoRequests: infoByBid[r.id] || [],
      totalBidsOnRequirement: Number(r.total_bids_on_req || 0),
      requirement: {
        id: r.requirement_id,
        requirementCode: r.requirement_code,
        type: r.req_type,
        kind: r.req_type === 'om' ? 'amc' : 'jobs',
        title: r.req_title,
        propertyType: r.req_property_type,
        capacityKw: r.req_capacity_kw !== null ? Number(r.req_capacity_kw) : null,
        city: r.req_city,
        state: r.req_state,
        locationText: r.req_location_text,
        includesBattery: Boolean(r.req_includes_battery),
        biddingDeadline: r.req_bidding_deadline,
        isDeadlinePassed: isDeadlinePassed(r.req_bidding_deadline),
        status: r.req_status,
        amcDurationMonths: r.req_amc_duration_months,
        duration: r.req_amc_duration_months ? `${r.req_amc_duration_months} Months` : null,
      },
    })
  );

  return { items, total: countRow?.total || 0 };
}

export async function replyBidInfoRequest(vendorId, infoRequestId, answer) {
  const info = await queryOne(
    `SELECT bir.*, b.vendor_id, b.requirement_id, r.title, r.requirement_code, v.company_name
     FROM bid_info_requests bir
     JOIN bids b ON bir.bid_id = b.id
     JOIN requirements r ON b.requirement_id = r.id
     JOIN vendors v ON b.vendor_id = v.id
     WHERE bir.id = ?`,
    [infoRequestId]
  );
  if (!info) throw notFound('Info request not found');
  if (info.vendor_id !== vendorId) throw forbidden('You do not own this bid');

  await query('UPDATE bid_info_requests SET answer = ?, answered_at = NOW() WHERE id = ?', [
    answer,
    infoRequestId,
  ]);

  await safeNotify(() =>
    notify({
      userId: info.customer_id,
      templateKey: 'bid.info_replied',
      substitutions: {
        vendorName: info.company_name || 'Vendor',
        title: info.title,
        requirementCode: info.requirement_code || `#${info.requirement_id}`,
      },
      data: { bidId: info.bid_id, requirementId: info.requirement_id, infoRequestId: info.id },
    })
  );

  const updated = await queryOne('SELECT * FROM bid_info_requests WHERE id = ?', [infoRequestId]);
  return {
    id: updated.id,
    bidId: updated.bid_id,
    customerId: updated.customer_id,
    question: updated.question,
    answer: updated.answer,
    answeredAt: updated.answered_at,
    createdAt: updated.created_at,
  };
}

// ============ ADMIN BID VERIFICATION ============

export async function adminBidsSummary() {
  const row = await queryOne(
    `SELECT
       SUM(CASE WHEN status = 'pending_verification' THEN 1 ELSE 0 END) AS pending_count,
       SUM(CASE WHEN status IN ('verified', 'shortlisted', 'won') THEN 1 ELSE 0 END) AS verified_count,
       SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_count,
       COUNT(*) AS total_count
     FROM bids
     WHERE status != 'withdrawn'`
  );
  return {
    pendingCount: Number(row?.pending_count || 0),
    verifiedCount: Number(row?.verified_count || 0),
    rejectedCount: Number(row?.rejected_count || 0),
    totalCount: Number(row?.total_count || 0),
  };
}

export async function adminListBids({
  status = 'pending_verification',
  type,
  propertyType,
  requirementId,
  search,
  page = 1,
  limit = 20,
} = {}) {
  const offset = (page - 1) * limit;
  let where = 'r.deleted_at IS NULL';
  const params = [];

  if (status && status !== 'all') {
    const list = String(status).split(',').map((s) => s.trim()).filter(Boolean);
    if (list.length === 1) {
      where += ' AND b.status = ?';
      params.push(list[0]);
    } else if (list.length > 1) {
      where += ` AND b.status IN (${list.map(() => '?').join(',')})`;
      params.push(...list);
    }
  } else {
    where += " AND b.status != 'withdrawn'";
  }

  if (type) {
    where += ' AND r.type = ?';
    params.push(type);
  }
  if (propertyType) {
    where += ' AND r.property_type = ?';
    params.push(propertyType);
  }
  if (requirementId) {
    where += ' AND b.requirement_id = ?';
    params.push(requirementId);
  }
  if (search) {
    const like = `%${search.trim()}%`;
    where += ' AND (r.title LIKE ? OR r.requirement_code LIKE ? OR v.company_name LIKE ? OR b.panel_brand LIKE ? OR b.inverter_brand LIKE ?)';
    params.push(like, like, like, like, like);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total
     FROM bids b
     JOIN requirements r ON b.requirement_id = r.id
     JOIN vendors v ON b.vendor_id = v.id
     WHERE ${where}`,
    params
  );

  const rows = await query(
    `SELECT b.*,
            v.company_name, v.initials, v.city AS vendor_city, v.state AS vendor_state,
            v.rating_avg, v.rating_count, v.experience_years, v.projects_completed,
            r.requirement_code, r.type AS req_type, r.title AS req_title, r.property_type AS req_property_type,
            r.capacity_kw AS req_capacity_kw, r.includes_battery AS req_includes_battery,
            r.city AS req_city, r.state AS req_state, r.bidding_deadline AS req_bidding_deadline,
            r.status AS req_status,
            u.full_name AS customer_name
     FROM bids b
     JOIN requirements r ON b.requirement_id = r.id
     JOIN vendors v ON b.vendor_id = v.id
     JOIN users u ON r.customer_id = u.id
     WHERE ${where}
     ORDER BY FIELD(b.status, 'pending_verification', 'verified', 'shortlisted', 'won', 'rejected', 'lost', 'withdrawn'),
              b.submitted_at DESC, b.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const items = rows.map((r) =>
    formatBidRow(r, {
      vendor: {
        id: r.vendor_id,
        companyName: r.company_name,
        initials: r.initials || r.company_name?.slice(0, 2).toUpperCase(),
        city: r.vendor_city,
        state: r.vendor_state,
        rating: Number(r.rating_avg || 0),
        reviewsCount: Number(r.rating_count || 0),
        experienceYears: Number(r.experience_years || 0),
        projectsCompleted: Number(r.projects_completed || 0),
      },
      requirement: {
        id: r.requirement_id,
        requirementCode: r.requirement_code,
        type: r.req_type,
        title: r.req_title,
        propertyType: r.req_property_type,
        capacityKw: r.req_capacity_kw !== null ? Number(r.req_capacity_kw) : null,
        includesBattery: Boolean(r.req_includes_battery),
        city: r.req_city,
        state: r.req_state,
        biddingDeadline: r.req_bidding_deadline,
        status: r.req_status,
        customerName: r.customer_name,
      },
    })
  );

  return { items, total: countRow?.total || 0 };
}

export async function adminGetBidDetail(bidId) {
  const row = await queryOne(
    `SELECT b.*,
            v.user_id AS vendor_user_id, v.company_name, v.vendor_type, v.initials,
            v.city AS vendor_city, v.state AS vendor_state, v.gst_number, v.business_email,
            v.rating_avg, v.rating_count, v.experience_years, v.projects_completed, v.kyc_status,
            vu.phone AS vendor_phone,
            r.requirement_code, r.type AS req_type, r.customer_id, r.title AS req_title,
            r.property_type AS req_property_type, r.solution_types AS req_solution_types,
            r.includes_battery AS req_includes_battery, r.capacity_path AS req_capacity_path,
            r.capacity_kw AS req_capacity_kw, r.location_text AS req_location_text,
            r.city AS req_city, r.state AS req_state, r.pincode AS req_pincode,
            r.notes AS req_notes, r.timeline AS req_timeline, r.system_type AS req_system_type,
            r.resco_ppa AS req_resco_ppa, r.wants_financing AS req_wants_financing,
            r.status AS req_status, r.bidding_deadline AS req_bidding_deadline,
            r.amc_duration_months AS req_amc_duration_months,
            cu.full_name AS customer_name, cu.phone AS customer_phone, cu.email AS customer_email
     FROM bids b
     JOIN vendors v ON b.vendor_id = v.id
     JOIN users vu ON v.user_id = vu.id
     JOIN requirements r ON b.requirement_id = r.id
     JOIN users cu ON r.customer_id = cu.id
     WHERE b.id = ? AND r.deleted_at IS NULL`,
    [bidId]
  );
  if (!row) throw notFound('Bid not found');

  const [{ docsByBid, itemsByBid, infoByBid }, history, reqFiles] = await Promise.all([
    loadBidRelations([bidId]),
    query(
      `SELECT h.*, u.full_name AS actor_name, u.email AS actor_email
       FROM bid_status_history h
       LEFT JOIN users u ON h.actor_id = u.id
       WHERE h.bid_id = ?
       ORDER BY h.created_at DESC, h.id DESC`,
      [bidId]
    ),
    query('SELECT * FROM requirement_files WHERE requirement_id = ? ORDER BY id ASC', [row.requirement_id]),
  ]);

  return formatBidRow(row, {
    documents: docsByBid[bidId] || [],
    items: itemsByBid[bidId] || [],
    infoRequests: infoByBid[bidId] || [],
    statusHistory: history.map((h) => ({
      id: h.id,
      fromStatus: h.from_status,
      toStatus: h.to_status,
      remarks: h.remarks,
      actorId: h.actor_id,
      actorName: h.actor_name || h.actor_email || 'System',
      createdAt: h.created_at,
    })),
    vendor: {
      id: row.vendor_id,
      userId: row.vendor_user_id,
      companyName: row.company_name,
      vendorType: row.vendor_type,
      initials: row.initials || row.company_name?.slice(0, 2).toUpperCase(),
      city: row.vendor_city,
      state: row.vendor_state,
      gstNumber: row.gst_number,
      businessEmail: row.business_email,
      phone: row.vendor_phone,
      kycStatus: row.kyc_status,
      rating: Number(row.rating_avg || 0),
      reviewsCount: Number(row.rating_count || 0),
      experienceYears: Number(row.experience_years || 0),
      projectsCompleted: Number(row.projects_completed || 0),
    },
    requirement: {
      id: row.requirement_id,
      requirementCode: row.requirement_code,
      type: row.req_type,
      title: row.req_title,
      propertyType: row.req_property_type,
      solutionTypes: safeJsonParse(row.req_solution_types, []),
      includesBattery: Boolean(row.req_includes_battery),
      capacityPath: row.req_capacity_path,
      capacityKw: row.req_capacity_kw !== null ? Number(row.req_capacity_kw) : null,
      locationText: row.req_location_text,
      city: row.req_city,
      state: row.req_state,
      pincode: row.req_pincode,
      notes: row.req_notes,
      timeline: row.req_timeline,
      systemType: row.req_system_type,
      wantsFinancing: Boolean(row.req_wants_financing),
      status: row.req_status,
      biddingDeadline: row.req_bidding_deadline,
      amcDurationMonths: row.req_amc_duration_months,
      customer: {
        id: row.customer_id,
        fullName: row.customer_name,
        phone: row.customer_phone,
        email: row.customer_email,
      },
      photos: reqFiles
        .filter((f) => f.file_kind !== 'electricity_bill')
        .map((f) => ({
          id: f.id,
          fileKind: f.file_kind,
          filePath: f.file_path,
          originalName: f.original_name,
          mimeType: f.mime_type,
        })),
    },
  });
}

export async function adminApproveBid(bidId, adminId) {
  const existing = await queryOne(
    `SELECT b.*, v.user_id AS vendor_user_id, r.customer_id, r.title AS req_title, r.requirement_code, r.status AS req_status
     FROM bids b
     JOIN vendors v ON b.vendor_id = v.id
     JOIN requirements r ON b.requirement_id = r.id
     WHERE b.id = ? AND r.deleted_at IS NULL`,
    [bidId]
  );
  if (!existing) throw notFound('Bid not found');
  if (['finalized', 'cancelled', 'rejected'].includes(existing.req_status)) {
    throw badRequest(`Cannot approve bid while requirement status is "${existing.req_status}"`);
  }
  if (!['pending_verification', 'rejected'].includes(existing.status)) {
    throw badRequest(`Cannot approve bid while status is "${existing.status}"`);
  }

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE bids
       SET status = 'verified', verified_by = ?, verified_at = NOW(), reject_reason = NULL, updated_at = NOW()
       WHERE id = ?`,
      [adminId, bidId]
    );

    await addBidHistory(conn, {
      bidId,
      fromStatus: existing.status,
      toStatus: 'verified',
      remarks: 'Bid verified and made live by admin',
      actorId: adminId,
    });
  });

  await safeNotify(() =>
    notify({
      userId: existing.customer_id,
      templateKey: 'bid.verified',
      substitutions: {
        title: existing.req_title,
        requirementCode: existing.requirement_code || `#${existing.requirement_id}`,
      },
      data: { bidId, requirementId: existing.requirement_id, requirementCode: existing.requirement_code },
    })
  );

  await safeNotify(() =>
    notify({
      userId: existing.vendor_user_id,
      templateKey: 'bid.approved',
      substitutions: {
        title: existing.req_title,
        requirementCode: existing.requirement_code || `#${existing.requirement_id}`,
      },
      data: { bidId, requirementId: existing.requirement_id, requirementCode: existing.requirement_code },
    })
  );

  const detail = await adminGetBidDetail(bidId);
  return { before: { status: existing.status }, after: detail };
}

export async function adminRejectBid(bidId, adminId, { reason }) {
  const existing = await queryOne(
    `SELECT b.*, v.user_id AS vendor_user_id, r.title AS req_title, r.requirement_code
     FROM bids b
     JOIN vendors v ON b.vendor_id = v.id
     JOIN requirements r ON b.requirement_id = r.id
     WHERE b.id = ? AND r.deleted_at IS NULL`,
    [bidId]
  );
  if (!existing) throw notFound('Bid not found');
  if (['won', 'lost', 'withdrawn'].includes(existing.status)) {
    throw badRequest(`Cannot reject bid while status is "${existing.status}"`);
  }

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE bids
       SET status = 'rejected', reject_reason = ?, verified_by = ?, verified_at = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [reason, adminId, bidId]
    );

    await conn.query('DELETE FROM shortlists WHERE bid_id = ?', [bidId]);

    await addBidHistory(conn, {
      bidId,
      fromStatus: existing.status,
      toStatus: 'rejected',
      remarks: reason,
      actorId: adminId,
    });
  });

  await safeNotify(() =>
    notify({
      userId: existing.vendor_user_id,
      templateKey: 'bid.rejected',
      substitutions: {
        title: existing.req_title,
        requirementCode: existing.requirement_code || `#${existing.requirement_id}`,
        reason,
      },
      data: { bidId, requirementId: existing.requirement_id, reason },
    })
  );

  const detail = await adminGetBidDetail(bidId);
  return { before: { status: existing.status }, after: detail };
}

export async function adminExtendBiddingDeadline(requirementId, adminId, { biddingDeadline, biddingDays }) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');
  if (['finalized', 'cancelled', 'rejected'].includes(existing.status)) {
    throw badRequest(`Cannot extend bidding while requirement status is "${existing.status}"`);
  }

  let targetDeadline;
  if (biddingDeadline) {
    const parsed = new Date(biddingDeadline);
    if (Number.isNaN(parsed.getTime())) {
      throw badRequest('Invalid biddingDeadline date');
    }
    targetDeadline = parsed;
  } else {
    const baseTime =
      existing.bidding_deadline && new Date(existing.bidding_deadline).getTime() > Date.now()
        ? new Date(existing.bidding_deadline).getTime()
        : Date.now();
    targetDeadline = new Date(baseTime + Number(biddingDays) * 24 * 60 * 60 * 1000);
  }

  const nextStatus = existing.status === 'bidding_closed' && targetDeadline.getTime() > Date.now()
    ? 'open_for_bidding'
    : existing.status;

  await withTransaction(async (conn) => {
    await conn.query(
      'UPDATE requirements SET status = ?, bidding_deadline = ?, bidding_closed_at = NULL, updated_at = NOW() WHERE id = ?',
      [nextStatus, targetDeadline, requirementId]
    );

    await conn.query(
      `INSERT INTO requirement_status_history (requirement_id, from_status, to_status, title, description, actor_id)
       VALUES (?, ?, ?, 'Bidding Deadline Extended', ?, ?)`,
      [
        requirementId,
        existing.status,
        nextStatus,
        `Bidding deadline extended to ${targetDeadline.toISOString()}.`,
        adminId,
      ]
    );
  });

  await safeNotify(() =>
    notify({
      userId: existing.customer_id,
      templateKey: 'requirement.deadline_updated',
      substitutions: {
        title: existing.title,
        requirementCode: existing.requirement_code || `#${existing.id}`,
        deadline: targetDeadline.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      },
      data: { requirementId, biddingDeadline: targetDeadline.toISOString() },
    })
  );

  const updated = await queryOne('SELECT id, requirement_code, title, status, bidding_deadline FROM requirements WHERE id = ?', [
    requirementId,
  ]);

  return {
    before: { biddingDeadline: existing.bidding_deadline },
    after: {
      id: updated.id,
      requirementCode: updated.requirement_code,
      title: updated.title,
      status: updated.status,
      biddingDeadline: updated.bidding_deadline,
    },
  };
}

// ============ CUSTOMER BID COMPARISON, UNLOCK & ACTIONS ============

function getSortOrderSql(sort = 'price') {
  switch (sort) {
    case 'price_desc':
      return 'b.total_price DESC, b.submitted_at ASC, b.id ASC';
    case 'rating':
    case 'highest':
      return 'v.rating_avg DESC, v.rating_count DESC, b.total_price ASC, b.id ASC';
    case 'timeline':
    case 'fastest':
      return 'COALESCE(b.install_timeline_days, b.install_weeks * 7, 9999) ASC, b.total_price ASC, b.id ASC';
    case 'experience':
      return 'v.experience_years DESC, v.projects_completed DESC, b.total_price ASC, b.id ASC';
    case 'newest':
      return 'b.submitted_at DESC, b.id DESC';
    case 'recommended':
      return 'COALESCE(vp.ranking_score, 0) DESC, v.rating_avg DESC, b.total_price ASC, b.id ASC';
    case 'price':
    case 'lowest':
    default:
      return 'b.total_price ASC, b.submitted_at ASC, b.id ASC';
  }
}

export async function listCustomerRequirementBids(customerId, requirementId, { sort = 'price', includeRejected = false } = {}) {
  const reqRow = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!reqRow) throw notFound('Requirement not found');
  if (reqRow.customer_id !== customerId) throw forbidden('You do not have access to this requirement');

  const [unlockRow, unlockFee, lowestRow] = await Promise.all([
    queryOne('SELECT * FROM bid_unlocks WHERE requirement_id = ? AND customer_id = ? LIMIT 1', [
      requirementId,
      customerId,
    ]),
    getNumber('bid_unlock_fee', 200),
    queryOne(
      `SELECT id FROM bids
       WHERE requirement_id = ? AND status IN ('verified', 'shortlisted', 'won')
       ORDER BY total_price ASC, submitted_at ASC, id ASC
       LIMIT 1`,
      [requirementId]
    ),
  ]);

  const isUnlocked = Boolean(unlockRow);
  const lowestLiveBidId = lowestRow?.id || null;
  const orderBy = getSortOrderSql(sort);

  const rows = await query(
    `SELECT b.*,
            v.company_name, v.initials, v.logo_path, v.city AS vendor_city, v.state AS vendor_state,
            v.rating_avg, v.rating_count, v.experience_years, v.projects_completed,
            COALESCE(vp.ranking_score, 0) AS ranking_score,
            (s.bid_id IS NOT NULL) AS is_shortlisted
     FROM bids b
     JOIN vendors v ON b.vendor_id = v.id
     LEFT JOIN vendor_performance vp ON vp.vendor_id = v.id
     LEFT JOIN shortlists s ON s.bid_id = b.id AND s.requirement_id = b.requirement_id
     WHERE b.requirement_id = ? AND b.status IN ('verified', 'shortlisted', 'won')
     ORDER BY ${orderBy}`,
    [requirementId]
  );

  // Only load relations for bids the customer is actually allowed to see unmasked
  const visibleBidIds = rows
    .filter((r) => isUnlocked || r.id === lowestLiveBidId)
    .map((r) => r.id);

  const { docsByBid, itemsByBid, infoByBid } = await loadBidRelations(visibleBidIds);

  const allMapped = rows.map((r, idx) => {
    const rank = idx + 1;
    const unmasked = isUnlocked || r.id === lowestLiveBidId;

    if (!unmasked) {
      return {
        id: r.id,
        requirementId: r.requirement_id,
        masked: true,
        rank,
        vendorName: maskVendorName(r.company_name, rank),
        initials: '**',
        submittedAt: r.submitted_at,
        customerRejected: Boolean(r.customer_rejected_at),
      };
    }

    return formatBidRow(r, {
      masked: false,
      rank,
      isLowestPreview: r.id === lowestLiveBidId,
      shortlisted: Boolean(r.is_shortlisted) || r.status === 'shortlisted',
      vendor: {
        id: r.vendor_id,
        companyName: r.company_name,
        initials: r.initials || r.company_name?.slice(0, 2).toUpperCase(),
        logoPath: r.logo_path,
        city: r.vendor_city,
        state: r.vendor_state,
        rating: Number(r.rating_avg || 0),
        reviewsCount: Number(r.rating_count || 0),
        experienceYears: Number(r.experience_years || 0),
        projectsCompleted: Number(r.projects_completed || 0),
        verified: true,
      },
      documents: docsByBid[r.id] || [],
      items: itemsByBid[r.id] || [],
      infoRequests: infoByBid[r.id] || [],
    });
  });

  const filtered = includeRejected ? allMapped : allMapped.filter((b) => !b.customerRejected);
  const lockedCount = allMapped.filter((b) => b.masked).length;
  const rejectedCount = allMapped.filter((b) => b.customerRejected).length;

  return {
    requirement: {
      id: reqRow.id,
      requirementCode: reqRow.requirement_code,
      type: reqRow.type,
      title: reqRow.title,
      propertyType: reqRow.property_type,
      capacityKw: reqRow.capacity_kw !== null ? Number(reqRow.capacity_kw) : null,
      includesBattery: Boolean(reqRow.includes_battery),
      city: reqRow.city,
      state: reqRow.state,
      status: reqRow.status,
      biddingDeadline: reqRow.bidding_deadline,
      isDeadlinePassed: isDeadlinePassed(reqRow.bidding_deadline),
      amcDurationMonths: reqRow.amc_duration_months,
      amcVisitsPerYear: reqRow.amc_visits_per_year ?? null,
      amcCoverage: safeJsonParse(reqRow.amc_coverage, []),
      siteName: reqRow.site_name || reqRow.title,
    },
    unlocked: isUnlocked,
    unlockFee: Number(unlockFee),
    unlockInfo: unlockRow
      ? {
          id: unlockRow.id,
          amount: Number(unlockRow.amount),
          gatewayProvider: unlockRow.gateway_provider,
          gatewayPaymentId: unlockRow.gateway_payment_id,
          unlockedAt: unlockRow.unlocked_at,
        }
      : null,
    totalBids: allMapped.length,
    lockedCount,
    rejectedCount,
    bids: filtered,
  };
}

export async function unlockRequirementBids(customerId, requirementId, paymentData = {}) {
  const reqRow = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!reqRow) throw notFound('Requirement not found');
  if (reqRow.customer_id !== customerId) throw forbidden('You do not have access to this requirement');

  const existing = await queryOne(
    'SELECT * FROM bid_unlocks WHERE requirement_id = ? AND customer_id = ? LIMIT 1',
    [requirementId, customerId]
  );
  if (existing) {
    return {
      unlocked: true,
      alreadyUnlocked: true,
      unlock: {
        id: existing.id,
        requirementId: existing.requirement_id,
        amount: Number(existing.amount),
        gatewayProvider: existing.gateway_provider,
        gatewayOrderId: existing.gateway_order_id,
        gatewayPaymentId: existing.gateway_payment_id,
        unlockedAt: existing.unlocked_at,
      },
    };
  }

  const [fee, gstPercent] = await Promise.all([
    getNumber('bid_unlock_fee', 200),
    getNumber('gst_percent', 18),
  ]);
  let order;
  let verified;
  if (
    paymentData?.razorpay_order_id &&
    paymentData?.razorpay_payment_id &&
    paymentData?.razorpay_signature
  ) {
    order = {
      provider: 'razorpay',
      gatewayOrderId: paymentData.razorpay_order_id,
    };
    verified = await verifyPayment({
      gatewayOrderId: paymentData.razorpay_order_id,
      gatewayPaymentId: paymentData.razorpay_payment_id,
      gatewaySignature: paymentData.razorpay_signature,
    });
  } else {
    order = await createPayment({
      amount: fee,
      currency: 'INR',
      reference: `bid_unlock_${requirementId}_${customerId}`,
    });
    verified = await verifyPayment({ gatewayOrderId: order.gatewayOrderId });
  }
  if (verified.status !== 'paid') {
    throw badRequest('Unlock payment failed');
  }

  const unlockRow = await withTransaction(async (conn) => {
    const [[checkAgain]] = await conn.query(
      'SELECT * FROM bid_unlocks WHERE requirement_id = ? AND customer_id = ? FOR UPDATE',
      [requirementId, customerId]
    );
    if (checkAgain) {
      return { row: checkAgain, alreadyUnlocked: true };
    }

    const payRes = await recordNonProjectFeeInConn(conn, {
      payerId: customerId,
      feeType: 'bid_unlock',
      requirementId,
      amount: fee,
      method: 'online',
      idempotencyKey: `bid_unlock_${requirementId}_${customerId}`,
      note: `Unlock all bids for ${reqRow.requirement_code || `REQ-${requirementId}`}`,
      gatewayProvider: verified.provider || order.provider || 'dev',
      gatewayOrderId: order.gatewayOrderId,
      gatewayPaymentId: verified.gatewayPaymentId,
      gstPercent,
    });

    const [ins] = await conn.query(
      `INSERT INTO bid_unlocks (requirement_id, customer_id, amount, payment_id, gateway_provider, gateway_order_id, gateway_payment_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        requirementId,
        customerId,
        fee,
        payRes.paymentId,
        verified.provider || order.provider || 'dev',
        order.gatewayOrderId,
        verified.gatewayPaymentId,
      ]
    );

    const [[createdRow]] = await conn.query('SELECT * FROM bid_unlocks WHERE id = ?', [ins.insertId]);
    return { row: createdRow, alreadyUnlocked: false };
  });

  return {
    unlocked: true,
    alreadyUnlocked: unlockRow.alreadyUnlocked,
    unlock: {
      id: unlockRow.row.id,
      requirementId: unlockRow.row.requirement_id,
      paymentId: unlockRow.row.payment_id || null,
      amount: Number(unlockRow.row.amount),
      gatewayProvider: unlockRow.row.gateway_provider,
      gatewayOrderId: unlockRow.row.gateway_order_id,
      gatewayPaymentId: unlockRow.row.gateway_payment_id,
      unlockedAt: unlockRow.row.unlocked_at,
    },
  };
}

async function assertCustomerCanActOnBid(customerId, bidId) {
  const bid = await queryOne(
    `SELECT b.*, r.customer_id, r.title AS req_title, r.requirement_code, v.user_id AS vendor_user_id
     FROM bids b
     JOIN requirements r ON b.requirement_id = r.id
     JOIN vendors v ON b.vendor_id = v.id
     WHERE b.id = ? AND r.deleted_at IS NULL`,
    [bidId]
  );
  if (!bid) throw notFound('Bid not found');
  if (bid.customer_id !== customerId) throw forbidden('You do not have access to this bid');
  if (!['verified', 'shortlisted'].includes(bid.status)) {
    throw badRequest(`Action not allowed while bid status is "${bid.status}"`);
  }

  const [unlockRow, lowestRow] = await Promise.all([
    queryOne('SELECT id FROM bid_unlocks WHERE requirement_id = ? AND customer_id = ? LIMIT 1', [
      bid.requirement_id,
      customerId,
    ]),
    queryOne(
      `SELECT id FROM bids
       WHERE requirement_id = ? AND status IN ('verified', 'shortlisted', 'won')
       ORDER BY total_price ASC, submitted_at ASC, id ASC
       LIMIT 1`,
      [bid.requirement_id]
    ),
  ]);

  if (!unlockRow && lowestRow?.id !== bid.id) {
    throw forbidden('Please unlock all bids before acting on masked proposals');
  }

  return bid;
}

export async function shortlistBid(customerId, bidId, shortlist = true) {
  const bid = await assertCustomerCanActOnBid(customerId, bidId);

  await withTransaction(async (conn) => {
    if (shortlist) {
      await conn.query(
        'INSERT IGNORE INTO shortlists (requirement_id, bid_id, customer_id) VALUES (?, ?, ?)',
        [bid.requirement_id, bidId, customerId]
      );
      await conn.query("UPDATE bids SET status = 'shortlisted', customer_rejected_at = NULL, customer_reject_reason = NULL WHERE id = ?", [
        bidId,
      ]);
      if (bid.status !== 'shortlisted') {
        await addBidHistory(conn, {
          bidId,
          fromStatus: bid.status,
          toStatus: 'shortlisted',
          remarks: 'Shortlisted by customer',
          actorId: customerId,
        });
      }
    } else {
      await conn.query('DELETE FROM shortlists WHERE requirement_id = ? AND bid_id = ?', [bid.requirement_id, bidId]);
      if (bid.status === 'shortlisted') {
        await conn.query("UPDATE bids SET status = 'verified' WHERE id = ?", [bidId]);
        await addBidHistory(conn, {
          bidId,
          fromStatus: 'shortlisted',
          toStatus: 'verified',
          remarks: 'Removed from shortlist by customer',
          actorId: customerId,
        });
      }
    }
  });

  if (shortlist && bid.status !== 'shortlisted') {
    await safeNotify(() =>
      notify({
        userId: bid.vendor_user_id,
        templateKey: 'bid.shortlisted',
        substitutions: {
          title: bid.req_title,
          requirementCode: bid.requirement_code || `#${bid.requirement_id}`,
        },
        data: { bidId: bid.id, requirementId: bid.requirement_id },
      })
    );
  }

  return { id: Number(bidId), shortlisted: shortlist };
}

export async function customerRejectBid(customerId, bidId, { reason } = {}) {
  const bid = await assertCustomerCanActOnBid(customerId, bidId);

  await withTransaction(async (conn) => {
    await conn.query('DELETE FROM shortlists WHERE requirement_id = ? AND bid_id = ?', [bid.requirement_id, bidId]);
    await conn.query(
      `UPDATE bids
       SET status = IF(status = 'shortlisted', 'verified', status),
           customer_rejected_at = NOW(),
           customer_reject_reason = ?
       WHERE id = ?`,
      [reason || null, bidId]
    );
  });

  return { id: Number(bidId), customerRejected: true, reason: reason || null };
}

export async function customerRequestBidInfo(customerId, bidId, { message }) {
  const bid = await assertCustomerCanActOnBid(customerId, bidId);

  const res = await query(
    `INSERT INTO bid_info_requests (bid_id, customer_id, question)
     VALUES (?, ?, ?)`,
    [bidId, customerId, message]
  );

  await safeNotify(() =>
    notify({
      userId: bid.vendor_user_id,
      templateKey: 'bid.info_requested',
      substitutions: {
        title: bid.req_title,
        requirementCode: bid.requirement_code || `#${bid.requirement_id}`,
        message,
      },
      data: { bidId: bid.id, requirementId: bid.requirement_id, infoRequestId: res.insertId },
    })
  );

  const created = await queryOne('SELECT * FROM bid_info_requests WHERE id = ?', [res.insertId]);
  return {
    id: created.id,
    bidId: created.bid_id,
    customerId: created.customer_id,
    question: created.question,
    answer: created.answer,
    answeredAt: created.answered_at,
    createdAt: created.created_at,
  };
}

export async function getVendorPublicProfileForCustomer(customerId, vendorId) {
  // Ensure customer can view this vendor (has an unmasked live bid on one of customer's requirements)
  const customerBids = await query(
    `SELECT b.id, b.requirement_id
     FROM bids b
     JOIN requirements r ON b.requirement_id = r.id
     WHERE b.vendor_id = ? AND r.customer_id = ? AND r.deleted_at IS NULL
       AND b.status IN ('verified', 'shortlisted', 'won')`,
    [vendorId, customerId]
  );

  let canView = false;
  for (const cb of customerBids) {
    const unlocked = await queryOne(
      'SELECT id FROM bid_unlocks WHERE requirement_id = ? AND customer_id = ? LIMIT 1',
      [cb.requirement_id, customerId]
    );
    if (unlocked) {
      canView = true;
      break;
    }
    const lowest = await queryOne(
      `SELECT id FROM bids
       WHERE requirement_id = ? AND status IN ('verified', 'shortlisted', 'won')
       ORDER BY total_price ASC, submitted_at ASC, id ASC
       LIMIT 1`,
      [cb.requirement_id]
    );
    if (lowest?.id === cb.id) {
      canView = true;
      break;
    }
  }

  if (!canView) {
    throw forbidden('Unlock bids to view this vendor profile');
  }

  const vendor = await queryOne(
    `SELECT id, vendor_type, company_name, city, state, logo_path, initials, about,
            services_offered, experience_years, projects_completed, rating_avg, rating_count
     FROM vendors WHERE id = ?`,
    [vendorId]
  );
  if (!vendor) throw notFound('Vendor not found');

  const [serviceAreas, brands, docs, reviews, distRows] = await Promise.all([
    query('SELECT DISTINCT state, city FROM vendor_service_areas WHERE vendor_id = ? ORDER BY state, city', [vendorId]),
    query('SELECT brand_type, brand_name FROM vendor_brands WHERE vendor_id = ? ORDER BY brand_type, brand_name', [vendorId]),
    query(
      `SELECT id, doc_type, title, file_path, original_name
       FROM vendor_kyc_documents
       WHERE vendor_id = ? AND doc_type IN ('certification', 'work_photo', 'project_image', 'logo')
       ORDER BY id DESC`,
      [vendorId]
    ),
    query(
      `SELECT rev.id, rev.rating_overall, rev.feedback, rev.created_at, u.full_name AS customer_name
       FROM reviews rev
       JOIN users u ON rev.customer_id = u.id
       WHERE rev.vendor_id = ?
       ORDER BY rev.created_at DESC
       LIMIT 10`,
      [vendorId]
    ),
    query(
      `SELECT rating_overall AS stars, COUNT(*) AS cnt
       FROM reviews
       WHERE vendor_id = ?
       GROUP BY rating_overall`,
      [vendorId]
    ),
  ]);

  const totalRev = Number(vendor.rating_count || 0) || reviews.length;
  const distMap = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const d of distRows) {
    if (distMap[d.stars] !== undefined) distMap[d.stars] = Number(d.cnt || 0);
  }
  const distSum = Object.values(distMap).reduce((a, b) => a + b, 0);

  return {
    id: vendor.id,
    vendorType: vendor.vendor_type,
    companyName: vendor.company_name,
    initials: vendor.initials || vendor.company_name?.slice(0, 2).toUpperCase(),
    city: vendor.city,
    state: vendor.state,
    logoPath: vendor.logo_path,
    about: vendor.about,
    servicesOffered: safeJsonParse(vendor.services_offered, []),
    experienceYears: Number(vendor.experience_years || 0),
    projectsCompleted: Number(vendor.projects_completed || 0),
    rating: Number(vendor.rating_avg || 0),
    reviewsCount: totalRev,
    serviceAreas: serviceAreas.map((a) => ({ state: a.state, city: a.city })),
    brands: brands.map((b) => ({ type: b.brand_type, name: b.brand_name })),
    certifications: docs.filter((d) => d.doc_type === 'certification').map((d) => d.title || d.original_name || 'Verified Certificate'),
    gallery: docs
      .filter((d) => ['work_photo', 'project_image'].includes(d.doc_type))
      .map((d) => ({ id: d.id, title: d.title, filePath: d.file_path })),
    ratingDistribution: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: distMap[stars],
      percent: distSum > 0 ? Math.round((distMap[stars] / distSum) * 100) : 0,
    })),
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating_overall,
      feedback: r.feedback,
      customerName: maskPersonName(r.customer_name),
      createdAt: r.created_at,
    })),
  };
}

async function finalizeAmcBid(customerId, bidId, options = {}) {
  const preBid = await queryOne(
    `SELECT b.*, r.id AS req_id, r.customer_id, r.requirement_code, r.type AS req_type, r.title AS req_title,
            r.amc_duration_months, r.amc_visits_per_year
     FROM bids b
     JOIN requirements r ON b.requirement_id = r.id
     WHERE b.id = ? AND r.deleted_at IS NULL`,
    [bidId]
  );
  if (!preBid) throw notFound('Bid not found');
  if (preBid.customer_id !== customerId) throw forbidden('You do not have access to this bid');

  const termMonths = Number(preBid.amc_months || preBid.amc_duration_months || 12);
  const monthlyPrice =
    preBid.monthly_price !== null && preBid.monthly_price !== undefined
      ? Number(preBid.monthly_price)
      : Math.round((Number(preBid.total_price) / termMonths) * 100) / 100;
  const totalCost = Math.round(monthlyPrice * termMonths * 100) / 100;
  const paymentMethod = options.paymentMethod || 'online';
  const gstPercent = await getNumber('gst_percent', 18);

  let order = null;
  let verified = null;
  if (paymentMethod === 'online') {
    order = await createPayment({
      amount: totalCost,
      currency: 'INR',
      reference: `amc_bid_${bidId}_${customerId}`,
    });
    verified = await verifyPayment({ gatewayOrderId: order.gatewayOrderId });
    if (verified.status !== 'paid') {
      throw badRequest('AMC payment failed');
    }
  } else if (!options.utrReference) {
    throw badRequest('UTR reference is required for offline AMC payment');
  }

  const result = await withTransaction(async (conn) => {
    const [[bid]] = await conn.query(
      `SELECT b.*,
              r.id AS req_id, r.customer_id, r.project_id AS req_project_id, r.requirement_code,
              r.type AS req_type, r.title AS req_title, r.site_name, r.property_type, r.capacity_kw,
              r.status AS req_status, r.city AS req_city, r.state AS req_state,
              r.amc_duration_months, r.amc_visits_per_year, r.amc_coverage,
              v.user_id AS vendor_user_id, v.company_name AS vendor_company_name
       FROM bids b
       JOIN requirements r ON b.requirement_id = r.id
       JOIN vendors v ON b.vendor_id = v.id
       WHERE b.id = ? AND r.deleted_at IS NULL
       FOR UPDATE`,
      [bidId]
    );

    if (!bid) throw notFound('Bid not found');
    if (bid.customer_id !== customerId) throw forbidden('You do not have access to this bid');
    if (!['verified', 'shortlisted'].includes(bid.status)) {
      throw badRequest(`Bid must be live (verified or shortlisted) to finalize (current status: "${bid.status}")`);
    }
    if (!['approved', 'open_for_bidding', 'bidding', 'bidding_closed'].includes(bid.req_status)) {
      throw badRequest(`Requirement is not open for bidding (current status: "${bid.req_status}")`);
    }

    const [[existingSub]] = await conn.query(
      'SELECT id, contract_code FROM amc_subscriptions WHERE requirement_id = ? FOR UPDATE',
      [bid.req_id]
    );
    if (existingSub) {
      throw conflict(`AMC requirement already finalized as ${existingSub.contract_code}`);
    }

    const [[unlockRow]] = await conn.query(
      'SELECT id FROM bid_unlocks WHERE requirement_id = ? AND customer_id = ? LIMIT 1',
      [bid.req_id, customerId]
    );
    const [[lowestRow]] = await conn.query(
      `SELECT id FROM bids
       WHERE requirement_id = ? AND status IN ('verified', 'shortlisted', 'won')
       ORDER BY total_price ASC, submitted_at ASC, id ASC
       LIMIT 1`,
      [bid.req_id]
    );
    if (!unlockRow && lowestRow?.id !== bid.id) {
      throw forbidden('Please unlock all bids before finalizing a masked proposal');
    }

    const contractCode = await nextAmcCode(conn);
    const totalVisits = Number(bid.amc_visits || bid.amc_visits_per_year || 6);
    const coverageArr = safeJsonParse(bid.amc_coverage, null) || safeJsonParse(bid.req_amc_coverage, []) || [];

    const startsOn = new Date();
    const endsOn = new Date(startsOn);
    endsOn.setMonth(endsOn.getMonth() + termMonths);
    const startsStr = startsOn.toISOString().slice(0, 10);
    const endsStr = endsOn.toISOString().slice(0, 10);

    const payRes = await recordNonProjectFeeInConn(conn, {
      payerId: customerId,
      feeType: 'amc',
      requirementId: bid.req_id,
      amount: totalCost,
      method: paymentMethod,
      utrReference: options.utrReference || null,
      idempotencyKey: `amc_finalize_${bid.id}_${customerId}`,
      note: `AMC Contract ${contractCode} (${termMonths} months)`,
      gatewayProvider: verified?.provider || order?.provider || 'dev',
      gatewayOrderId: order?.gatewayOrderId || null,
      gatewayPaymentId: verified?.gatewayPaymentId || null,
      gstPercent,
    });

    const subStatus = paymentMethod === 'online' ? 'active' : 'pending';
    const payStatus = paymentMethod === 'online' ? 'paid' : 'pending';
    const siteName = bid.site_name || bid.req_title;

    const [subIns] = await conn.query(
      `INSERT INTO amc_subscriptions (
        contract_code, project_id, requirement_id, bid_id, plan_id,
        customer_id, vendor_id, site_name, capacity_kw, property_type, city, state,
        total_visits, consumed_visits, coverage, total_cost, monthly_price,
        payment_id, payment_status, duration_months, starts_on, ends_on, status
      ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        contractCode,
        bid.req_project_id || null,
        bid.req_id,
        bid.id,
        customerId,
        bid.vendor_id,
        siteName,
        bid.capacity_kw ?? null,
        bid.property_type || null,
        bid.req_city || null,
        bid.req_state || null,
        totalVisits,
        JSON.stringify(Array.isArray(coverageArr) ? coverageArr : []),
        totalCost,
        monthlyPrice,
        payRes.paymentId,
        payStatus,
        termMonths,
        startsStr,
        endsStr,
        subStatus,
      ]
    );
    const subscriptionId = subIns.insertId;

    for (let i = 1; i <= totalVisits; i++) {
      await conn.query(
        `INSERT INTO amc_visits (subscription_id, visit_no, status, scheduled_by)
         VALUES (?, ?, 'pending', 'vendor')`,
        [subscriptionId, i]
      );
    }

    await conn.query("UPDATE bids SET status = 'won', updated_at = NOW() WHERE id = ?", [bid.id]);
    await addBidHistory(conn, {
      bidId: bid.id,
      fromStatus: bid.status,
      toStatus: 'won',
      remarks: `Won AMC contract ${contractCode}`,
      actorId: customerId,
    });

    const [otherBids] = await conn.query(
      `SELECT b.id, b.status, b.vendor_id, v.user_id AS vendor_user_id
       FROM bids b
       JOIN vendors v ON b.vendor_id = v.id
       WHERE b.requirement_id = ? AND b.id != ? AND b.status != 'withdrawn'
       FOR UPDATE`,
      [bid.req_id, bid.id]
    );

    const losersToNotify = [];
    for (const ob of otherBids) {
      if (ob.status !== 'lost') {
        await conn.query("UPDATE bids SET status = 'lost', updated_at = NOW() WHERE id = ?", [ob.id]);
        await addBidHistory(conn, {
          bidId: ob.id,
          fromStatus: ob.status,
          toStatus: 'lost',
          remarks: `AMC requirement finalized with another vendor (${contractCode})`,
          actorId: customerId,
        });
        if (['pending_verification', 'verified', 'shortlisted'].includes(ob.status)) {
          losersToNotify.push(ob);
        }
      }
    }

    await conn.query('DELETE FROM shortlists WHERE requirement_id = ?', [bid.req_id]);
    await conn.query(
      `UPDATE requirements
       SET status = 'finalized',
           bidding_deadline = LEAST(COALESCE(bidding_deadline, NOW()), NOW()),
           updated_at = NOW()
       WHERE id = ?`,
      [bid.req_id]
    );
    await conn.query(
      `INSERT INTO requirement_status_history (requirement_id, from_status, to_status, title, description, actor_id)
       VALUES (?, ?, 'finalized', 'AMC Vendor Finalized', ?, ?)`,
      [bid.req_id, bid.req_status, `AMC ${contractCode} created with ${bid.vendor_company_name}.`, customerId]
    );

    return {
      type: 'amc',
      subscriptionId,
      contractCode,
      requirementId: bid.req_id,
      requirementCode: bid.requirement_code,
      bidId: bid.id,
      siteName,
      monthlyPrice,
      durationMonths: termMonths,
      totalCost,
      totalVisits,
      startsOn: startsStr,
      endsOn: endsStr,
      status: subStatus,
      payment: payRes,
      vendor: {
        id: bid.vendor_id,
        userId: bid.vendor_user_id,
        companyName: bid.vendor_company_name,
      },
      losersToNotify,
    };
  });

  await safeNotify(() =>
    notify({
      userId: result.vendor.userId,
      templateKey: 'amc.assigned',
      channels: ['in_app'],
      substitutions: { contractCode: result.contractCode, siteName: result.siteName },
      data: { subscriptionId: result.subscriptionId, contractCode: result.contractCode },
    })
  );

  for (const loser of result.losersToNotify) {
    await safeNotify(() =>
      notify({
        userId: loser.vendor_user_id,
        templateKey: 'project.finalized_loser',
        channels: ['in_app'],
        substitutions: { projectCode: result.contractCode, title: result.siteName },
        data: { requirementId: result.requirementId, bidId: loser.id },
      })
    );
  }

  await safeNotify(() =>
    notify({
      userId: customerId,
      templateKey: 'amc.created',
      channels: ['in_app', 'sms'],
      substitutions: {
        contractCode: result.contractCode,
        vendorName: result.vendor.companyName,
        visits: String(result.totalVisits),
        totalCost: String(result.totalCost),
      },
      data: { subscriptionId: result.subscriptionId, contractCode: result.contractCode },
    })
  );

  return {
    type: 'amc',
    subscriptionId: result.subscriptionId,
    contractCode: result.contractCode,
    requirementId: result.requirementId,
    requirementCode: result.requirementCode,
    bidId: result.bidId,
    siteName: result.siteName,
    monthlyPrice: result.monthlyPrice,
    durationMonths: result.durationMonths,
    totalCost: result.totalCost,
    totalVisits: result.totalVisits,
    startsOn: result.startsOn,
    endsOn: result.endsOn,
    status: result.status,
    payment: result.payment,
    vendor: {
      id: result.vendor.id,
      companyName: result.vendor.companyName,
    },
  };
}

export async function finalizeBid(customerId, bidId, options = {}) {
  const bidTypeRow = await queryOne(
    `SELECT r.type AS req_type FROM bids b JOIN requirements r ON b.requirement_id = r.id WHERE b.id = ? AND r.deleted_at IS NULL`,
    [bidId]
  );
  if (bidTypeRow?.req_type === 'om') {
    return finalizeAmcBid(customerId, bidId, options);
  }

  const { platform_fee_per_kw: rawRate = 0 } = await getFeeSettings(['platform_fee_per_kw']);
  const ratePerKw = Number(rawRate || 0);

  let generatedPdfPath = null;

  try {
    const result = await withTransaction(async (conn) => {
      const [[bid]] = await conn.query(
        `SELECT b.*,
                r.id AS req_id, r.customer_id, r.requirement_code, r.type AS req_type, r.title AS req_title,
                r.property_type, r.capacity_kw, r.system_type, r.status AS req_status,
                r.bidding_deadline, r.city AS req_city, r.state AS req_state,
                r.location_text AS req_location_text, r.pincode AS req_pincode,
                r.solution_types AS req_solution_types, r.includes_battery,
                v.user_id AS vendor_user_id, v.company_name AS vendor_company_name,
                v.city AS vendor_city, v.state AS vendor_state, v.gst_number AS vendor_gst,
                v.business_email AS vendor_email,
                vu.phone AS vendor_phone,
                cu.full_name AS customer_name, cu.phone AS customer_phone, cu.email AS customer_email
         FROM bids b
         JOIN requirements r ON b.requirement_id = r.id
         JOIN vendors v ON b.vendor_id = v.id
         JOIN users vu ON v.user_id = vu.id
         JOIN users cu ON r.customer_id = cu.id
         WHERE b.id = ? AND r.deleted_at IS NULL
         FOR UPDATE`,
        [bidId]
      );

      if (!bid) throw notFound('Bid not found');
      if (bid.customer_id !== customerId) throw forbidden('You do not have access to this bid');

      if (!['verified', 'shortlisted'].includes(bid.status)) {
        throw badRequest(`Bid must be live (verified or shortlisted) to finalize (current status: "${bid.status}")`);
      }

      if (!['approved', 'open_for_bidding', 'bidding', 'bidding_closed'].includes(bid.req_status)) {
        throw badRequest(`Requirement is not open for bidding (current status: "${bid.req_status}")`);
      }

      const [[existingProject]] = await conn.query(
        'SELECT id, project_code FROM projects WHERE requirement_id = ? FOR UPDATE',
        [bid.req_id]
      );
      if (existingProject) {
        throw conflict(`Requirement already finalized as project ${existingProject.project_code}`);
      }

      const [[unlockRow]] = await conn.query(
        'SELECT id FROM bid_unlocks WHERE requirement_id = ? AND customer_id = ? LIMIT 1',
        [bid.req_id, customerId]
      );
      const [[lowestRow]] = await conn.query(
        `SELECT id FROM bids
         WHERE requirement_id = ? AND status IN ('verified', 'shortlisted', 'won')
         ORDER BY total_price ASC, submitted_at ASC, id ASC
         LIMIT 1`,
        [bid.req_id]
      );
      if (!unlockRow && lowestRow?.id !== bid.id) {
        throw forbidden('Please unlock all bids before finalizing a masked proposal');
      }

      const projectCode = await nextProjectCode(conn);
      const capacityKw = bid.capacity_kw !== null && bid.capacity_kw !== undefined ? Number(bid.capacity_kw) : 0;
      const totalAmount = Number(bid.total_price);
      const feeAmount = platformFee(ratePerKw, capacityKw);

      const timelineDays = bid.install_timeline_days
        ? Number(bid.install_timeline_days)
        : bid.install_weeks
          ? Number(bid.install_weeks) * 7
          : null;
      const expectedCompletionAt =
        timelineDays && timelineDays > 0 ? new Date(Date.now() + timelineDays * 24 * 60 * 60 * 1000) : null;

      const specsSnapshot = {
        panelBrand: bid.panel_brand || null,
        inverterBrand: bid.inverter_brand || null,
        cableBrand: bid.cable_brand || null,
        batteryBrand: bid.battery_oem || null,
        warrantyYears: bid.warranty_years !== null ? Number(bid.warranty_years) : null,
        warrantyDetails: safeJsonParse(bid.warranty_details, null),
        installWeeks: bid.install_weeks !== null ? Number(bid.install_weeks) : null,
        installTimelineDays: timelineDays,
        emiAvailable: Boolean(bid.emi_available),
        financingAssist: Boolean(bid.financing_assist),
        specs: safeJsonParse(bid.specs, null),
        monthlyPrice: bid.monthly_price !== null ? Number(bid.monthly_price) : null,
        amcMonths: bid.amc_months !== null ? Number(bid.amc_months) : null,
        amcVisits: bid.amc_visits !== null ? Number(bid.amc_visits) : null,
        amcCoverage: safeJsonParse(bid.amc_coverage, []),
        notes: bid.notes || null,
      };

      const [projIns] = await conn.query(
        `INSERT INTO projects (
          project_code, requirement_id, bid_id, customer_id, vendor_id, type, title,
          property_type, capacity_kw, total_amount, platform_fee, system_type,
          panel_brand, inverter_brand, cable_brand, battery_oem,
          warranty_years, install_weeks, install_timeline_days,
          status, progress_pct, expected_completion_at, bid_specs_snapshot, finalized_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_start', 0, ?, ?, NOW())`,
        [
          projectCode,
          bid.req_id,
          bid.id,
          customerId,
          bid.vendor_id,
          bid.req_type,
          bid.req_title,
          bid.property_type,
          bid.capacity_kw,
          totalAmount,
          feeAmount,
          bid.system_type || null,
          bid.panel_brand || null,
          bid.inverter_brand || null,
          bid.cable_brand || null,
          bid.battery_oem || null,
          bid.warranty_years ?? null,
          bid.install_weeks ?? null,
          timelineDays,
          expectedCompletionAt,
          JSON.stringify(specsSnapshot),
        ]
      );
      const projectId = projIns.insertId;

      await conn.query(
        `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
         VALUES (?, NULL, 'awaiting_start', ?, ?)`,
        [projectId, `Project finalized from bid #${bid.id}`, customerId]
      );

      await conn.query(
        `INSERT IGNORE INTO chat_threads (project_id, requirement_id, bid_id, customer_id, vendor_id)
         VALUES (?, ?, ?, ?, ?)`,
        [projectId, bid.req_id, bid.id, customerId, bid.vendor_id]
      );

      await conn.query(
        `INSERT INTO platform_fee_ledger (project_id, project_code, entry_type, rate_per_kw, capacity_kw, amount, note)
         VALUES (?, ?, 'fee_due', ?, ?, ?, ?)`,
        [projectId, projectCode, ratePerKw, capacityKw, feeAmount, 'Platform fee recorded on project finalization']
      );

      const milestoneDefs = await resolveMilestoneItems(conn, {
        propertyType: bid.property_type,
        capacityKw,
        totalAmount,
        bidPaymentTerms: bid.payment_terms,
      });

      const createdMilestones = [];
      for (const m of milestoneDefs) {
        const msStatus = m.seq === 1 ? 'due' : 'upcoming';
        const [msIns] = await conn.query(
          `INSERT INTO project_milestones (project_id, seq, title, description, percent, amount, is_final, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [projectId, m.seq, m.title, m.description, m.percent, m.amount, m.isFinal ? 1 : 0, msStatus]
        );
        const milestoneId = msIns.insertId;

        await conn.query(
          `INSERT INTO payment_schedules (project_id, milestone_id, seq, title, percent, amount, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [projectId, milestoneId, m.seq, m.title, m.percent, m.amount, msStatus]
        );

        createdMilestones.push({
          id: milestoneId,
          seq: m.seq,
          title: m.title,
          description: m.description,
          percent: m.percent,
          amount: m.amount,
          isFinal: m.isFinal,
          status: msStatus,
        });
      }

      const pdfInfo = await generateAgreementPdf({
        projectCode,
        version: 1,
        title: bid.req_title,
        propertyType: bid.property_type,
        systemType: bid.system_type,
        capacityKw: capacityKw || null,
        totalAmount,
        platformFee: feeAmount,
        customer: {
          fullName: bid.customer_name,
          phone: bid.customer_phone,
          email: bid.customer_email,
          city: bid.req_city,
          state: bid.req_state,
          pincode: bid.req_pincode,
        },
        vendor: {
          companyName: bid.vendor_company_name,
          gstNumber: bid.vendor_gst,
          businessEmail: bid.vendor_email,
          phone: bid.vendor_phone,
          city: bid.vendor_city,
          state: bid.vendor_state,
        },
        bid: specsSnapshot,
        milestones: createdMilestones,
        finalizedAt: new Date(),
      });
      generatedPdfPath = pdfInfo.fullPath;

      const termsSnapshot = {
        projectCode,
        requirementCode: bid.requirement_code,
        bidId: bid.id,
        vendorId: bid.vendor_id,
        vendorName: bid.vendor_company_name,
        totalAmount,
        platformFee: feeAmount,
        specs: specsSnapshot,
        milestones: createdMilestones,
      };

      await conn.query(
        `INSERT INTO project_agreements (project_id, version, terms_snapshot, file_path, accepted_by_customer_at)
         VALUES (?, 1, ?, ?, NOW())`,
        [projectId, JSON.stringify(termsSnapshot), pdfInfo.filePath]
      );

      await conn.query(
        `INSERT INTO project_documents (project_id, doc_type, title, file_path, original_name, mime_type, uploaded_by)
         VALUES (?, 'agreement', 'Project Agreement v1', ?, ?, 'application/pdf', ?)`,
        [projectId, pdfInfo.filePath, pdfInfo.originalName, customerId]
      );

      // Update winning bid
      await conn.query("UPDATE bids SET status = 'won', updated_at = NOW() WHERE id = ?", [bid.id]);
      await addBidHistory(conn, {
        bidId: bid.id,
        fromStatus: bid.status,
        toStatus: 'won',
        remarks: `Won project ${projectCode}`,
        actorId: customerId,
      });

      // Mark other bids lost & collect losers to notify
      const [otherBids] = await conn.query(
        `SELECT b.id, b.status, b.vendor_id, v.user_id AS vendor_user_id
         FROM bids b
         JOIN vendors v ON b.vendor_id = v.id
         WHERE b.requirement_id = ? AND b.id != ? AND b.status != 'withdrawn'
         FOR UPDATE`,
        [bid.req_id, bid.id]
      );

      const losersToNotify = [];
      for (const ob of otherBids) {
        if (ob.status !== 'lost') {
          await conn.query("UPDATE bids SET status = 'lost', updated_at = NOW() WHERE id = ?", [ob.id]);
          await addBidHistory(conn, {
            bidId: ob.id,
            fromStatus: ob.status,
            toStatus: 'lost',
            remarks: `Requirement finalized with another vendor (${projectCode})`,
            actorId: customerId,
          });
          if (['pending_verification', 'verified', 'shortlisted'].includes(ob.status)) {
            losersToNotify.push(ob);
          }
        }
      }

      await conn.query('DELETE FROM shortlists WHERE requirement_id = ?', [bid.req_id]);

      // Close bidding & mark requirement finalized
      await conn.query(
        `UPDATE requirements
         SET status = 'finalized',
             bidding_deadline = LEAST(COALESCE(bidding_deadline, NOW()), NOW()),
             updated_at = NOW()
         WHERE id = ?`,
        [bid.req_id]
      );

      await conn.query(
        `INSERT INTO requirement_status_history (requirement_id, from_status, to_status, title, description, actor_id)
         VALUES (?, ?, 'finalized', 'Vendor Finalized', ?, ?)`,
        [bid.req_id, bid.req_status, `Project ${projectCode} created with ${bid.vendor_company_name}.`, customerId]
      );

      return {
        projectId,
        projectCode,
        requirementId: bid.req_id,
        requirementCode: bid.requirement_code,
        bidId: bid.id,
        title: bid.req_title,
        propertyType: bid.property_type,
        capacityKw: capacityKw || null,
        totalAmount,
        platformFee: feeAmount,
        status: 'awaiting_start',
        expectedCompletionAt,
        vendor: {
          id: bid.vendor_id,
          userId: bid.vendor_user_id,
          companyName: bid.vendor_company_name,
        },
        agreement: {
          version: 1,
          filePath: pdfInfo.filePath,
          originalName: pdfInfo.originalName,
        },
        milestones: createdMilestones,
        losersToNotify,
      };
    });

    // Send notifications outside transaction
    await safeNotify(() =>
      notify({
        userId: result.vendor.userId,
        templateKey: 'project.finalized_winner',
        channels: ['in_app', 'sms'],
        substitutions: {
          projectCode: result.projectCode,
          title: result.title,
        },
        data: {
          projectId: result.projectId,
          projectCode: result.projectCode,
          requirementId: result.requirementId,
          bidId: result.bidId,
        },
      })
    );

    for (const loser of result.losersToNotify) {
      await safeNotify(() =>
        notify({
          userId: loser.vendor_user_id,
          templateKey: 'project.finalized_loser',
          channels: ['in_app', 'sms'],
          substitutions: {
            projectCode: result.projectCode,
            title: result.title,
          },
          data: {
            requirementId: result.requirementId,
            bidId: loser.id,
          },
        })
      );
    }

    await safeNotify(() =>
      notify({
        userId: customerId,
        templateKey: 'project.finalized_customer',
        channels: ['in_app', 'sms'],
        substitutions: {
          projectCode: result.projectCode,
          title: result.title,
          vendorName: result.vendor.companyName,
        },
        data: {
          projectId: result.projectId,
          projectCode: result.projectCode,
          requirementId: result.requirementId,
        },
      })
    );

    return {
      projectId: result.projectId,
      projectCode: result.projectCode,
      requirementId: result.requirementId,
      requirementCode: result.requirementCode,
      bidId: result.bidId,
      title: result.title,
      propertyType: result.propertyType,
      capacityKw: result.capacityKw,
      totalAmount: result.totalAmount,
      platformFee: result.platformFee,
      status: result.status,
      expectedCompletionAt: result.expectedCompletionAt,
      vendor: {
        id: result.vendor.id,
        companyName: result.vendor.companyName,
      },
      agreement: result.agreement,
      milestones: result.milestones,
    };
  } catch (err) {
    if (generatedPdfPath && fs.existsSync(generatedPdfPath)) {
      try {
        fs.unlinkSync(generatedPdfPath);
      } catch {
        // ignore cleanup error
      }
    }
    throw err;
  }
}

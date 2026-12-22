import fs from 'node:fs';
import path from 'node:path';
import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, forbidden } from '../../utils/response.js';
import { getSettings as getFeeSettings, platformFee } from '../../utils/feeCalc.js';
import { generateAgreementPdf } from '../../utils/agreementPdf.js';
import { getFilePath, fileExists } from '../../services/files.js';
import { relPath, UPLOAD_ROOT } from '../../middlewares/upload.js';
import { notify } from '../../services/notify.js';
import { resolveMilestoneItems } from './milestones.js';

const VALID_REASSIGN_REASONS = ['vendor_cancelled', 'no_response', 'failed', 'admin_decision'];

const DELAYED_SQL_CONDITION = `p.status NOT IN ('completed', 'cancelled') AND (
  (p.expected_completion_at IS NOT NULL AND p.expected_completion_at < NOW())
  OR EXISTS (SELECT 1 FROM payment_schedules ps WHERE ps.project_id = p.id AND (ps.status = 'overdue' OR (ps.due_on IS NOT NULL AND ps.due_on < CURDATE() AND ps.status != 'paid')))
  OR EXISTS (SELECT 1 FROM project_milestones pm WHERE pm.project_id = p.id AND pm.due_on IS NOT NULL AND pm.due_on < CURDATE() AND pm.status NOT IN ('paid', 'verified', 'completed'))
)`;

function safeJsonParse(val, fallback = null) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error('[projects.notify]', err.message);
  }
}

function computeDelayed(row) {
  if (['completed', 'cancelled'].includes(row.status)) {
    return { isDelayed: false, delayDays: 0 };
  }
  const hasOverdueSchedule = Number(row.overdue_schedules_count || 0) > 0;
  const hasOverdueMilestone = Number(row.overdue_milestones_count || 0) > 0;
  const expMs = row.expected_completion_at ? new Date(row.expected_completion_at).getTime() : null;
  const overdueMs = row.earliest_overdue_at ? new Date(row.earliest_overdue_at).getTime() : null;
  const pastExpected = Boolean(expMs && expMs < Date.now());
  const earliestLateMs = [expMs && expMs < Date.now() ? expMs : null, overdueMs && overdueMs < Date.now() ? overdueMs : null]
    .filter(Boolean)
    .sort((a, b) => a - b)[0];
  const delayDays = earliestLateMs ? Math.max(1, Math.floor((Date.now() - earliestLateMs) / 86400000)) : 0;
  return {
    isDelayed: pastExpected || hasOverdueSchedule || hasOverdueMilestone,
    delayDays,
  };
}

function projectWhereByCodeOrId(codeOrId, alias = 'p') {
  const s = String(codeOrId).trim();
  if (/^\d+$/.test(s)) {
    return { clause: `(${alias}.project_code = ? OR ${alias}.id = ?)`, params: [s, Number(s)] };
  }
  return { clause: `${alias}.project_code = ?`, params: [s] };
}

function formatProjectSummary(row) {
  const { isDelayed, delayDays } = computeDelayed(row);
  const specsSnapshot = safeJsonParse(row.bid_specs_snapshot, null);
  return {
    id: row.id,
    projectCode: row.project_code,
    requirementId: row.requirement_id,
    requirementCode: row.requirement_code || null,
    bidId: row.bid_id,
    type: row.type,
    title: row.title,
    propertyType: row.property_type,
    capacityKw: row.capacity_kw !== null ? Number(row.capacity_kw) : null,
    totalAmount: Number(row.total_amount),
    platformFee: Number(row.platform_fee || 0),
    systemType: row.system_type || null,
    panelBrand: row.panel_brand || specsSnapshot?.panelBrand || null,
    inverterBrand: row.inverter_brand || specsSnapshot?.inverterBrand || null,
    cableBrand: row.cable_brand || specsSnapshot?.cableBrand || null,
    batteryBrand: row.battery_oem || specsSnapshot?.batteryBrand || null,
    warrantyYears: row.warranty_years !== null ? Number(row.warranty_years) : specsSnapshot?.warrantyYears ?? null,
    installWeeks: row.install_weeks !== null ? Number(row.install_weeks) : specsSnapshot?.installWeeks ?? null,
    installTimelineDays:
      row.install_timeline_days !== null ? Number(row.install_timeline_days) : specsSnapshot?.installTimelineDays ?? null,
    status: row.status,
    progressPct: Number(row.progress_pct || 0),
    isDelayed,
    delayDays,
    scheduledStart: row.scheduled_start,
    expectedCompletionAt: row.expected_completion_at,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    finalizedAt: row.finalized_at,
    createdAt: row.created_at,
    city: row.req_city || null,
    state: row.req_state || null,
    locationText: row.req_location_text || null,
    reassignmentCount: Number(row.reassignment_count || 0),
    vendor: {
      id: row.vendor_id,
      companyName: row.vendor_company_name,
      initials: row.vendor_initials || (row.vendor_company_name ? row.vendor_company_name.slice(0, 2).toUpperCase() : 'ZB'),
      city: row.vendor_city || null,
      state: row.vendor_state || null,
      rating: row.vendor_rating !== undefined ? Number(row.vendor_rating || 0) : 0,
      reviewsCount: row.vendor_reviews_count !== undefined ? Number(row.vendor_reviews_count || 0) : 0,
    },
    customer: {
      id: row.customer_id,
      fullName: row.customer_name || null,
      phone: row.customer_phone || null,
      email: row.customer_email || null,
    },
    agreement: row.agreement_file_path
      ? {
          version: Number(row.agreement_version || 1),
          filePath: row.agreement_file_path,
          acceptedByCustomerAt: row.agreement_customer_accepted_at || null,
          acceptedByVendorAt: row.agreement_vendor_accepted_at || null,
        }
      : null,
  };
}

async function buildFullProjectDetail(projectRow) {
  const projectId = projectRow.id;

  const [milestones, schedules, agreements, documents, updates, history, reassignments, feeLedger, payments, chatThread, dlpRecord, reviewRow] =
    await Promise.all([
      query('SELECT * FROM project_milestones WHERE project_id = ? ORDER BY seq ASC', [projectId]),
      query('SELECT * FROM payment_schedules WHERE project_id = ? ORDER BY seq ASC', [projectId]),
      query('SELECT * FROM project_agreements WHERE project_id = ? ORDER BY version DESC', [projectId]),
      query(
        `SELECT pd.*, u.full_name AS uploader_name
         FROM project_documents pd
         LEFT JOIN users u ON pd.uploaded_by = u.id
         WHERE pd.project_id = ?
         ORDER BY pd.created_at DESC, pd.id DESC`,
        [projectId]
      ),
      query(
        `SELECT pu.*, u.full_name AS author_name
         FROM project_updates pu
         LEFT JOIN users u ON pu.author_id = u.id
         WHERE pu.project_id = ?
         ORDER BY pu.created_at DESC, pu.id DESC`,
        [projectId]
      ),
      query(
        `SELECT h.*, u.full_name AS actor_name, u.email AS actor_email
         FROM project_status_history h
         LEFT JOIN users u ON h.actor_id = u.id
         WHERE h.project_id = ?
         ORDER BY h.created_at DESC, h.id DESC`,
        [projectId]
      ),
      query(
        `SELECT vr.*,
                fv.company_name AS from_vendor_name,
                tv.company_name AS to_vendor_name,
                u.full_name AS actor_name, u.email AS actor_email
         FROM vendor_reassignments vr
         LEFT JOIN vendors fv ON vr.from_vendor_id = fv.id
         LEFT JOIN vendors tv ON vr.to_vendor_id = tv.id
         LEFT JOIN users u ON vr.actor_id = u.id
         WHERE vr.project_id = ?
         ORDER BY vr.created_at DESC, vr.id DESC`,
        [projectId]
      ),
      query('SELECT * FROM platform_fee_ledger WHERE project_id = ? ORDER BY created_at DESC, id DESC', [projectId]),
      query(
        `SELECT pay.id, pay.fee_type, pay.schedule_id, pay.amount, pay.gst_amount, pay.method, pay.status,
                pay.gateway_provider, pay.gateway_payment_id, pay.verified_at, pay.reject_reason, pay.created_at,
                pp.utr_reference, pp.file_path AS proof_file_path
         FROM payments pay
         LEFT JOIN payment_proofs pp ON pp.payment_id = pay.id
         WHERE pay.project_id = ?
         ORDER BY pay.created_at DESC, pay.id DESC`,
        [projectId]
      ),
      queryOne('SELECT id FROM chat_threads WHERE project_id = ? LIMIT 1', [projectId]),
      queryOne('SELECT * FROM dlp_records WHERE project_id = ? LIMIT 1', [projectId]),
      queryOne('SELECT * FROM reviews WHERE project_id = ? LIMIT 1', [projectId]),
    ]);

  const mapDoc = (d) => ({
    id: d.id,
    updateId: d.update_id || null,
    milestoneId: d.milestone_id || null,
    docType: d.doc_type,
    title: d.title,
    filePath: d.file_path,
    originalName: d.original_name,
    mimeType: d.mime_type,
    sizeBytes: d.size_bytes !== null && d.size_bytes !== undefined ? Number(d.size_bytes) : null,
    uploadedBy: d.uploaded_by,
    uploaderName: d.uploader_name || null,
    createdAt: d.created_at,
  });

  const mappedDocs = documents.map(mapDoc);
  const docsByUpdate = {};
  const docsByMilestone = {};
  for (const d of mappedDocs) {
    if (d.updateId) {
      if (!docsByUpdate[d.updateId]) docsByUpdate[d.updateId] = [];
      docsByUpdate[d.updateId].push(d);
    }
    if (d.milestoneId) {
      if (!docsByMilestone[d.milestoneId]) docsByMilestone[d.milestoneId] = [];
      docsByMilestone[d.milestoneId].push(d);
    }
  }

  const latestAgreement = agreements[0] || null;
  const base = formatProjectSummary({
    ...projectRow,
    agreement_version: latestAgreement?.version,
    agreement_file_path: latestAgreement?.file_path,
    agreement_customer_accepted_at: latestAgreement?.accepted_by_customer_at,
    agreement_vendor_accepted_at: latestAgreement?.accepted_by_vendor_at,
  });

  let reviewDetail = null;
  if (reviewRow) {
    const [revPhotos, revReply] = await Promise.all([
      query('SELECT id, file_path FROM review_photos WHERE review_id = ? ORDER BY id ASC', [reviewRow.id]),
      queryOne('SELECT id, reply, created_at FROM review_replies WHERE review_id = ? LIMIT 1', [reviewRow.id]),
    ]);
    reviewDetail = {
      id: reviewRow.id,
      overall: Number(reviewRow.rating_overall),
      vendorRating: reviewRow.rating_vendor !== null ? Number(reviewRow.rating_vendor) : Number(reviewRow.rating_overall),
      installationQuality: reviewRow.rating_quality !== null ? Number(reviewRow.rating_quality) : null,
      professionalism: reviewRow.rating_professionalism !== null ? Number(reviewRow.rating_professionalism) : null,
      timeline: reviewRow.rating_timeline !== null ? Number(reviewRow.rating_timeline) : null,
      platformRating: reviewRow.rating_platform !== null ? Number(reviewRow.rating_platform) : null,
      comment: reviewRow.feedback || '',
      editableUntil: reviewRow.editable_until,
      canEdit: Boolean(reviewRow.editable_until && new Date(reviewRow.editable_until) >= new Date()),
      photos: revPhotos.map((p) => ({ id: p.id, filePath: p.file_path })),
      reply: revReply ? { id: revReply.id, reply: revReply.reply, createdAt: revReply.created_at } : null,
      createdAt: reviewRow.created_at,
    };
  }

  return {
    ...base,
    completionRequestedAt: projectRow.completion_requested_at || null,
    completionNote: projectRow.completion_note || null,
    otpWithheldReason: projectRow.otp_withheld_reason || null,
    otpWithheldAt: projectRow.otp_withheld_at || null,
    dlp: dlpRecord
      ? {
          id: dlpRecord.id,
          startsOn: dlpRecord.starts_on,
          endsOn: dlpRecord.ends_on,
          status: dlpRecord.status,
          daysRemaining: Math.max(
            0,
            Math.ceil((new Date(dlpRecord.ends_on).getTime() - Date.now()) / 86400000)
          ),
        }
      : null,
    review: reviewDetail,
    chatThreadId: chatThread?.id || null,
    specsSnapshot: safeJsonParse(projectRow.bid_specs_snapshot, null),
    vendor: {
      ...base.vendor,
      userId: projectRow.vendor_user_id,
      gstNumber: projectRow.vendor_gst || null,
      businessEmail: projectRow.vendor_email || null,
      phone: projectRow.vendor_phone || null,
    },
    milestones: milestones.map((m) => ({
      id: m.id,
      seq: m.seq,
      title: m.title,
      description: m.description,
      percent: Number(m.percent),
      amount: Number(m.amount),
      isFinal: Boolean(m.is_final),
      status: m.status,
      dueOn: m.due_on,
      completedAt: m.completed_at,
      proofs: docsByMilestone[m.id] || [],
    })),
    paymentSchedules: schedules.map((s) => ({
      id: s.id,
      milestoneId: s.milestone_id,
      seq: s.seq,
      title: s.title,
      percent: Number(s.percent),
      amount: Number(s.amount),
      dueOn: s.due_on,
      status: s.status,
    })),
    payments: payments.map((p) => ({
      id: p.id,
      feeType: p.fee_type,
      scheduleId: p.schedule_id,
      amount: Number(p.amount),
      gstAmount: Number(p.gst_amount || 0),
      method: p.method,
      status: p.status,
      gatewayProvider: p.gateway_provider,
      gatewayPaymentId: p.gateway_payment_id,
      utrReference: p.utr_reference || null,
      proofFilePath: p.proof_file_path || null,
      verifiedAt: p.verified_at,
      rejectReason: p.reject_reason || null,
      createdAt: p.created_at,
    })),
    agreements: agreements.map((a) => ({
      id: a.id,
      version: a.version,
      filePath: a.file_path,
      termsSnapshot: safeJsonParse(a.terms_snapshot, null),
      acceptedByCustomerAt: a.accepted_by_customer_at,
      acceptedByVendorAt: a.accepted_by_vendor_at,
      createdAt: a.created_at,
    })),
    updates: updates.map((u) => ({
      id: u.id,
      title: u.title,
      description: u.description,
      progressPct: u.progress_pct !== null && u.progress_pct !== undefined ? Number(u.progress_pct) : null,
      authorId: u.author_id,
      authorName: u.author_name || 'Vendor',
      photos: docsByUpdate[u.id] || [],
      createdAt: u.created_at,
    })),
    documents: mappedDocs,
    statusHistory: history.map((h) => ({
      id: h.id,
      fromStatus: h.from_status,
      toStatus: h.to_status,
      remarks: h.remarks,
      actorId: h.actor_id,
      actorName: h.actor_name || h.actor_email || 'System',
      createdAt: h.created_at,
    })),
    reassignmentHistory: reassignments.map((vr) => ({
      id: vr.id,
      fromVendorId: vr.from_vendor_id,
      fromVendorName: vr.from_vendor_name,
      toVendorId: vr.to_vendor_id,
      toVendorName: vr.to_vendor_name,
      fromBidId: vr.from_bid_id,
      toBidId: vr.to_bid_id,
      reason: vr.reason,
      mode: vr.mode,
      remarks: vr.remarks,
      actorId: vr.actor_id,
      actorName: vr.actor_name || vr.actor_email || 'System',
      createdAt: vr.created_at,
    })),
    feeLedger: feeLedger.map((f) => ({
      id: f.id,
      entryType: f.entry_type,
      ratePerKw: Number(f.rate_per_kw),
      capacityKw: Number(f.capacity_kw),
      amount: Number(f.amount),
      note: f.note,
      createdAt: f.created_at,
    })),
  };
}

const PROJECT_SELECT_BASE = `
  SELECT p.*,
         r.requirement_code, r.city AS req_city, r.state AS req_state, r.location_text AS req_location_text,
         v.user_id AS vendor_user_id, v.company_name AS vendor_company_name, v.initials AS vendor_initials,
         v.city AS vendor_city, v.state AS vendor_state, v.gst_number AS vendor_gst, v.business_email AS vendor_email,
         v.rating_avg AS vendor_rating, v.rating_count AS vendor_reviews_count,
         vu.phone AS vendor_phone,
         cu.full_name AS customer_name, cu.phone AS customer_phone, cu.email AS customer_email,
         (SELECT pa.file_path FROM project_agreements pa WHERE pa.project_id = p.id ORDER BY pa.version DESC LIMIT 1) AS agreement_file_path,
         (SELECT pa.version FROM project_agreements pa WHERE pa.project_id = p.id ORDER BY pa.version DESC LIMIT 1) AS agreement_version,
         (SELECT pa.accepted_by_customer_at FROM project_agreements pa WHERE pa.project_id = p.id ORDER BY pa.version DESC LIMIT 1) AS agreement_customer_accepted_at,
         (SELECT pa.accepted_by_vendor_at FROM project_agreements pa WHERE pa.project_id = p.id ORDER BY pa.version DESC LIMIT 1) AS agreement_vendor_accepted_at,
         (SELECT COUNT(*) FROM payment_schedules ps WHERE ps.project_id = p.id AND (ps.status = 'overdue' OR (ps.due_on IS NOT NULL AND ps.due_on < CURDATE() AND ps.status != 'paid'))) AS overdue_schedules_count,
         (SELECT COUNT(*) FROM project_milestones pm WHERE pm.project_id = p.id AND pm.due_on IS NOT NULL AND pm.due_on < CURDATE() AND pm.status NOT IN ('paid', 'verified', 'completed')) AS overdue_milestones_count,
         (SELECT MIN(pm.due_on) FROM project_milestones pm WHERE pm.project_id = p.id AND pm.due_on IS NOT NULL AND pm.due_on < CURDATE() AND pm.status NOT IN ('paid', 'verified', 'completed')) AS earliest_overdue_at,
         (SELECT COUNT(*) FROM vendor_reassignments vr WHERE vr.project_id = p.id) AS reassignment_count
  FROM projects p
  JOIN requirements r ON p.requirement_id = r.id
  JOIN vendors v ON p.vendor_id = v.id
  JOIN users vu ON v.user_id = vu.id
  JOIN users cu ON p.customer_id = cu.id
`;

// ============ CUSTOMER & VENDOR QUERIES ============

function applyStatusFilter(whereClause, params, status) {
  if (!status || status === 'all') return whereClause;
  if (status === 'ongoing') {
    return `${whereClause} AND p.status IN ('awaiting_start', 'in_progress', 'completion_requested', 'disputed')`;
  }
  const list = String(status).split(',').map((s) => s.trim()).filter(Boolean);
  if (list.length === 1) {
    params.push(list[0]);
    return `${whereClause} AND p.status = ?`;
  }
  if (list.length > 1) {
    params.push(...list);
    return `${whereClause} AND p.status IN (${list.map(() => '?').join(',')})`;
  }
  return whereClause;
}

export async function listCustomerProjects(customerId, { status, type, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = 'p.customer_id = ?';
  const params = [customerId];

  where = applyStatusFilter(where, params, status);
  if (type) {
    where += ' AND p.type = ?';
    params.push(type);
  }

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM projects p WHERE ${where}`, params);
  const rows = await query(
    `${PROJECT_SELECT_BASE}
     WHERE ${where}
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map(formatProjectSummary),
    total: countRow?.total || 0,
  };
}

export async function getCustomerProjectDetail(customerId, codeOrId) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId);
  const row = await queryOne(`${PROJECT_SELECT_BASE} WHERE ${clause} LIMIT 1`, params);
  if (!row) throw notFound('Project not found');
  if (row.customer_id !== customerId) throw forbidden('You do not have access to this project');
  return buildFullProjectDetail(row);
}

export async function listVendorProjects(vendorId, { status, type, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = 'p.vendor_id = ?';
  const params = [vendorId];

  where = applyStatusFilter(where, params, status);
  if (type) {
    where += ' AND p.type = ?';
    params.push(type);
  }

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM projects p WHERE ${where}`, params);
  const rows = await query(
    `${PROJECT_SELECT_BASE}
     WHERE ${where}
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map(formatProjectSummary),
    total: countRow?.total || 0,
  };
}

export async function getVendorProjectDetail(vendorId, codeOrId) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId);
  const row = await queryOne(`${PROJECT_SELECT_BASE} WHERE ${clause} LIMIT 1`, params);
  if (!row) throw notFound('Project not found');
  if (row.vendor_id !== vendorId) throw forbidden('You do not have access to this project');
  return buildFullProjectDetail(row);
}

async function userHasProjectManagePerm(userId) {
  const hasPerm = await queryOne(
    `SELECT 1 FROM user_roles ur
     JOIN roles r ON ur.role_id = r.id
     JOIN role_permissions rp ON r.id = rp.role_id
     JOIN permissions p ON rp.permission_id = p.id
     WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'projects.manage'
     LIMIT 1`,
    [userId]
  );
  return Boolean(hasPerm);
}

export async function listProjectsForUser(user, filters = {}) {
  if (user.activeRole === 'vendor') {
    const vendor = await queryOne('SELECT id FROM vendors WHERE user_id = ? LIMIT 1', [user.id]);
    if (!vendor) throw forbidden('Vendor profile not found');
    return listVendorProjects(vendor.id, filters);
  }
  if (user.activeRole === 'customer') {
    return listCustomerProjects(user.id, filters);
  }
  if (await userHasProjectManagePerm(user.id)) {
    return adminListProjects(filters);
  }
  return listCustomerProjects(user.id, filters);
}

export async function getProjectDetailForUser(user, codeOrId) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId);
  const row = await queryOne(`${PROJECT_SELECT_BASE} WHERE ${clause} LIMIT 1`, params);
  if (!row) throw notFound('Project not found');

  if (user.activeRole === 'vendor') {
    if (row.vendor_user_id !== user.id) throw forbidden('You do not have access to this project');
    return buildFullProjectDetail(row);
  }
  if (user.activeRole === 'customer') {
    if (row.customer_id !== user.id) throw forbidden('You do not have access to this project');
    return buildFullProjectDetail(row);
  }
  if (await userHasProjectManagePerm(user.id)) {
    return adminGetProjectDetail(codeOrId);
  }
  if (row.customer_id === user.id || row.vendor_user_id === user.id) {
    return buildFullProjectDetail(row);
  }
  throw forbidden('You do not have access to this project');
}

export async function getAuthorizedAgreementFile(user, codeOrId) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId);
  const project = await queryOne(
    `SELECT p.id, p.project_code, p.customer_id, v.user_id AS vendor_user_id
     FROM projects p
     JOIN vendors v ON p.vendor_id = v.id
     WHERE ${clause}
     LIMIT 1`,
    params
  );
  if (!project) throw notFound('Project not found');

  let allowed = project.customer_id === user.id || project.vendor_user_id === user.id;
  if (!allowed) {
    const hasProjPerm = await queryOne(
      `SELECT 1 FROM user_roles ur
       JOIN roles r ON ur.role_id = r.id
       JOIN role_permissions rp ON r.id = rp.role_id
       JOIN permissions p ON rp.permission_id = p.id
       WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'projects.manage'
       LIMIT 1`,
      [user.id]
    );
    allowed = Boolean(hasProjPerm);
  }
  if (!allowed) throw forbidden('You are not authorized to download this agreement');

  const agreement = await queryOne(
    `SELECT * FROM project_agreements WHERE project_id = ? ORDER BY version DESC LIMIT 1`,
    [project.id]
  );
  if (!agreement?.file_path) throw notFound('Agreement PDF not found');

  // Handle agreement path stored as 'agreements/filename.pdf'
  const agreementPath = String(agreement.file_path);
  let fullPath;
  
  if (agreementPath.includes('/') || agreementPath.includes('\\')) {
    // Path already includes folder, construct directly from UPLOAD_ROOT
    fullPath = path.join(UPLOAD_ROOT, agreementPath);
  } else {
    // Legacy format: just filename
    fullPath = getFilePath('agreements', agreementPath);
  }
  
  if (!fileExists(fullPath)) {
    fullPath = await regenerateMissingAgreementPdf(project.id, agreement);
  }

  return {
    fullPath,
    downloadName: `${project.project_code}-agreement-v${agreement.version}.pdf`,
  };
}

async function regenerateMissingAgreementPdf(projectId, agreement) {
  const row = await queryOne(
    `SELECT p.*, r.property_type, r.system_type, r.capacity_kw, r.city AS req_city, r.state AS req_state, r.pincode AS req_pincode,
            cu.full_name AS customer_name, cu.phone AS customer_phone, cu.email AS customer_email,
            v.company_name, v.gst_number, v.business_email, v.city AS vendor_city, v.state AS vendor_state,
            vu.phone AS vendor_phone,
            b.panel_brand, b.inverter_brand, b.cable_brand, b.battery_oem, b.warranty_years, b.install_weeks, b.notes AS bid_notes
     FROM projects p
     LEFT JOIN requirements r ON p.requirement_id = r.id
     LEFT JOIN users cu ON p.customer_id = cu.id
     LEFT JOIN vendors v ON p.vendor_id = v.id
     LEFT JOIN users vu ON v.user_id = vu.id
     LEFT JOIN bids b ON p.bid_id = b.id
     WHERE p.id = ?
     LIMIT 1`,
    [projectId]
  );
  if (!row) throw notFound('Agreement PDF file missing on disk');

  const msRows = await query(
    'SELECT seq, title, description, percent, amount, is_final FROM project_milestones WHERE project_id = ? ORDER BY seq ASC',
    [projectId]
  );

  const pdfInfo = await generateAgreementPdf({
    projectCode: row.project_code,
    version: agreement.version,
    title: row.title,
    propertyType: row.property_type,
    systemType: row.system_type,
    capacityKw: row.capacity_kw !== null ? Number(row.capacity_kw) : null,
    totalAmount: Number(row.total_amount || 0),
    platformFee: Number(row.platform_fee || 0),
    customer: {
      fullName: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email,
      city: row.req_city,
      state: row.req_state,
      pincode: row.req_pincode,
    },
    vendor: {
      companyName: row.company_name,
      gstNumber: row.gst_number,
      businessEmail: row.business_email,
      phone: row.vendor_phone,
      city: row.vendor_city,
      state: row.vendor_state,
    },
    bid: {
      panelBrand: row.panel_brand,
      inverterBrand: row.inverter_brand,
      cableBrand: row.cable_brand,
      batteryOem: row.battery_oem,
      warrantyYears: row.warranty_years,
      installWeeks: row.install_weeks,
      notes: row.bid_notes,
    },
    milestones: msRows.map((m) => ({
      seq: m.seq,
      title: m.title,
      description: m.description,
      percent: Number(m.percent),
      amount: Number(m.amount),
      isFinal: Boolean(m.is_final),
    })),
    finalizedAt: agreement.created_at || new Date(),
  });

  await query('UPDATE project_agreements SET file_path = ? WHERE id = ?', [pdfInfo.filePath, agreement.id]);
  return pdfInfo.fullPath;
}

// ============ ADMIN PROJECTS & REASSIGNMENT ============

export async function adminProjectsSummary() {
  const row = await queryOne(
    `SELECT
       COUNT(*) AS total_count,
       SUM(CASE WHEN p.status = 'awaiting_start' THEN 1 ELSE 0 END) AS awaiting_start_count,
       SUM(CASE WHEN p.status IN ('in_progress', 'completion_requested') THEN 1 ELSE 0 END) AS in_progress_count,
       SUM(CASE WHEN p.status = 'completed' THEN 1 ELSE 0 END) AS completed_count,
       SUM(CASE WHEN p.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
       SUM(CASE WHEN p.status = 'disputed' THEN 1 ELSE 0 END) AS disputed_count,
       SUM(CASE WHEN ${DELAYED_SQL_CONDITION} THEN 1 ELSE 0 END) AS delayed_count,
       SUM(CASE WHEN (p.status IN ('awaiting_start', 'completion_requested') OR EXISTS (
         SELECT 1 FROM project_milestones pm WHERE pm.project_id = p.id AND pm.status = 'due'
       )) THEN 1 ELSE 0 END) AS pending_count
     FROM projects p`
  );

  return {
    totalCount: Number(row?.total_count || 0),
    awaitingStartCount: Number(row?.awaiting_start_count || 0),
    inProgressCount: Number(row?.in_progress_count || 0),
    completedCount: Number(row?.completed_count || 0),
    cancelledCount: Number(row?.cancelled_count || 0),
    disputedCount: Number(row?.disputed_count || 0),
    delayedCount: Number(row?.delayed_count || 0),
    pendingCount: Number(row?.pending_count || 0),
  };
}

export async function adminListProjects({ status, propertyType, type, delayed, pending, search, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  where = applyStatusFilter(where, params, status);
  if (propertyType) {
    where += ' AND p.property_type = ?';
    params.push(propertyType);
  }
  if (type) {
    where += ' AND p.type = ?';
    params.push(type);
  }
  if (delayed === true) {
    where += ` AND (${DELAYED_SQL_CONDITION})`;
  } else if (delayed === false) {
    where += ` AND NOT (${DELAYED_SQL_CONDITION})`;
  }
  if (pending === true) {
    where += ` AND (p.status IN ('awaiting_start', 'completion_requested') OR EXISTS (
      SELECT 1 FROM project_milestones pm WHERE pm.project_id = p.id AND pm.status = 'due'
    ))`;
  } else if (pending === false) {
    where += ` AND NOT (p.status IN ('awaiting_start', 'completion_requested') OR EXISTS (
      SELECT 1 FROM project_milestones pm WHERE pm.project_id = p.id AND pm.status = 'due'
    ))`;
  }
  if (search) {
    const like = `%${search.trim()}%`;
    where += ` AND (
      p.project_code LIKE ? OR p.title LIKE ? OR r.requirement_code LIKE ?
      OR v.company_name LIKE ? OR cu.full_name LIKE ? OR cu.phone LIKE ?
    )`;
    params.push(like, like, like, like, like, like);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total
     FROM projects p
     JOIN requirements r ON p.requirement_id = r.id
     JOIN vendors v ON p.vendor_id = v.id
     JOIN users cu ON p.customer_id = cu.id
     WHERE ${where}`,
    params
  );

  const rows = await query(
    `${PROJECT_SELECT_BASE}
     WHERE ${where}
     ORDER BY p.finalized_at DESC, p.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map(formatProjectSummary),
    total: countRow?.total || 0,
  };
}

export async function adminGetProjectDetail(codeOrId) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId);
  const row = await queryOne(`${PROJECT_SELECT_BASE} WHERE ${clause} LIMIT 1`, params);
  if (!row) throw notFound('Project not found');

  const detail = await buildFullProjectDetail(row);

  const [{ vendor_reassignment_mode: mode = 'manual' }, candidateBids, approvedVendors] = await Promise.all([
    getFeeSettings(['vendor_reassignment_mode']),
    query(
      `SELECT b.id, b.vendor_id, b.status, b.total_price, b.panel_brand, b.inverter_brand, b.cable_brand, b.battery_oem,
              b.warranty_years, b.install_weeks, b.verified_at,
              v.company_name, v.city, v.state, v.rating_avg, v.rating_count,
              COALESCE(vp.ranking_score, 0) AS ranking_score
       FROM bids b
       JOIN vendors v ON b.vendor_id = v.id
       JOIN users u ON v.user_id = u.id
       LEFT JOIN vendor_performance vp ON vp.vendor_id = v.id
       WHERE b.requirement_id = ?
         AND b.vendor_id != ?
         AND b.status IN ('shortlisted', 'verified', 'lost')
         AND b.verified_at IS NOT NULL
         AND v.kyc_status = 'approved'
         AND u.status = 'active'
       ORDER BY FIELD(b.status, 'shortlisted', 'verified', 'lost') ASC,
                b.total_price ASC,
                COALESCE(vp.ranking_score, 0) DESC,
                b.id ASC`,
      [row.requirement_id, row.vendor_id]
    ),
    query(
      `SELECT v.id, v.company_name, v.city, v.state, v.rating_avg
       FROM vendors v
       JOIN users u ON v.user_id = u.id
       WHERE v.kyc_status = 'approved' AND u.status = 'active' AND v.id != ?
       ORDER BY v.rating_avg DESC, v.company_name ASC
       LIMIT 100`,
      [row.vendor_id]
    ),
  ]);

  return {
    ...detail,
    reassignmentMode: String(mode || 'manual'),
    eligibleReplacementBids: candidateBids.map((b) => ({
      id: b.id,
      vendorId: b.vendor_id,
      companyName: b.company_name,
      city: b.city,
      state: b.state,
      rating: Number(b.rating_avg || 0),
      reviewsCount: Number(b.rating_count || 0),
      status: b.status,
      totalPrice: Number(b.total_price),
      panelBrand: b.panel_brand,
      inverterBrand: b.inverter_brand,
      cableBrand: b.cable_brand,
      batteryBrand: b.battery_oem,
      warrantyYears: b.warranty_years !== null ? Number(b.warranty_years) : null,
      installWeeks: b.install_weeks !== null ? Number(b.install_weeks) : null,
    })),
    eligibleReplacementVendors: approvedVendors.map((v) => ({
      id: v.id,
      companyName: v.company_name,
      city: v.city,
      state: v.state,
      rating: Number(v.rating_avg || 0),
    })),
  };
}

export async function adminReassignVendor(codeOrId, adminId, { newBidId, newVendorId, reason, remarks, autoPick } = {}) {
  const { vendor_reassignment_mode: rawMode = 'manual', platform_fee_per_kw: rawRate = 0 } = await getFeeSettings([
    'vendor_reassignment_mode',
    'platform_fee_per_kw',
  ]);
  const configuredMode = String(rawMode || 'manual').toLowerCase() === 'auto' ? 'auto' : 'manual';
  const ratePerKw = Number(rawRate || 0);

  const reasonEnum = VALID_REASSIGN_REASONS.includes(reason) ? reason : 'admin_decision';
  const reasonText =
    VALID_REASSIGN_REASONS.includes(reason)
      ? remarks || reason
      : remarks
        ? `${reason}: ${remarks}`
        : reason;

  let generatedPdfPath = null;

  try {
    const txOut = await withTransaction(async (conn) => {
      const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
      const [[project]] = await conn.query(
        `SELECT p.*, r.requirement_code, r.city AS req_city, r.state AS req_state, r.pincode AS req_pincode,
                cu.full_name AS customer_name, cu.phone AS customer_phone, cu.email AS customer_email,
                ov.user_id AS old_vendor_user_id, ov.company_name AS old_vendor_name
         FROM projects p
         JOIN requirements r ON p.requirement_id = r.id
         JOIN users cu ON p.customer_id = cu.id
         JOIN vendors ov ON p.vendor_id = ov.id
         WHERE ${clause}
         FOR UPDATE`,
        params
      );

      if (!project) throw notFound('Project not found');
      if (['completed', 'cancelled'].includes(project.status)) {
        throw badRequest(`Cannot reassign vendor while project status is "${project.status}"`);
      }

      const oldVendorId = project.vendor_id;
      const oldBidId = project.bid_id;

      let targetBid = null;
      let targetVendor = null;
      let usedMode = 'manual';

      const shouldAutoPick =
        Boolean(autoPick) || (configuredMode === 'auto' && !newBidId && !newVendorId);

      if (shouldAutoPick) {
        usedMode = 'auto';
        const [[nextBest]] = await conn.query(
          `SELECT b.*, v.user_id AS vendor_user_id, v.company_name, v.city AS vendor_city, v.state AS vendor_state,
                  v.gst_number, v.business_email, vu.phone AS vendor_phone
           FROM bids b
           JOIN vendors v ON b.vendor_id = v.id
           JOIN users vu ON v.user_id = vu.id
           LEFT JOIN vendor_performance vp ON vp.vendor_id = v.id
           WHERE b.requirement_id = ?
             AND b.vendor_id != ?
             AND b.vendor_id NOT IN (
               SELECT from_vendor_id FROM vendor_reassignments WHERE project_id = ?
             )
             AND b.status IN ('shortlisted', 'verified', 'lost')
             AND b.verified_at IS NOT NULL
             AND v.kyc_status = 'approved'
             AND vu.status = 'active'
           ORDER BY FIELD(b.status, 'shortlisted', 'verified', 'lost') ASC,
                    b.total_price ASC,
                    COALESCE(vp.ranking_score, 0) DESC,
                    v.rating_avg DESC,
                    b.id ASC
           LIMIT 1
           FOR UPDATE`,
          [project.requirement_id, oldVendorId, project.id]
        );
        if (!nextBest) {
          throw badRequest('No eligible next-best live/shortlisted bid available for automatic reassignment');
        }
        targetBid = nextBest;
        targetVendor = {
          id: nextBest.vendor_id,
          user_id: nextBest.vendor_user_id,
          company_name: nextBest.company_name,
          city: nextBest.vendor_city,
          state: nextBest.vendor_state,
          gst_number: nextBest.gst_number,
          business_email: nextBest.business_email,
          phone: nextBest.vendor_phone,
        };
      } else if (newBidId) {
        const [[pickedBid]] = await conn.query(
          `SELECT b.*, v.user_id AS vendor_user_id, v.company_name, v.city AS vendor_city, v.state AS vendor_state,
                  v.gst_number, v.business_email, v.kyc_status, vu.status AS user_status, vu.phone AS vendor_phone
           FROM bids b
           JOIN vendors v ON b.vendor_id = v.id
           JOIN users vu ON v.user_id = vu.id
           WHERE b.id = ? AND b.requirement_id = ?
           FOR UPDATE`,
          [newBidId, project.requirement_id]
        );
        if (!pickedBid) throw notFound('Selected replacement bid not found for this project requirement');
        if (pickedBid.vendor_id === oldVendorId) {
          throw badRequest('Selected bid belongs to the currently assigned vendor');
        }
        if (['withdrawn', 'rejected'].includes(pickedBid.status)) {
          throw badRequest(`Cannot reassign to a "${pickedBid.status}" bid`);
        }
        if (pickedBid.kyc_status !== 'approved' || pickedBid.user_status !== 'active') {
          throw badRequest('Replacement vendor account is not approved/active');
        }
        targetBid = pickedBid;
        targetVendor = {
          id: pickedBid.vendor_id,
          user_id: pickedBid.vendor_user_id,
          company_name: pickedBid.company_name,
          city: pickedBid.vendor_city,
          state: pickedBid.vendor_state,
          gst_number: pickedBid.gst_number,
          business_email: pickedBid.business_email,
          phone: pickedBid.vendor_phone,
        };
      } else if (newVendorId) {
        if (Number(newVendorId) === oldVendorId) {
          throw badRequest('New vendor must be different from the currently assigned vendor');
        }
        const [[pickedVendor]] = await conn.query(
          `SELECT v.*, vu.status AS user_status, vu.phone AS vendor_phone
           FROM vendors v
           JOIN users vu ON v.user_id = vu.id
           WHERE v.id = ?
           FOR UPDATE`,
          [newVendorId]
        );
        if (!pickedVendor) throw notFound('Replacement vendor not found');
        if (pickedVendor.kyc_status !== 'approved' || pickedVendor.user_status !== 'active') {
          throw badRequest('Replacement vendor must be approved and active');
        }
        targetVendor = {
          id: pickedVendor.id,
          user_id: pickedVendor.user_id,
          company_name: pickedVendor.company_name,
          city: pickedVendor.city,
          state: pickedVendor.state,
          gst_number: pickedVendor.gst_number,
          business_email: pickedVendor.business_email,
          phone: pickedVendor.vendor_phone,
        };

        const [[existingVendorBid]] = await conn.query(
          `SELECT * FROM bids
           WHERE requirement_id = ? AND vendor_id = ? AND status NOT IN ('withdrawn', 'rejected')
           LIMIT 1
           FOR UPDATE`,
          [project.requirement_id, pickedVendor.id]
        );
        if (existingVendorBid) {
          targetBid = existingVendorBid;
        }
      } else {
        throw badRequest(
          'Provide newBidId or newVendorId (or set platform_settings.vendor_reassignment_mode = "auto")'
        );
      }

      // 1. Cancel old vendor's bid
      const [[oldBid]] = await conn.query('SELECT id, status FROM bids WHERE id = ? FOR UPDATE', [oldBidId]);
      if (oldBid && oldBid.status !== 'lost') {
        await conn.query("UPDATE bids SET status = 'lost', updated_at = NOW() WHERE id = ?", [oldBidId]);
        await conn.query(
          `INSERT INTO bid_status_history (bid_id, from_status, to_status, remarks, actor_id)
           VALUES (?, ?, 'lost', ?, ?)`,
          [oldBidId, oldBid.status, `Vendor removed via admin reassignment: ${reasonText}`, adminId]
        );
      }

      // 2. Attach new vendor / bid
      let newTotalAmount = Number(project.total_amount);
      const capacityKw = project.capacity_kw !== null ? Number(project.capacity_kw) : 0;
      const newPlatformFee = platformFee(ratePerKw, capacityKw);
      let newBidSpecs = safeJsonParse(project.bid_specs_snapshot, {});

      if (targetBid) {
        if (targetBid.status !== 'won') {
          await conn.query("UPDATE bids SET status = 'won', updated_at = NOW() WHERE id = ?", [targetBid.id]);
          await conn.query(
            `INSERT INTO bid_status_history (bid_id, from_status, to_status, remarks, actor_id)
             VALUES (?, ?, 'won', ?, ?)`,
            [targetBid.id, targetBid.status, `Assigned to project ${project.project_code} via reassignment`, adminId]
          );
        }

        newTotalAmount = Number(targetBid.total_price);
        const timelineDays = targetBid.install_timeline_days
          ? Number(targetBid.install_timeline_days)
          : targetBid.install_weeks
            ? Number(targetBid.install_weeks) * 7
            : project.install_timeline_days;
        const expectedCompletionAt =
          timelineDays && timelineDays > 0
            ? new Date(Date.now() + timelineDays * 24 * 60 * 60 * 1000)
            : project.expected_completion_at;

        newBidSpecs = {
          panelBrand: targetBid.panel_brand || null,
          inverterBrand: targetBid.inverter_brand || null,
          cableBrand: targetBid.cable_brand || null,
          batteryBrand: targetBid.battery_oem || null,
          warrantyYears: targetBid.warranty_years !== null ? Number(targetBid.warranty_years) : null,
          warrantyDetails: safeJsonParse(targetBid.warranty_details, null),
          installWeeks: targetBid.install_weeks !== null ? Number(targetBid.install_weeks) : null,
          installTimelineDays: timelineDays ?? null,
          emiAvailable: Boolean(targetBid.emi_available),
          financingAssist: Boolean(targetBid.financing_assist),
          specs: safeJsonParse(targetBid.specs, null),
          monthlyPrice: targetBid.monthly_price !== null ? Number(targetBid.monthly_price) : null,
          amcMonths: targetBid.amc_months !== null ? Number(targetBid.amc_months) : null,
          amcVisits: targetBid.amc_visits !== null ? Number(targetBid.amc_visits) : null,
          amcCoverage: safeJsonParse(targetBid.amc_coverage, []),
          notes: targetBid.notes || null,
        };

        await conn.query(
          `UPDATE projects
           SET vendor_id = ?, bid_id = ?, total_amount = ?, platform_fee = ?,
               panel_brand = ?, inverter_brand = ?, cable_brand = ?, battery_oem = ?,
               warranty_years = ?, install_weeks = ?, install_timeline_days = ?,
               expected_completion_at = ?, bid_specs_snapshot = ?, updated_at = NOW()
           WHERE id = ?`,
          [
            targetVendor.id,
            targetBid.id,
            newTotalAmount,
            newPlatformFee,
            targetBid.panel_brand || null,
            targetBid.inverter_brand || null,
            targetBid.cable_brand || null,
            targetBid.battery_oem || null,
            targetBid.warranty_years ?? null,
            targetBid.install_weeks ?? null,
            timelineDays ?? null,
            expectedCompletionAt,
            JSON.stringify(newBidSpecs),
            project.id,
          ]
        );

        // If no verified payments exist yet, refresh milestone/payment schedule amounts for the new bid
        const [[paidCount]] = await conn.query(
          `SELECT COUNT(*) AS cnt FROM payments WHERE project_id = ? AND status = 'verified'`,
          [project.id]
        );
        if (Number(paidCount?.cnt || 0) === 0) {
          const milestoneDefs = await resolveMilestoneItems(conn, {
            propertyType: project.property_type,
            capacityKw,
            totalAmount: newTotalAmount,
            bidPaymentTerms: targetBid.payment_terms,
          });
          await conn.query('DELETE FROM payment_schedules WHERE project_id = ?', [project.id]);
          await conn.query('DELETE FROM project_milestones WHERE project_id = ?', [project.id]);
          for (const m of milestoneDefs) {
            const msStatus = m.seq === 1 ? 'due' : 'upcoming';
            const [msIns] = await conn.query(
              `INSERT INTO project_milestones (project_id, seq, title, description, percent, amount, is_final, status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              [project.id, m.seq, m.title, m.description, m.percent, m.amount, m.isFinal ? 1 : 0, msStatus]
            );
            await conn.query(
              `INSERT INTO payment_schedules (project_id, milestone_id, seq, title, percent, amount, status)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [project.id, msIns.insertId, m.seq, m.title, m.percent, m.amount, msStatus]
            );
          }
        }
      } else {
        await conn.query('UPDATE projects SET vendor_id = ?, updated_at = NOW() WHERE id = ?', [
          targetVendor.id,
          project.id,
        ]);
      }

      // 3. Record vendor_reassignments + project_status_history + update chat thread vendor
      await conn.query(
        `UPDATE chat_threads SET vendor_id = ?, bid_id = COALESCE(?, bid_id) WHERE project_id = ?`,
        [targetVendor.id, targetBid?.id || null, project.id]
      );

      await conn.query(
        `INSERT INTO vendor_reassignments
         (project_id, from_vendor_id, to_vendor_id, from_bid_id, to_bid_id, reason, mode, remarks, actor_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          project.id,
          oldVendorId,
          targetVendor.id,
          oldBidId,
          targetBid?.id || null,
          reasonEnum,
          usedMode,
          reasonText.slice(0, 500),
          adminId,
        ]
      );

      await conn.query(
        `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
         VALUES (?, ?, ?, ?, ?)`,
        [
          project.id,
          project.status,
          project.status,
          `Vendor reassigned (${usedMode}): ${project.old_vendor_name} -> ${targetVendor.company_name}. Reason: ${reasonText}`.slice(
            0,
            500
          ),
          adminId,
        ]
      );

      // 4. Generate new version of Agreement PDF
      const [[verRow]] = await conn.query(
        'SELECT COALESCE(MAX(version), 0) AS max_ver FROM project_agreements WHERE project_id = ?',
        [project.id]
      );
      const nextVersion = Number(verRow?.max_ver || 0) + 1;

      const [msRows] = await conn.query(
        'SELECT seq, title, description, percent, amount, is_final FROM project_milestones WHERE project_id = ? ORDER BY seq ASC',
        [project.id]
      );
      const pdfMilestones = msRows.map((m) => ({
        seq: m.seq,
        title: m.title,
        description: m.description,
        percent: Number(m.percent),
        amount: Number(m.amount),
        isFinal: Boolean(m.is_final),
      }));

      const pdfInfo = await generateAgreementPdf({
        projectCode: project.project_code,
        version: nextVersion,
        title: project.title,
        propertyType: project.property_type,
        systemType: project.system_type,
        capacityKw: project.capacity_kw !== null ? Number(project.capacity_kw) : null,
        totalAmount: newTotalAmount,
        platformFee: newPlatformFee,
        customer: {
          fullName: project.customer_name,
          phone: project.customer_phone,
          email: project.customer_email,
          city: project.req_city,
          state: project.req_state,
          pincode: project.req_pincode,
        },
        vendor: {
          companyName: targetVendor.company_name,
          gstNumber: targetVendor.gst_number,
          businessEmail: targetVendor.business_email,
          phone: targetVendor.phone,
          city: targetVendor.city,
          state: targetVendor.state,
        },
        bid: newBidSpecs,
        milestones: pdfMilestones,
        finalizedAt: new Date(),
      });
      generatedPdfPath = pdfInfo.fullPath;

      await conn.query(
        `INSERT INTO project_agreements (project_id, version, terms_snapshot, file_path)
         VALUES (?, ?, ?, ?)`,
        [
          project.id,
          nextVersion,
          JSON.stringify({
            projectCode: project.project_code,
            reassignedFromVendorId: oldVendorId,
            vendorId: targetVendor.id,
            vendorName: targetVendor.company_name,
            bidId: targetBid?.id || project.bid_id,
            totalAmount: newTotalAmount,
            platformFee: newPlatformFee,
            specs: newBidSpecs,
            milestones: pdfMilestones,
          }),
          pdfInfo.filePath,
        ]
      );

      await conn.query(
        `INSERT INTO project_documents (project_id, doc_type, title, file_path, original_name, mime_type, uploaded_by)
         VALUES (?, 'agreement', ?, ?, ?, 'application/pdf', ?)`,
        [project.id, `Project Agreement v${nextVersion} (Reassigned)`, pdfInfo.filePath, pdfInfo.originalName, adminId]
      );

      return {
        projectId: project.id,
        projectCode: project.project_code,
        title: project.title,
        customerId: project.customer_id,
        oldVendorId,
        oldVendorUserId: project.old_vendor_user_id,
        oldVendorName: project.old_vendor_name,
        oldBidId,
        newVendorId: targetVendor.id,
        newVendorUserId: targetVendor.user_id,
        newVendorName: targetVendor.company_name,
        newBidId: targetBid?.id || null,
        mode: usedMode,
        reasonEnum,
        reasonText,
      };
    });

    // Notify old vendor, new vendor, and customer (in-app + SMS)
    await safeNotify(() =>
      notify({
        userId: txOut.oldVendorUserId,
        templateKey: 'project.reassigned_old_vendor',
        channels: ['in_app', 'sms'],
        substitutions: {
          projectCode: txOut.projectCode,
          title: txOut.title,
          reason: txOut.reasonText,
        },
        data: { projectId: txOut.projectId, projectCode: txOut.projectCode },
      })
    );

    await safeNotify(() =>
      notify({
        userId: txOut.newVendorUserId,
        templateKey: 'project.reassigned_new_vendor',
        channels: ['in_app', 'sms'],
        substitutions: {
          projectCode: txOut.projectCode,
          title: txOut.title,
        },
        data: { projectId: txOut.projectId, projectCode: txOut.projectCode },
      })
    );

    await safeNotify(() =>
      notify({
        userId: txOut.customerId,
        templateKey: 'project.reassigned_customer',
        channels: ['in_app', 'sms'],
        substitutions: {
          projectCode: txOut.projectCode,
          title: txOut.title,
          newVendorName: txOut.newVendorName,
          reason: txOut.reasonText,
        },
        data: { projectId: txOut.projectId, projectCode: txOut.projectCode },
      })
    );

    const afterDetail = await adminGetProjectDetail(txOut.projectCode);
    return {
      before: {
        vendorId: txOut.oldVendorId,
        vendorName: txOut.oldVendorName,
        bidId: txOut.oldBidId,
      },
      after: afterDetail,
      reassignment: {
        mode: txOut.mode,
        reason: txOut.reasonEnum,
        remarks: txOut.reasonText,
        fromVendorId: txOut.oldVendorId,
        toVendorId: txOut.newVendorId,
        fromBidId: txOut.oldBidId,
        toBidId: txOut.newBidId,
      },
    };
  } catch (err) {
    if (generatedPdfPath && fs.existsSync(generatedPdfPath)) {
      try {
        fs.unlinkSync(generatedPdfPath);
      } catch {
        // ignore
      }
    }
    throw err;
  }
}

// ============ PHASE 9: UPDATES, DOCUMENTS, MILESTONES, SCHEDULE, CANCEL ============

async function findProjectLocked(conn, codeOrId) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
  const [[row]] = await conn.query(
    `SELECT p.*, v.user_id AS vendor_user_id, v.company_name AS vendor_company_name
     FROM projects p
     JOIN vendors v ON p.vendor_id = v.id
     WHERE ${clause}
     FOR UPDATE`,
    params
  );
  return row || null;
}

export async function postVendorProjectUpdate(vendorId, userId, codeOrId, data = {}, uploadedFiles = []) {
  const title = data.title?.trim() || 'Progress Update';
  const description = (data.description ?? data.note ?? '').trim() || null;
  const progressPct = data.progressPct !== undefined ? Number(data.progressPct) : null;

  if (!description && progressPct === null && uploadedFiles.length === 0) {
    throw badRequest('Provide a progress update note, progress percentage, or at least one photo');
  }

  const out = await withTransaction(async (conn) => {
    const project = await findProjectLocked(conn, codeOrId);
    if (!project) throw notFound('Project not found');
    if (project.vendor_id !== vendorId) throw forbidden('You do not own this project');
    if (['completed', 'cancelled'].includes(project.status)) {
      throw badRequest(`Cannot post updates while project status is "${project.status}"`);
    }

    const [updIns] = await conn.query(
      `INSERT INTO project_updates (project_id, author_id, title, description, progress_pct)
       VALUES (?, ?, ?, ?, ?)`,
      [project.id, userId, title, description, progressPct]
    );
    const updateId = updIns.insertId;

    for (const file of uploadedFiles) {
      const docType = file.mimetype?.startsWith('image/') ? 'installation_photo' : 'other';
      await conn.query(
        `INSERT INTO project_documents
         (project_id, update_id, doc_type, title, file_path, original_name, mime_type, size_bytes, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [project.id, updateId, docType, title, relPath(file), file.originalname, file.mimetype, file.size ?? null, userId]
      );
    }

    const nextProgress = progressPct !== null ? progressPct : Number(project.progress_pct || 0);
    const shouldStart = project.status === 'awaiting_start' && (progressPct === null || progressPct > 0);
    const nextStatus = shouldStart ? 'in_progress' : project.status;

    await conn.query(
      `UPDATE projects
       SET progress_pct = ?,
           status = ?,
           started_at = COALESCE(started_at, IF(? = 'in_progress', NOW(), NULL)),
           updated_at = NOW()
       WHERE id = ?`,
      [nextProgress, nextStatus, nextStatus, project.id]
    );

    if (shouldStart) {
      await conn.query(
        `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
         VALUES (?, ?, 'in_progress', ?, ?)`,
        [project.id, project.status, `Work started: ${title}`, userId]
      );
    }

    return {
      projectId: project.id,
      projectCode: project.project_code,
      title: project.title,
      customerId: project.customer_id,
      updateId,
      progressPct: nextProgress,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.customerId,
      templateKey: 'project.update_posted',
      channels: ['in_app'],
      substitutions: {
        projectCode: out.projectCode,
        title: out.title,
        progressPct: String(out.progressPct),
      },
      data: { projectId: out.projectId, projectCode: out.projectCode, updateId: out.updateId },
    })
  );

  return getVendorProjectDetail(vendorId, out.projectCode);
}

export async function uploadProjectDocuments(user, codeOrId, data = {}, uploadedFiles = []) {
  if (!uploadedFiles || uploadedFiles.length === 0) {
    throw badRequest('At least one file is required');
  }

  const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
  const project = await queryOne(
    `SELECT p.*, v.user_id AS vendor_user_id
     FROM projects p
     JOIN vendors v ON p.vendor_id = v.id
     WHERE ${clause}
     LIMIT 1`,
    params
  );
  if (!project) throw notFound('Project not found');

  const isMember = project.customer_id === user.id || project.vendor_user_id === user.id;
  const isAdmin = isMember ? false : await userHasProjectManagePerm(user.id);
  if (!isMember && !isAdmin) {
    throw forbidden('You do not have access to upload documents to this project');
  }
  if (['cancelled'].includes(project.status)) {
    throw badRequest('Cannot upload documents to a cancelled project');
  }

  const docType = data.docType || 'other';
  const docTitle = data.title?.trim() || null;
  const milestoneId = data.milestoneId || null;

  const insertedIds = await withTransaction(async (conn) => {
    const ids = [];
    for (const file of uploadedFiles) {
      const resolvedType =
        data.docType || (file.mimetype?.startsWith('image/') ? 'installation_photo' : 'other');
      const [ins] = await conn.query(
        `INSERT INTO project_documents
         (project_id, milestone_id, doc_type, title, file_path, original_name, mime_type, size_bytes, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          project.id,
          milestoneId,
          resolvedType,
          docTitle || file.originalname,
          relPath(file),
          file.originalname,
          file.mimetype,
          file.size ?? null,
          user.id,
        ]
      );
      ids.push(ins.insertId);
    }
    return ids;
  });

  const docs = await query(
    `SELECT pd.*, u.full_name AS uploader_name
     FROM project_documents pd
     LEFT JOIN users u ON pd.uploaded_by = u.id
     WHERE pd.id IN (${insertedIds.map(() => '?').join(',')})
     ORDER BY pd.id DESC`,
    insertedIds
  );

  return {
    projectCode: project.project_code,
    docType,
    documents: docs.map((d) => ({
      id: d.id,
      milestoneId: d.milestone_id || null,
      docType: d.doc_type,
      title: d.title,
      filePath: d.file_path,
      originalName: d.original_name,
      mimeType: d.mime_type,
      sizeBytes: d.size_bytes !== null && d.size_bytes !== undefined ? Number(d.size_bytes) : null,
      uploadedBy: d.uploaded_by,
      uploaderName: d.uploader_name || null,
      createdAt: d.created_at,
    })),
  };
}

export async function updateVendorMilestone(vendorId, userId, codeOrId, milestoneId, data = {}, uploadedFiles = []) {
  const out = await withTransaction(async (conn) => {
    const project = await findProjectLocked(conn, codeOrId);
    if (!project) throw notFound('Project not found');
    if (project.vendor_id !== vendorId) throw forbidden('You do not own this project');
    if (['completed', 'cancelled'].includes(project.status)) {
      throw badRequest(`Cannot update milestone while project status is "${project.status}"`);
    }

    const [[milestone]] = await conn.query(
      'SELECT * FROM project_milestones WHERE id = ? AND project_id = ? FOR UPDATE',
      [milestoneId, project.id]
    );
    if (!milestone) throw notFound('Milestone not found');

    const targetStatus = data.status || 'completed';
    if (milestone.is_final && targetStatus === 'completed') {
      throw badRequest('Final milestone requires customer completion OTP handover');
    }

    const completedAtSql = ['completed', 'verified'].includes(targetStatus)
      ? 'COALESCE(completed_at, NOW())'
      : 'completed_at';
    const nextDueOn = data.dueOn !== undefined ? data.dueOn : milestone.due_on;

    await conn.query(
      `UPDATE project_milestones
       SET status = ?, due_on = ?, completed_at = ${completedAtSql}
       WHERE id = ?`,
      [targetStatus, nextDueOn, milestone.id]
    );

    const scheduleStatus =
      targetStatus === 'completed' || targetStatus === 'verified' || targetStatus === 'paid'
        ? data.payMode === 'partial'
          ? 'partially_paid'
          : 'paid'
        : targetStatus === 'due'
          ? 'due'
          : 'upcoming';

    await conn.query(
      `UPDATE payment_schedules
       SET status = ?, due_on = ?
       WHERE project_id = ? AND milestone_id = ?`,
      [scheduleStatus, nextDueOn, project.id, milestone.id]
    );

    // Advance next upcoming milestone to 'due' when current is completed/paid
    if (['completed', 'verified', 'paid'].includes(targetStatus)) {
      const [[nextMs]] = await conn.query(
        `SELECT id FROM project_milestones
         WHERE project_id = ? AND seq > ? AND status = 'upcoming'
         ORDER BY seq ASC LIMIT 1 FOR UPDATE`,
        [project.id, milestone.seq]
      );
      if (nextMs) {
        await conn.query("UPDATE project_milestones SET status = 'due' WHERE id = ?", [nextMs.id]);
        await conn.query(
          "UPDATE payment_schedules SET status = 'due' WHERE project_id = ? AND milestone_id = ? AND status = 'upcoming'",
          [project.id, nextMs.id]
        );
      }
    }

    for (const file of uploadedFiles) {
      await conn.query(
        `INSERT INTO project_documents
         (project_id, milestone_id, doc_type, title, file_path, original_name, mime_type, size_bytes, uploaded_by)
         VALUES (?, ?, 'milestone_proof', ?, ?, ?, ?, ?, ?)`,
        [
          project.id,
          milestone.id,
          `${milestone.title} Proof`,
          relPath(file),
          file.originalname,
          file.mimetype,
          file.size ?? null,
          userId,
        ]
      );
    }

    const [allMilestones] = await conn.query(
      'SELECT percent, status, is_final FROM project_milestones WHERE project_id = ?',
      [project.id]
    );
    const donePercent = Math.min(
      99,
      Math.round(
        allMilestones
          .filter((m) => ['paid', 'verified', 'completed'].includes(m.status))
          .reduce((sum, m) => sum + Number(m.percent || 0), 0)
      )
    );
    const nextProgress = Math.max(Number(project.progress_pct || 0), donePercent);
    const nextProjStatus =
      project.status === 'awaiting_start' && nextProgress > 0 ? 'in_progress' : project.status;

    await conn.query(
      `UPDATE projects
       SET progress_pct = ?,
           status = ?,
           started_at = COALESCE(started_at, IF(? = 'in_progress', NOW(), NULL)),
           updated_at = NOW()
       WHERE id = ?`,
      [nextProgress, nextProjStatus, nextProjStatus, project.id]
    );

    const remarks =
      data.note ||
      `Milestone "${milestone.title}" marked ${targetStatus}${data.payMode ? ` (${data.payMode})` : ''}`;
    await conn.query(
      `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
       VALUES (?, ?, ?, ?, ?)`,
      [project.id, project.status, nextProjStatus, remarks.slice(0, 500), userId]
    );

    return {
      projectId: project.id,
      projectCode: project.project_code,
      title: project.title,
      customerId: project.customer_id,
      milestoneTitle: milestone.title,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.customerId,
      templateKey: 'project.milestone_updated',
      channels: ['in_app'],
      substitutions: {
        projectCode: out.projectCode,
        title: out.title,
        milestoneTitle: out.milestoneTitle,
      },
      data: { projectId: out.projectId, projectCode: out.projectCode },
    })
  );

  return getVendorProjectDetail(vendorId, out.projectCode);
}

export async function scheduleVendorProjectDates(vendorId, userId, codeOrId, data = {}) {
  const { scheduledStart, expectedCompletionAt, milestones = [], note } = data;
  if (!scheduledStart && !expectedCompletionAt && (!Array.isArray(milestones) || milestones.length === 0)) {
    throw badRequest('Provide scheduledStart, expectedCompletionAt, or milestone due dates');
  }

  let parsedExpected = undefined;
  if (expectedCompletionAt !== undefined) {
    const d = new Date(expectedCompletionAt);
    if (Number.isNaN(d.getTime())) {
      throw badRequest('Invalid expectedCompletionAt date');
    }
    parsedExpected = d;
  }

  const out = await withTransaction(async (conn) => {
    const project = await findProjectLocked(conn, codeOrId);
    if (!project) throw notFound('Project not found');
    if (project.vendor_id !== vendorId) throw forbidden('You do not own this project');
    if (['completed', 'cancelled'].includes(project.status)) {
      throw badRequest(`Cannot schedule dates while project status is "${project.status}"`);
    }

    const nextStart = scheduledStart !== undefined ? scheduledStart : project.scheduled_start;
    const nextExpected = parsedExpected !== undefined ? parsedExpected : project.expected_completion_at;

    await conn.query(
      `UPDATE projects
       SET scheduled_start = ?, expected_completion_at = ?, updated_at = NOW()
       WHERE id = ?`,
      [nextStart || null, nextExpected || null, project.id]
    );

    for (const ms of milestones) {
      await conn.query(
        'UPDATE project_milestones SET due_on = ? WHERE id = ? AND project_id = ?',
        [ms.dueOn || null, ms.id, project.id]
      );
      await conn.query(
        'UPDATE payment_schedules SET due_on = ? WHERE milestone_id = ? AND project_id = ?',
        [ms.dueOn || null, ms.id, project.id]
      );
    }

    const summaryParts = [];
    if (scheduledStart) summaryParts.push(`Start: ${scheduledStart}`);
    if (expectedCompletionAt) summaryParts.push(`Est. Completion: ${expectedCompletionAt}`);
    if (milestones.length) summaryParts.push(`${milestones.length} milestone date(s) updated`);
    const remarks = note ? `${note} (${summaryParts.join(', ')})` : `Installation schedule updated (${summaryParts.join(', ')})`;

    await conn.query(
      `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
       VALUES (?, ?, ?, ?, ?)`,
      [project.id, project.status, project.status, remarks.slice(0, 500), userId]
    );

    return {
      projectId: project.id,
      projectCode: project.project_code,
      title: project.title,
      customerId: project.customer_id,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.customerId,
      templateKey: 'project.schedule_updated',
      channels: ['in_app'],
      substitutions: {
        projectCode: out.projectCode,
        title: out.title,
      },
      data: { projectId: out.projectId, projectCode: out.projectCode },
    })
  );

  return getVendorProjectDetail(vendorId, out.projectCode);
}

export async function cancelCustomerProject(customerId, codeOrId, { reason, description } = {}) {
  const out = await withTransaction(async (conn) => {
    const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
    const [[project]] = await conn.query(
      `SELECT p.*, v.user_id AS vendor_user_id, v.company_name AS vendor_company_name
       FROM projects p
       JOIN vendors v ON p.vendor_id = v.id
       WHERE ${clause}
       FOR UPDATE`,
      params
    );

    if (!project) throw notFound('Project not found');
    if (project.customer_id !== customerId) throw forbidden('You do not have access to this project');
    if (project.status === 'cancelled') throw badRequest('Project is already cancelled');
    if (project.status === 'completed') throw badRequest('Completed project cannot be cancelled');

    const [[paidRow]] = await conn.query(
      `SELECT COUNT(*) AS cnt FROM payments
       WHERE project_id = ? AND fee_type = 'milestone' AND status IN ('proof_submitted', 'verified')`,
      [project.id]
    );
    const [[schedPaidRow]] = await conn.query(
      `SELECT COUNT(*) AS cnt FROM payment_schedules
       WHERE project_id = ? AND status IN ('partially_paid', 'paid')`,
      [project.id]
    );

    if (Number(paidRow?.cnt || 0) > 0 || Number(schedPaidRow?.cnt || 0) > 0) {
      throw badRequest(
        'Cannot cancel project after first payment has been made. Please raise a dispute/issue for admin mediation.',
        [{ field: 'project', code: 'PAYMENT_EXISTS_RAISE_ISSUE', message: 'Raise an issue/dispute instead' }]
      );
    }

    await conn.query(
      `UPDATE projects
       SET status = 'cancelled',
           cancelled_at = NOW(),
           cancelled_by = 'customer',
           cancel_reason = ?,
           cancel_description = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [reason, description || null, project.id]
    );

    await conn.query(
      `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
       VALUES (?, ?, 'cancelled', ?, ?)`,
      [project.id, project.status, `Cancelled by customer: ${reason}${description ? ` — ${description}` : ''}`.slice(0, 500), customerId]
    );

    if (Number(project.platform_fee || 0) > 0) {
      await conn.query(
        `INSERT INTO platform_fee_ledger (project_id, project_code, entry_type, rate_per_kw, capacity_kw, amount, note)
         VALUES (?, ?, 'fee_waived', 0, ?, ?, 'Platform fee waived on pre-payment customer cancellation')`,
        [project.id, project.project_code, Number(project.capacity_kw || 0), Number(project.platform_fee)]
      );
    }

    return {
      projectId: project.id,
      projectCode: project.project_code,
      title: project.title,
      vendorUserId: project.vendor_user_id,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.vendorUserId,
      templateKey: 'project.cancelled',
      channels: ['in_app', 'sms'],
      substitutions: {
        projectCode: out.projectCode,
        title: out.title,
      },
      data: { projectId: out.projectId, projectCode: out.projectCode },
    })
  );

  return getCustomerProjectDetail(customerId, out.projectCode);
}

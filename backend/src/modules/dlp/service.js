import crypto from 'node:crypto';
import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, forbidden, conflict } from '../../utils/response.js';
import { relPath } from '../../middlewares/upload.js';
import { getNumber } from '../../services/settings.js';
import { notify, notifyAdmins } from '../../services/notify.js';

function formatDateLabel(dt) {
  if (!dt) return '';
  return new Date(dt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatSize(bytes) {
  if (!bytes) return '';
  const n = Number(bytes);
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error('[dlp.notify]', err.message);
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

const DLP_BASE_SELECT = `
  SELECT dr.*, dlp.starts_on, dlp.ends_on, dlp.status AS dlp_status,
         p.project_code, p.title AS project_title, p.property_type, p.capacity_kw,
         rq.city, rq.state, p.customer_id, p.vendor_id,
         v.user_id AS vendor_user_id, v.company_name AS vendor_name, v.kyc_status AS vendor_kyc_status,
         cu.full_name AS customer_name, cu.phone AS customer_phone, cu.status AS customer_status
  FROM dlp_requests dr
  JOIN dlp_records dlp ON dr.dlp_id = dlp.id
  JOIN projects p ON dr.project_id = p.id
  LEFT JOIN requirements rq ON p.requirement_id = rq.id
  JOIN vendors v ON p.vendor_id = v.id
  JOIN users cu ON p.customer_id = cu.id
`;

async function hydrateDlpRequests(rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const ph = ids.map(() => '?').join(',');
  const attachments = await query(
    `SELECT * FROM dlp_attachments WHERE request_id IN (${ph}) ORDER BY id ASC`,
    ids
  );

  const attByReq = {};
  for (const a of attachments) {
    if (!attByReq[a.request_id]) attByReq[a.request_id] = [];
    const name = a.original_name || a.file_path;
    attByReq[a.request_id].push({
      id: a.id,
      name,
      originalName: a.original_name,
      uploadedByRole: a.uploaded_by_role,
      filePath: a.file_path,
      sizeBytes: a.size_bytes !== null ? Number(a.size_bytes) : null,
      size: formatSize(a.size_bytes),
      type: /\.(jpg|jpeg|png|webp)$/i.test(name) ? 'image' : 'file',
    });
  }

  return rows.map((r) => {
    const isClosed = ['resolved', 'rejected', 'fraud_denied'].includes(r.status);
    const att = attByReq[r.id] || [];
    const dlpTimeline = [
      { title: 'Request Raised', note: formatDateLabel(r.created_at), state: 'done' },
      {
        title: r.status === 'escalated' ? 'Escalated to ZBE' : 'Under Review',
        note: ['under_review', 'vendor_responded', 'escalated', 'resolved', 'fraud_denied'].includes(r.status)
          ? formatDateLabel(r.escalated_at || r.vendor_responded_at || r.updated_at)
          : r.vendor_deadline_at
            ? `Vendor response due by ${formatDateLabel(r.vendor_deadline_at)}`
            : 'Pending vendor review',
        state: isClosed ? 'done' : r.status !== 'raised' ? 'active' : 'pending',
      },
      {
        title: r.status === 'fraud_denied' ? 'Denied (Fraudulent)' : 'Request Resolved',
        note: isClosed
          ? formatDateLabel(r.resolved_at || r.updated_at)
          : 'Awaiting resolution',
        state: isClosed ? 'done' : 'pending',
      },
    ];

    let timeLeft = '';
    if (r.vendor_deadline_at && !isClosed) {
      const diffMs = new Date(r.vendor_deadline_at).getTime() - Date.now();
      if (diffMs > 0) {
        const hrs = Math.floor(diffMs / (1000 * 60 * 60));
        const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        timeLeft = hrs >= 24 ? `${Math.ceil(hrs / 24)} Days Left` : `${hrs}:${String(mins).padStart(2, '0')} Hr Left`;
      } else {
        timeLeft = 'Overdue';
      }
    }

    return {
      id: r.id,
      requestCode: r.request_code,
      dspId: r.request_code,
      ref: r.project_code,
      dlpId: r.dlp_id,
      dlpStartsOn: r.starts_on,
      dlpEndsOn: r.ends_on,
      dlpStatus: r.dlp_status,
      projectId: r.project_id,
      projectCode: r.project_code,
      projectName: r.project_title,
      title: r.project_title,
      meta: [r.capacity_kw ? `${r.capacity_kw} kW` : null, r.property_type, r.city].filter(Boolean).join(' • '),
      category: r.property_type || 'Solar',
      vendor: r.vendor_name,
      vendorId: r.vendor_id,
      vendorUserId: r.vendor_user_id,
      vendorKycStatus: r.vendor_kyc_status,
      customerId: r.customer_id,
      customerName: r.customer_name,
      customerPhone: r.customer_phone,
      customerStatus: r.customer_status,
      reason: r.reason,
      description: r.description || '',
      status: r.status,
      uiStatus: isClosed ? 'closed' : 'raised',
      isClosed,
      timeLeft,
      vendorDeadlineAt: r.vendor_deadline_at,
      vendorResponse: r.vendor_response || null,
      vendorRespondedAt: r.vendor_responded_at,
      customerConfirmed: r.customer_confirmed !== null ? Boolean(r.customer_confirmed) : null,
      escalatedAt: r.escalated_at,
      adminDecision: r.admin_decision || null,
      blockedEntity: r.blocked_entity || null,
      adminNote: r.admin_note || null,
      fraudReason: r.fraud_reason || null,
      resolution: r.vendor_response || r.admin_note || null,
      resolvedAt: r.resolved_at,
      resolvedOn: r.resolved_at ? formatDateLabel(r.resolved_at) : null,
      filed: formatDateLabel(r.created_at),
      createdAt: r.created_at,
      evidence: att,
      timeline: dlpTimeline,
    };
  });
}

export async function listCustomerDlpRecords(customerId) {
  const rows = await query(
    `SELECT dlp.*, p.project_code, p.title, p.property_type, p.capacity_kw, rq.city, rq.state,
            v.company_name AS vendor_name
     FROM dlp_records dlp
     JOIN projects p ON dlp.project_id = p.id
     LEFT JOIN requirements rq ON p.requirement_id = rq.id
     JOIN vendors v ON p.vendor_id = v.id
     WHERE p.customer_id = ?
     ORDER BY dlp.ends_on DESC`,
    [customerId]
  );

  const todayMs = new Date(new Date().toISOString().slice(0, 10)).getTime();
  return rows.map((r) => {
    const endsDateStr = r.ends_on instanceof Date
      ? `${r.ends_on.getFullYear()}-${String(r.ends_on.getMonth() + 1).padStart(2, '0')}-${String(r.ends_on.getDate()).padStart(2, '0')}`
      : String(r.ends_on).slice(0, 10);
    const endMs = new Date(endsDateStr).getTime();
    const daysRemaining = Math.max(0, Math.ceil((endMs - todayMs) / 86400000));
    const effectiveStatus = r.status === 'active' && endMs < todayMs ? 'expired' : r.status;
    return {
      id: r.id,
      projectId: r.project_id,
      projectCode: r.project_code,
      title: r.title,
      meta: [r.capacity_kw ? `${r.capacity_kw} kW` : null, r.property_type, r.city].filter(Boolean).join(' • '),
      vendorName: r.vendor_name,
      startsOn: r.starts_on,
      endsOn: r.ends_on,
      status: effectiveStatus,
      daysRemaining,
      daysLeft: daysRemaining,
      isExpired: effectiveStatus === 'expired',
    };
  });
}

export async function createDlpRequest(customerId, data, uploadedFiles = []) {
  const responseHours = await getNumber('dlp_vendor_response_hours', 48);

  const out = await withTransaction(async (conn) => {
    const selector = data.projectCode || String(data.projectId);
    const isNum = /^\d+$/.test(selector);
    const [[project]] = await conn.query(
      isNum
        ? `SELECT p.*, v.user_id AS vendor_user_id FROM projects p JOIN vendors v ON p.vendor_id = v.id WHERE p.project_code = ? OR p.id = ? LIMIT 1`
        : `SELECT p.*, v.user_id AS vendor_user_id FROM projects p JOIN vendors v ON p.vendor_id = v.id WHERE p.project_code = ? LIMIT 1`,
      isNum ? [selector, Number(selector)] : [selector]
    );

    if (!project) throw notFound('Project not found');
    if (project.customer_id !== customerId) throw forbidden('You do not own this project');
    if (project.status !== 'completed') {
      throw badRequest('DLP service requests can only be raised on completed projects');
    }

    const [[dlp]] = await conn.query('SELECT * FROM dlp_records WHERE project_id = ? LIMIT 1 FOR UPDATE', [
      project.id,
    ]);
    if (!dlp) throw badRequest('No DLP record found for this project');
    if (dlp.status === 'blocked') throw forbidden('DLP coverage is blocked for this project');

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const endsDate = dlp.ends_on instanceof Date ? dlp.ends_on : new Date(dlp.ends_on);
    const endsStr = `${endsDate.getFullYear()}-${String(endsDate.getMonth() + 1).padStart(2, '0')}-${String(endsDate.getDate()).padStart(2, '0')}`;
    if (dlp.status === 'expired' || endsStr < todayStr) {
      throw conflict('DLP expired');
    }

    const hours = Math.max(0, Number(responseHours));
    const vendorDeadline = new Date(Date.now() + hours * 3600 * 1000);
    const tempCode = `DLP-TMP-${crypto.randomBytes(4).toString('hex')}`;
    const reason = data.reason || 'Other';
    const [ins] = await conn.query(
      `INSERT INTO dlp_requests (request_code, dlp_id, project_id, raised_by, reason, description, status, vendor_deadline_at)
       VALUES (?, ?, ?, ?, ?, ?, 'raised', ?)`,
      [tempCode, dlp.id, project.id, customerId, reason, data.description, vendorDeadline]
    );
    const reqId = ins.insertId;
    const reqCode = `DLP-${String(reqId).padStart(5, '0')}`;
    await conn.query('UPDATE dlp_requests SET request_code = ? WHERE id = ?', [reqCode, reqId]);

    for (const file of uploadedFiles || []) {
      await conn.query(
        `INSERT INTO dlp_attachments (request_id, uploaded_by_role, file_path, original_name, size_bytes)
         VALUES (?, 'customer', ?, ?, ?)`,
        [reqId, relPath(file), file.originalname, file.size ?? null]
      );
    }

    for (const att of data.attachments || []) {
      const fp = typeof att === 'string' ? att : att?.filePath;
      if (!fp) continue;
      const orig = typeof att === 'string' ? fp.split('/').pop() : att?.originalName || fp.split('/').pop();
      const sz = typeof att === 'object' && att?.sizeBytes !== undefined ? att.sizeBytes : null;
      await conn.query(
        `INSERT INTO dlp_attachments (request_id, uploaded_by_role, file_path, original_name, size_bytes)
         VALUES (?, 'customer', ?, ?, ?)`,
        [reqId, fp, orig || null, sz]
      );
    }

    return {
      requestId: reqId,
      requestCode: reqCode,
      projectCode: project.project_code,
      vendorUserId: project.vendor_user_id,
      reason,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.vendorUserId,
      templateKey: 'dlp.requested',
      channels: ['in_app'],
      substitutions: {
        requestCode: out.requestCode,
        projectCode: out.projectCode,
        reason: out.reason,
      },
      data: { dlpRequestId: out.requestId, requestCode: out.requestCode, projectCode: out.projectCode },
    })
  );

  await safeNotify(() =>
    notifyAdmins('dlp.manage', {
      templateKey: 'dlp.requested',
      substitutions: {
        requestCode: out.requestCode,
        projectCode: out.projectCode,
        reason: out.reason,
      },
      data: { dlpRequestId: out.requestId, requestCode: out.requestCode, projectCode: out.projectCode },
    })
  );

  const row = await queryOne(`${DLP_BASE_SELECT} WHERE dr.id = ? LIMIT 1`, [out.requestId]);
  const [hydrated] = await hydrateDlpRequests([row]);
  return hydrated;
}

export async function listMyDlpRequests(user, { status, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (user.activeRole === 'vendor') {
    const vendor = await queryOne('SELECT id FROM vendors WHERE user_id = ? LIMIT 1', [user.id]);
    if (!vendor) throw forbidden('Vendor profile not found');
    where = 'p.vendor_id = ?';
    params.push(vendor.id);
  } else {
    where = '(dr.raised_by = ? OR p.customer_id = ?)';
    params.push(user.id, user.id);
  }

  if (status) {
    if (status === 'raised') {
      where += " AND dr.status IN ('raised', 'under_review', 'vendor_responded', 'escalated')";
    } else if (status === 'closed') {
      where += " AND dr.status IN ('resolved', 'rejected', 'fraud_denied')";
    } else {
      where += ' AND dr.status = ?';
      params.push(status);
    }
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM dlp_requests dr JOIN projects p ON dr.project_id = p.id WHERE ${where}`,
    params
  );

  const rows = await query(
    `${DLP_BASE_SELECT}
     WHERE ${where}
     ORDER BY dr.created_at DESC, dr.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const items = await hydrateDlpRequests(rows);
  return { items, total: Number(countRow?.total || 0) };
}

export async function listVendorAssignedDlpRequests(vendorId, { status, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = 'p.vendor_id = ?';
  const params = [vendorId];
  if (status) {
    where += ' AND dr.status = ?';
    params.push(status);
  }
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM dlp_requests dr JOIN projects p ON dr.project_id = p.id WHERE ${where}`,
    params
  );
  const rows = await query(
    `${DLP_BASE_SELECT}
     WHERE ${where}
     ORDER BY FIELD(dr.status, 'raised', 'under_review', 'escalated', 'vendor_responded', 'resolved', 'rejected', 'fraud_denied'),
              dr.created_at DESC, dr.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const items = await hydrateDlpRequests(rows);
  return { items, total: Number(countRow?.total || 0) };
}

export async function getDlpRequestDetail(user, requestId) {
  const row = await queryOne(`${DLP_BASE_SELECT} WHERE dr.id = ? LIMIT 1`, [requestId]);
  if (!row) throw notFound('DLP request not found');

  const isMember = row.customer_id === user.id || row.raised_by === user.id || row.vendor_user_id === user.id;
  const isAdmin = isMember ? false : await userHasDlpManagePerm(user.id);
  if (!isMember && !isAdmin) throw forbidden('You do not have access to this DLP request');

  const [hydrated] = await hydrateDlpRequests([row]);
  return hydrated;
}

export async function vendorReviewDlpRequest(vendorId, requestId) {
  const row = await queryOne(`${DLP_BASE_SELECT} WHERE dr.id = ? LIMIT 1`, [requestId]);
  if (!row) throw notFound('DLP request not found');
  if (row.vendor_id !== vendorId) throw forbidden('You do not own this project');

  await query("UPDATE dlp_requests SET status = 'under_review', updated_at = NOW() WHERE id = ?", [requestId]);
  await safeNotify(() =>
    notify({
      userId: row.customer_id,
      templateKey: 'dlp.updated',
      channels: ['in_app'],
      substitutions: { requestCode: row.request_code, summary: `Vendor acknowledged DLP request for ${row.project_code}.` },
      data: { dlpRequestId: requestId, requestCode: row.request_code },
    })
  );

  return getDlpRequestDetail({ id: row.vendor_user_id }, requestId);
}

export async function vendorResolveDlpRequest(vendorId, requestId, data = {}, uploadedFiles = []) {
  const row = await queryOne(`${DLP_BASE_SELECT} WHERE dr.id = ? LIMIT 1`, [requestId]);
  if (!row) throw notFound('DLP request not found');
  if (row.vendor_id !== vendorId) throw forbidden('You do not own this project');

  const responseText = (data.note ?? data.vendorResponse ?? '').trim() || 'Resolved by vendor';

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE dlp_requests
       SET status = 'vendor_responded',
           vendor_response = ?,
           vendor_responded_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [responseText, requestId]
    );
    for (const file of uploadedFiles || []) {
      await conn.query(
        `INSERT INTO dlp_attachments (request_id, uploaded_by_role, file_path, original_name, size_bytes)
         VALUES (?, 'vendor', ?, ?, ?)`,
        [requestId, relPath(file), file.originalname, file.size ?? null]
      );
    }
  });

  await safeNotify(() =>
    notify({
      userId: row.customer_id,
      templateKey: 'dlp.updated',
      channels: ['in_app'],
      substitutions: { requestCode: row.request_code, summary: `Vendor responded to DLP request: ${responseText.slice(0, 120)}` },
      data: { dlpRequestId: requestId, requestCode: row.request_code },
    })
  );

  return getDlpRequestDetail({ id: row.vendor_user_id }, requestId);
}

export async function vendorRespondDlpRequest(vendorId, requestId, data = {}, uploadedFiles = []) {
  if (data.status === 'in_progress' || data.status === 'under_review') {
    const row = await queryOne(`${DLP_BASE_SELECT} WHERE dr.id = ? LIMIT 1`, [requestId]);
    if (!row) throw notFound('DLP request not found');
    if (row.vendor_id !== vendorId) throw forbidden('You do not own this project');
    const noteText = (data.note ?? data.vendorResponse ?? '').trim() || null;

    await withTransaction(async (conn) => {
      await conn.query(
        `UPDATE dlp_requests
         SET status = 'under_review',
             vendor_response = COALESCE(?, vendor_response),
             vendor_responded_at = NOW(),
             updated_at = NOW()
         WHERE id = ?`,
        [noteText, requestId]
      );
      for (const file of uploadedFiles || []) {
        await conn.query(
          `INSERT INTO dlp_attachments (request_id, uploaded_by_role, file_path, original_name, size_bytes)
           VALUES (?, 'vendor', ?, ?, ?)`,
          [requestId, relPath(file), file.originalname, file.size ?? null]
        );
      }
    });

    await safeNotify(() =>
      notify({
        userId: row.customer_id,
        templateKey: 'dlp.updated',
        channels: ['in_app'],
        substitutions: { requestCode: row.request_code, summary: `Vendor marked DLP request in progress for ${row.project_code}.` },
        data: { dlpRequestId: requestId, requestCode: row.request_code },
      })
    );
    return getDlpRequestDetail({ id: row.vendor_user_id }, requestId);
  }
  return vendorResolveDlpRequest(vendorId, requestId, data, uploadedFiles);
}

export async function customerConfirmDlpRequest(customerId, requestId, { confirmed, note }) {
  const row = await queryOne(`${DLP_BASE_SELECT} WHERE dr.id = ? LIMIT 1`, [requestId]);
  if (!row) throw notFound('DLP request not found');
  if (row.customer_id !== customerId && row.raised_by !== customerId) {
    throw forbidden('You do not have access to this DLP request');
  }

  if (confirmed) {
    await query(
      `UPDATE dlp_requests
       SET status = 'resolved', customer_confirmed = 1, resolved_at = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [requestId]
    );
  } else {
    await query(
      `UPDATE dlp_requests
       SET status = 'escalated', customer_confirmed = 0, escalated_at = NOW(), admin_note = COALESCE(?, admin_note), updated_at = NOW()
       WHERE id = ?`,
      [note || null, requestId]
    );
    await safeNotify(() =>
      notifyAdmins('dlp.manage', {
        templateKey: 'dlp.escalated',
        substitutions: {
          requestCode: row.request_code,
          projectCode: row.project_code,
          reason: note || 'Customer rejected resolution',
        },
        data: { dlpRequestId: requestId, requestCode: row.request_code, projectCode: row.project_code },
      })
    );
  }

  await safeNotify(() =>
    notify({
      userId: row.vendor_user_id,
      templateKey: 'dlp.updated',
      channels: ['in_app'],
      substitutions: {
        requestCode: row.request_code,
        summary: confirmed ? 'Customer confirmed DLP request resolved.' : 'Customer escalated DLP request to ZBE Support.',
      },
      data: { dlpRequestId: requestId, requestCode: row.request_code },
    })
  );

  return getDlpRequestDetail({ id: customerId }, requestId);
}

export async function adminListDlpRequests({ status, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];
  if (status) {
    where += ' AND dr.status = ?';
    params.push(status);
  }

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM dlp_requests dr WHERE ${where}`, params);
  const rows = await query(
    `${DLP_BASE_SELECT}
     WHERE ${where}
     ORDER BY FIELD(dr.status, 'escalated', 'raised', 'under_review', 'vendor_responded', 'resolved', 'rejected', 'fraud_denied'), dr.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const items = await hydrateDlpRequests(rows);
  return { items, total: Number(countRow?.total || 0) };
}

export async function adminMarkGenuineDlpRequest(requestId, adminId, { action = 'push_to_vendor', note } = {}) {
  const existing = await queryOne(`${DLP_BASE_SELECT} WHERE dr.id = ? LIMIT 1`, [requestId]);
  if (!existing) throw notFound('DLP request not found');

  const responseHours = await getNumber('dlp_vendor_response_hours', 48);
  const nextStatus = action === 'resolve' ? 'resolved' : 'under_review';
  const finalNote = note || (action === 'resolve' ? 'Marked genuine and resolved by admin' : 'Marked genuine; pushed back to original vendor');

  await withTransaction(async (conn) => {
    if (action === 'resolve') {
      await conn.query(
        `UPDATE dlp_requests
         SET status = 'resolved', admin_decision = 'genuine', admin_note = ?, resolved_at = NOW(), updated_at = NOW()
         WHERE id = ?`,
        [finalNote, requestId]
      );
    } else {
      const nextDeadline = new Date(Date.now() + Math.max(1, responseHours) * 3600 * 1000);
      await conn.query(
        `UPDATE dlp_requests
         SET status = 'under_review',
             admin_decision = 'genuine',
             admin_note = ?,
             vendor_deadline_at = ?,
             customer_confirmed = NULL,
             resolved_at = NULL,
             updated_at = NOW()
         WHERE id = ?`,
        [finalNote, nextDeadline, requestId]
      );
    }
  });

  for (const uid of [existing.customer_id, existing.vendor_user_id].filter(Boolean)) {
    await safeNotify(() =>
      notify({
        userId: uid,
        templateKey: 'dlp.updated',
        channels: ['in_app'],
        substitutions: {
          requestCode: existing.request_code,
          summary: `Admin reviewed as genuine (${action === 'resolve' ? 'resolved' : 'assigned to vendor'}): ${finalNote}`,
        },
        data: { dlpRequestId: requestId, requestCode: existing.request_code },
      })
    );
  }

  const row = await queryOne(`${DLP_BASE_SELECT} WHERE dr.id = ? LIMIT 1`, [requestId]);
  const [hydrated] = await hydrateDlpRequests([row]);
  return {
    before: { status: existing.status, adminDecision: existing.admin_decision },
    after: { status: nextStatus, adminDecision: 'genuine', action, adminNote: finalNote },
    detail: hydrated,
  };
}

export async function adminMarkFraudDlpRequest(requestId, adminId, { block = 'customer', reason } = {}) {
  const existing = await queryOne(`${DLP_BASE_SELECT} WHERE dr.id = ? LIMIT 1`, [requestId]);
  if (!existing) throw notFound('DLP request not found');

  const finalReason = (reason || 'Marked fraudulent by admin').trim();
  const blockTarget = block || 'customer';

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE dlp_requests
       SET status = 'fraud_denied',
           admin_decision = 'fraudulent',
           blocked_entity = ?,
           admin_note = ?,
           fraud_reason = ?,
           resolved_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [blockTarget, finalReason, finalReason, requestId]
    );

    if (blockTarget === 'customer') {
      await conn.query(`UPDATE dlp_records SET status = 'blocked' WHERE id = ?`, [existing.dlp_id]);
      await conn.query(`UPDATE users SET status = 'suspended', updated_at = NOW() WHERE id = ?`, [
        existing.customer_id,
      ]);
      await conn.query(`UPDATE sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL`, [
        existing.customer_id,
      ]);
    } else if (blockTarget === 'vendor') {
      await conn.query(
        `UPDATE vendors SET kyc_status = 'suspended', kyc_remarks = ?, updated_at = NOW() WHERE id = ?`,
        [finalReason, existing.vendor_id]
      );
      await conn.query(
        `INSERT INTO vendor_kyc_history (vendor_id, from_status, to_status, remarks, changed_by, created_at)
         VALUES (?, ?, 'suspended', ?, ?, NOW())`,
        [existing.vendor_id, existing.vendor_kyc_status || 'approved', finalReason, adminId]
      );
      await conn.query(`UPDATE users SET status = 'suspended', updated_at = NOW() WHERE id = ?`, [
        existing.vendor_user_id,
      ]);
      await conn.query(`UPDATE sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL`, [
        existing.vendor_user_id,
      ]);
    }
  });

  for (const uid of [existing.customer_id, existing.vendor_user_id].filter(Boolean)) {
    await safeNotify(() =>
      notify({
        userId: uid,
        templateKey: 'dlp.updated',
        channels: ['in_app'],
        substitutions: {
          requestCode: existing.request_code,
          summary: `Admin decision: fraudulent (blocked: ${blockTarget}) — ${finalReason}`,
        },
        data: { dlpRequestId: requestId, requestCode: existing.request_code },
      })
    );
  }

  const row = await queryOne(`${DLP_BASE_SELECT} WHERE dr.id = ? LIMIT 1`, [requestId]);
  const [hydrated] = await hydrateDlpRequests([row]);
  return {
    before: {
      status: existing.status,
      adminDecision: existing.admin_decision,
      customerStatus: existing.customer_status,
      vendorKycStatus: existing.vendor_kyc_status,
    },
    after: {
      status: 'fraud_denied',
      adminDecision: 'fraudulent',
      blockedEntity: blockTarget,
      fraudReason: finalReason,
    },
    detail: hydrated,
  };
}

export async function adminDecideDlpRequest(requestId, adminId, { decision, note, action, block }) {
  if (decision === 'genuine') {
    return adminMarkGenuineDlpRequest(requestId, adminId, { action: action || 'resolve', note });
  }
  return adminMarkFraudDlpRequest(requestId, adminId, { block: block || 'customer', reason: note || 'Marked fraudulent' });
}

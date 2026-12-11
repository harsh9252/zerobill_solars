import crypto from 'node:crypto';
import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, forbidden } from '../../utils/response.js';
import { relPath } from '../../middlewares/upload.js';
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
    console.error('[issues.notify]', err.message);
  }
}

async function userHasIssuesManagePerm(userId) {
  const row = await queryOne(
    `SELECT 1 FROM user_roles ur
     JOIN roles r ON ur.role_id = r.id
     JOIN role_permissions rp ON r.id = rp.role_id
     JOIN permissions p ON rp.permission_id = p.id
     WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'issues.manage'
     LIMIT 1`,
    [userId]
  );
  return Boolean(row);
}

function buildTimeline(issue, comments) {
  const isClosed = ['resolved', 'closed'].includes(issue.status);
  const isUnderReview = issue.status === 'under_review' || isClosed || Boolean(issue.assigned_to);
  const statusEvents = (comments || []).filter((c) => c.kind === 'status_change');
  const lastReviewEvent = statusEvents.find((c) =>
    c.body.toLowerCase().includes('review') || c.body.toLowerCase().includes('assigned') || c.body.toLowerCase().includes('mediat')
  );

  return [
    {
      title: 'Dispute Filed',
      note: formatDateLabel(issue.created_at),
      state: 'done',
    },
    {
      title: 'Under Review',
      note: lastReviewEvent ? formatDateLabel(lastReviewEvent.created_at) : isUnderReview ? formatDateLabel(issue.updated_at) : 'Pending review',
      state: isClosed ? 'done' : isUnderReview ? 'active' : 'pending',
    },
    {
      title: 'Dispute Resolved',
      note: isClosed
        ? formatDateLabel(issue.resolved_at || issue.updated_at)
        : issue.expected_resolution_on
          ? `Expected by ${formatDateLabel(issue.expected_resolution_on)}`
          : 'Awaiting resolution',
      state: isClosed ? 'done' : 'pending',
    },
  ];
}

const ISSUE_BASE_SELECT = `
  SELECT i.*,
         p.project_code, p.title AS project_title, p.property_type, p.capacity_kw,
         p.customer_id AS project_customer_id, p.vendor_id AS project_vendor_id,
         ru.full_name AS raised_by_name, ru.phone AS raised_by_phone,
         v.id AS resolved_vendor_id, v.user_id AS vendor_user_id, v.company_name AS vendor_name,
         au.full_name AS assigned_admin_name, au.email AS assigned_admin_email
  FROM issues i
  LEFT JOIN projects p ON i.project_id = p.id
  LEFT JOIN users ru ON i.raised_by = ru.id
  LEFT JOIN vendors v ON COALESCE(i.against_vendor_id, p.vendor_id) = v.id
  LEFT JOIN users au ON i.assigned_to = au.id
`;

async function hydrateIssues(rows, { includeAudit = false } = {}) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const ph = ids.map(() => '?').join(',');

  const [attachments, comments] = await Promise.all([
    query(`SELECT * FROM issue_attachments WHERE issue_id IN (${ph}) ORDER BY id ASC`, ids),
    query(
      `SELECT ic.*, u.full_name AS author_name, u.email AS author_email
       FROM issue_comments ic
       LEFT JOIN users u ON ic.author_id = u.id
       WHERE ic.issue_id IN (${ph})
       ORDER BY ic.created_at ASC, ic.id ASC`,
      ids
    ),
  ]);

  const attByIssue = {};
  for (const a of attachments) {
    if (!attByIssue[a.issue_id]) attByIssue[a.issue_id] = [];
    const name = a.original_name || a.file_path;
    attByIssue[a.issue_id].push({
      id: a.id,
      name,
      originalName: a.original_name,
      filePath: a.file_path,
      sizeBytes: a.size_bytes !== null ? Number(a.size_bytes) : null,
      size: formatSize(a.size_bytes),
      type: /\.(jpg|jpeg|png|webp)$/i.test(name) ? 'image' : 'file',
    });
  }

  const comByIssue = {};
  for (const c of comments) {
    if (!comByIssue[c.issue_id]) comByIssue[c.issue_id] = [];
    comByIssue[c.issue_id].push({
      id: c.id,
      authorId: c.author_id,
      authorName: c.author_name || c.author_email || 'System',
      authorRole: c.author_role || null,
      kind: c.kind,
      isMediation: Boolean(c.is_mediation),
      body: c.body,
      createdAt: c.created_at,
    });
  }

  let auditByIssue = {};
  if (includeAudit && ids.length === 1) {
    const logs = await query(
      `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
       FROM audit_logs al
       LEFT JOIN users u ON al.actor_id = u.id
       WHERE al.entity_type = 'issue' AND al.entity_id = ?
       ORDER BY al.created_at DESC, al.id DESC`,
      [String(ids[0])]
    );
    auditByIssue[ids[0]] = logs.map((l) => ({
      id: l.id,
      actorId: l.actor_id,
      actorName: l.actor_name || l.actor_email || 'Admin',
      actorRole: l.actor_role,
      action: l.action,
      oldValue: l.old_value,
      newValue: l.new_value,
      createdAt: l.created_at,
    }));
  }

  return rows.map((r) => {
    const issueComments = comByIssue[r.id] || [];
    const issueAtts = attByIssue[r.id] || [];
    const isClosed = ['resolved', 'closed'].includes(r.status);
    return {
      id: r.id,
      issueCode: r.issue_code,
      dspId: r.issue_code,
      ref: r.project_code || r.issue_code,
      projectId: r.project_id,
      projectCode: r.project_code || null,
      projectName: r.project_title || 'General Issue',
      title: r.project_title || r.category,
      category: r.category,
      issue: r.category,
      propertyType: r.property_type || null,
      description: r.description,
      status: r.status,
      uiStatus: isClosed ? 'closed' : 'open',
      isClosed,
      raisedBy: {
        id: r.raised_by,
        name: r.raised_by_name || 'Customer',
        phone: r.raised_by_phone || null,
      },
      vendor: r.resolved_vendor_id
        ? {
            id: r.resolved_vendor_id,
            userId: r.vendor_user_id,
            companyName: r.vendor_name,
          }
        : null,
      vendorName: r.vendor_name || '—',
      assignedTo: r.assigned_to
        ? {
            id: r.assigned_to,
            name: r.assigned_admin_name || r.assigned_admin_email || `Admin #${r.assigned_to}`,
          }
        : null,
      expectedResolutionOn: r.expected_resolution_on,
      resolvedAt: r.resolved_at,
      resolvedOn: r.resolved_at ? formatDateLabel(r.resolved_at) : null,
      resolution: r.resolution_note || null,
      resolutionNote: r.resolution_note || null,
      filed: formatDateLabel(r.created_at),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      evidence: issueAtts,
      attachments: issueAtts,
      comments: issueComments,
      timeline: buildTimeline(r, issueComments),
      ...(includeAudit ? { auditTrail: auditByIssue[r.id] || [] } : {}),
    };
  });
}

async function getHydratedIssue(issueId, opts = {}) {
  const row = await queryOne(`${ISSUE_BASE_SELECT} WHERE i.id = ? LIMIT 1`, [issueId]);
  if (!row) return null;
  const [hydrated] = await hydrateIssues([row], opts);
  return hydrated;
}

export async function createIssue(customerId, data, uploadedFiles = []) {
  const out = await withTransaction(async (conn) => {
    let project = null;
    if (data.projectCode || data.projectId) {
      const sel = data.projectCode || String(data.projectId);
      const isNum = /^\d+$/.test(sel);
      const [[p]] = await conn.query(
        isNum
          ? `SELECT p.*, v.user_id AS vendor_user_id FROM projects p JOIN vendors v ON p.vendor_id = v.id WHERE p.project_code = ? OR p.id = ? LIMIT 1`
          : `SELECT p.*, v.user_id AS vendor_user_id FROM projects p JOIN vendors v ON p.vendor_id = v.id WHERE p.project_code = ? LIMIT 1`,
        isNum ? [sel, Number(sel)] : [sel]
      );
      if (!p) throw notFound('Project not found');
      if (p.customer_id !== customerId) throw forbidden('You do not have access to this project');
      project = p;
    }

    const tempCode = `DSP-TMP-${crypto.randomBytes(4).toString('hex')}`;
    const [ins] = await conn.query(
      `INSERT INTO issues (issue_code, project_id, raised_by, against_vendor_id, category, description, status)
       VALUES (?, ?, ?, ?, ?, ?, 'open')`,
      [
        tempCode,
        project?.id || null,
        customerId,
        project?.vendor_id || null,
        data.category,
        data.description,
      ]
    );
    const issueId = ins.insertId;
    const issueCode = `DSP-${String(issueId).padStart(5, '0')}`;
    await conn.query('UPDATE issues SET issue_code = ? WHERE id = ?', [issueCode, issueId]);

    for (const file of uploadedFiles || []) {
      await conn.query(
        `INSERT INTO issue_attachments (issue_id, file_path, original_name, size_bytes)
         VALUES (?, ?, ?, ?)`,
        [issueId, relPath(file), file.originalname, file.size ?? null]
      );
    }

    await conn.query(
      `INSERT INTO issue_comments (issue_id, author_id, author_role, kind, body)
       VALUES (?, ?, 'customer', 'status_change', ?)`,
      [issueId, customerId, `Issue filed (${data.category})`]
    );

    return {
      issueId,
      issueCode,
      projectCode: project?.project_code || null,
      vendorUserId: project?.vendor_user_id || null,
    };
  });

  const projectSuffix = out.projectCode ? ` on project ${out.projectCode}` : '';
  await safeNotify(() =>
    notifyAdmins('issues.manage', {
      templateKey: 'issue.created',
      substitutions: {
        issueCode: out.issueCode,
        category: data.category,
        projectSuffix,
      },
      data: { issueId: out.issueId, issueCode: out.issueCode, projectCode: out.projectCode },
    })
  );

  if (out.vendorUserId) {
    await safeNotify(() =>
      notify({
        userId: out.vendorUserId,
        templateKey: 'issue.created',
        channels: ['in_app'],
        substitutions: {
          issueCode: out.issueCode,
          category: data.category,
          projectSuffix,
        },
        data: { issueId: out.issueId, issueCode: out.issueCode, projectCode: out.projectCode },
      })
    );
  }

  return getHydratedIssue(out.issueId);
}

export async function listMyIssues(user, { status, projectCode, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (user.activeRole === 'vendor') {
    const vendor = await queryOne('SELECT id FROM vendors WHERE user_id = ? LIMIT 1', [user.id]);
    if (!vendor) throw forbidden('Vendor profile not found');
    where = '(i.against_vendor_id = ? OR p.vendor_id = ? OR i.raised_by = ?)';
    params.push(vendor.id, vendor.id, user.id);
  } else {
    where = '(i.raised_by = ? OR p.customer_id = ?)';
    params.push(user.id, user.id);
  }

  if (status) {
    if (status === 'open') {
      where += " AND i.status IN ('open', 'under_review', 'reopened')";
    } else if (status === 'closed') {
      where += " AND i.status IN ('resolved', 'closed')";
    } else {
      where += ' AND i.status = ?';
      params.push(status);
    }
  }
  if (projectCode) {
    where += ' AND p.project_code = ?';
    params.push(projectCode);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM issues i LEFT JOIN projects p ON i.project_id = p.id WHERE ${where}`,
    params
  );

  const rows = await query(
    `${ISSUE_BASE_SELECT}
     WHERE ${where}
     ORDER BY i.created_at DESC, i.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const items = await hydrateIssues(rows);
  return { items, total: Number(countRow?.total || 0) };
}

async function assertUserCanAccessIssue(user, issueRow) {
  if (!issueRow) throw notFound('Issue not found');
  if (issueRow.raised_by === user.id || issueRow.project_customer_id === user.id) return 'customer';
  if (issueRow.vendor_user_id === user.id) return 'vendor';
  if (await userHasIssuesManagePerm(user.id)) return 'admin';
  throw forbidden('You do not have access to this issue');
}

export async function getIssueDetail(user, issueId) {
  const row = await queryOne(`${ISSUE_BASE_SELECT} WHERE i.id = ? LIMIT 1`, [issueId]);
  const actorRole = await assertUserCanAccessIssue(user, row);
  return getHydratedIssue(row.id, { includeAudit: actorRole === 'admin' });
}

export async function addIssueComment(user, issueId, { body }) {
  const row = await queryOne(`${ISSUE_BASE_SELECT} WHERE i.id = ? LIMIT 1`, [issueId]);
  const actorRole = await assertUserCanAccessIssue(user, row);

  await query(
    `INSERT INTO issue_comments (issue_id, author_id, author_role, kind, is_mediation, body)
     VALUES (?, ?, ?, 'comment', ?, ?)`,
    [issueId, user.id, actorRole, actorRole === 'admin' ? 1 : 0, body]
  );
  await query('UPDATE issues SET updated_at = NOW() WHERE id = ?', [issueId]);

  const summary = `${actorRole === 'admin' ? 'ZBE Support' : actorRole === 'vendor' ? row.vendor_name || 'Vendor' : row.raised_by_name || 'Customer'} commented: ${body.slice(0, 120)}`;

  if (actorRole !== 'customer' && row.raised_by) {
    await safeNotify(() =>
      notify({
        userId: row.raised_by,
        templateKey: 'issue.updated',
        channels: ['in_app'],
        substitutions: { issueCode: row.issue_code, summary },
        data: { issueId: row.id, issueCode: row.issue_code },
      })
    );
  }
  if (actorRole !== 'vendor' && row.vendor_user_id) {
    await safeNotify(() =>
      notify({
        userId: row.vendor_user_id,
        templateKey: 'issue.updated',
        channels: ['in_app'],
        substitutions: { issueCode: row.issue_code, summary },
        data: { issueId: row.id, issueCode: row.issue_code },
      })
    );
  }
  if (actorRole !== 'admin') {
    await safeNotify(() =>
      notifyAdmins('issues.manage', {
        templateKey: 'issue.updated',
        substitutions: { issueCode: row.issue_code, summary },
        data: { issueId: row.id, issueCode: row.issue_code },
      })
    );
  }

  return getHydratedIssue(issueId, { includeAudit: actorRole === 'admin' });
}

export async function reopenIssue(user, issueId, { reason } = {}) {
  const row = await queryOne(`${ISSUE_BASE_SELECT} WHERE i.id = ? LIMIT 1`, [issueId]);
  const actorRole = await assertUserCanAccessIssue(user, row);
  if (actorRole === 'vendor') {
    throw forbidden('Only the customer or an admin can reopen an issue');
  }
  if (!['resolved', 'closed'].includes(row.status)) {
    throw badRequest(`Only resolved or closed issues can be reopened (current status: "${row.status}")`);
  }

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE issues SET status = 'open', resolved_at = NULL, updated_at = NOW() WHERE id = ?`,
      [issueId]
    );
    await conn.query(
      `INSERT INTO issue_comments (issue_id, author_id, author_role, kind, body)
       VALUES (?, ?, ?, 'status_change', ?)`,
      [
        issueId,
        user.id,
        actorRole,
        reason ? `Issue reopened: ${reason}` : 'Issue reopened by customer',
      ]
    );
  });

  const summary = reason ? `Issue reopened: ${reason}` : 'Issue was reopened by customer';
  await safeNotify(() =>
    notifyAdmins('issues.manage', {
      templateKey: 'issue.updated',
      substitutions: { issueCode: row.issue_code, summary },
      data: { issueId: row.id, issueCode: row.issue_code },
    })
  );
  if (row.vendor_user_id) {
    await safeNotify(() =>
      notify({
        userId: row.vendor_user_id,
        templateKey: 'issue.updated',
        channels: ['in_app'],
        substitutions: { issueCode: row.issue_code, summary },
        data: { issueId: row.id, issueCode: row.issue_code },
      })
    );
  }

  return getHydratedIssue(issueId);
}

export async function userResolveIssue(user, issueId, { resolutionNote, note, status = 'resolved' } = {}) {
  const row = await queryOne(`${ISSUE_BASE_SELECT} WHERE i.id = ? LIMIT 1`, [issueId]);
  const actorRole = await assertUserCanAccessIssue(user, row);
  const finalNote = (resolutionNote ?? note ?? '').trim() || `Marked ${status} by ${actorRole}`;

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE issues SET status = ?, resolved_at = NOW(), resolution_note = ?, updated_at = NOW() WHERE id = ?`,
      [status, finalNote, issueId]
    );
    await conn.query(
      `INSERT INTO issue_comments (issue_id, author_id, author_role, kind, body)
       VALUES (?, ?, ?, 'status_change', ?)`,
      [issueId, user.id, actorRole, finalNote]
    );
  });

  if (actorRole !== 'customer' && row.raised_by) {
    await safeNotify(() =>
      notify({
        userId: row.raised_by,
        templateKey: 'issue.updated',
        channels: ['in_app'],
        substitutions: { issueCode: row.issue_code, summary: `Issue marked ${status}: ${finalNote}` },
        data: { issueId: row.id, issueCode: row.issue_code },
      })
    );
  }
  if (actorRole !== 'vendor' && row.vendor_user_id) {
    await safeNotify(() =>
      notify({
        userId: row.vendor_user_id,
        templateKey: 'issue.updated',
        channels: ['in_app'],
        substitutions: { issueCode: row.issue_code, summary: `Issue marked ${status}: ${finalNote}` },
        data: { issueId: row.id, issueCode: row.issue_code },
      })
    );
  }

  return getHydratedIssue(issueId);
}

// ============ ADMIN ISSUE MANAGEMENT ============

export async function adminIssuesSummary() {
  const row = await queryOne(
    `SELECT
       COUNT(*) AS total_count,
       SUM(CASE WHEN status IN ('open', 'reopened') THEN 1 ELSE 0 END) AS open_count,
       SUM(CASE WHEN status = 'under_review' THEN 1 ELSE 0 END) AS under_review_count,
       SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolved_count,
       SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) AS closed_count,
       SUM(CASE WHEN assigned_to IS NULL AND status IN ('open', 'under_review', 'reopened') THEN 1 ELSE 0 END) AS unassigned_count
     FROM issues`
  );
  return {
    totalCount: Number(row?.total_count || 0),
    openCount: Number(row?.open_count || 0),
    underReviewCount: Number(row?.under_review_count || 0),
    resolvedCount: Number(row?.resolved_count || 0),
    closedCount: Number(row?.closed_count || 0),
    unassignedCount: Number(row?.unassigned_count || 0),
  };
}

export async function adminListAssignees() {
  const rows = await query(
    `SELECT DISTINCT u.id, u.full_name, u.email
     FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id
     WHERE r.is_admin = 1 AND u.status = 'active'
     ORDER BY u.full_name ASC, u.id ASC`
  );
  return rows.map((u) => ({
    id: u.id,
    fullName: u.full_name || u.email,
    email: u.email,
  }));
}

export async function adminListIssues({ status, category, assignedTo, projectCode, search, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (status) {
    where += ' AND i.status = ?';
    params.push(status);
  }
  if (category) {
    where += ' AND i.category = ?';
    params.push(category);
  }
  if (assignedTo) {
    where += ' AND i.assigned_to = ?';
    params.push(assignedTo);
  }
  if (projectCode) {
    where += ' AND p.project_code = ?';
    params.push(projectCode);
  }
  if (search) {
    const like = `%${search.trim()}%`;
    where += ` AND (i.issue_code LIKE ? OR i.category LIKE ? OR i.description LIKE ? OR p.project_code LIKE ? OR ru.full_name LIKE ? OR v.company_name LIKE ?)`;
    params.push(like, like, like, like, like, like);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total
     FROM issues i
     LEFT JOIN projects p ON i.project_id = p.id
     LEFT JOIN users ru ON i.raised_by = ru.id
     LEFT JOIN vendors v ON COALESCE(i.against_vendor_id, p.vendor_id) = v.id
     WHERE ${where}`,
    params
  );

  const rows = await query(
    `${ISSUE_BASE_SELECT}
     WHERE ${where}
     ORDER BY FIELD(i.status, 'open', 'reopened', 'under_review', 'resolved', 'closed'), i.created_at DESC, i.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const items = await hydrateIssues(rows);
  return { items, total: Number(countRow?.total || 0) };
}

export async function adminGetIssueDetail(issueId) {
  const issue = await getHydratedIssue(issueId, { includeAudit: true });
  if (!issue) throw notFound('Issue not found');
  return issue;
}

export async function adminAssignIssue(issueId, actorId, { adminId }) {
  const targetAdmin = await queryOne(
    `SELECT u.id, u.full_name, u.email
     FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id
     WHERE u.id = ? AND r.is_admin = 1 AND u.status = 'active'
     LIMIT 1`,
    [adminId]
  );
  if (!targetAdmin) throw notFound('Target admin user not found or inactive');

  const out = await withTransaction(async (conn) => {
    const [[existing]] = await conn.query('SELECT * FROM issues WHERE id = ? FOR UPDATE', [issueId]);
    if (!existing) throw notFound('Issue not found');

    const nextStatus = existing.status === 'open' || existing.status === 'reopened' ? 'under_review' : existing.status;
    await conn.query(
      'UPDATE issues SET assigned_to = ?, status = ?, updated_at = NOW() WHERE id = ?',
      [adminId, nextStatus, issueId]
    );

    const assigneeName = targetAdmin.full_name || targetAdmin.email;
    await conn.query(
      `INSERT INTO issue_comments (issue_id, author_id, author_role, kind, body)
       VALUES (?, ?, 'admin', 'status_change', ?)`,
      [issueId, actorId, `Assigned to ${assigneeName}`]
    );

    return {
      before: { assignedTo: existing.assigned_to, status: existing.status },
      after: { assignedTo: adminId, status: nextStatus },
      issueCode: existing.issue_code,
      raisedBy: existing.raised_by,
      assigneeName,
    };
  });

  await safeNotify(() =>
    notify({
      userId: adminId,
      templateKey: 'issue.updated',
      channels: ['in_app'],
      substitutions: { issueCode: out.issueCode, summary: `You were assigned to issue ${out.issueCode}.` },
      data: { issueId, issueCode: out.issueCode },
    })
  );
  if (out.raisedBy) {
    await safeNotify(() =>
      notify({
        userId: out.raisedBy,
        templateKey: 'issue.updated',
        channels: ['in_app'],
        substitutions: { issueCode: out.issueCode, summary: `Your issue is now under review (${out.assigneeName}).` },
        data: { issueId, issueCode: out.issueCode },
      })
    );
  }

  const detail = await adminGetIssueDetail(issueId);
  return { ...out, detail };
}

export async function adminUpdateIssueStatus(issueId, actorId, { status, expectedResolutionOn, note }) {
  const out = await withTransaction(async (conn) => {
    const [[existing]] = await conn.query(
      `SELECT i.*, v.user_id AS vendor_user_id
       FROM issues i
       LEFT JOIN projects p ON i.project_id = p.id
       LEFT JOIN vendors v ON COALESCE(i.against_vendor_id, p.vendor_id) = v.id
       WHERE i.id = ? FOR UPDATE`,
      [issueId]
    );
    if (!existing) throw notFound('Issue not found');

    const resolvedAtSql = ['resolved', 'closed'].includes(status) ? 'COALESCE(resolved_at, NOW())' : 'NULL';
    await conn.query(
      `UPDATE issues
       SET status = ?,
           expected_resolution_on = COALESCE(?, expected_resolution_on),
           resolved_at = ${resolvedAtSql},
           resolution_note = COALESCE(?, resolution_note),
           updated_at = NOW()
       WHERE id = ?`,
      [status, expectedResolutionOn ?? null, ['resolved', 'closed'].includes(status) ? note || null : null, issueId]
    );

    const msg = note ? `Status changed to ${status}: ${note}` : `Status changed from ${existing.status} to ${status}`;
    await conn.query(
      `INSERT INTO issue_comments (issue_id, author_id, author_role, kind, body)
       VALUES (?, ?, 'admin', 'status_change', ?)`,
      [issueId, actorId, msg]
    );

    return {
      before: { status: existing.status, expectedResolutionOn: existing.expected_resolution_on },
      after: { status, expectedResolutionOn: expectedResolutionOn ?? existing.expected_resolution_on },
      issueCode: existing.issue_code,
      raisedBy: existing.raised_by,
      vendorUserId: existing.vendor_user_id,
      msg,
    };
  });

  for (const uid of [out.raisedBy, out.vendorUserId].filter(Boolean)) {
    await safeNotify(() =>
      notify({
        userId: uid,
        templateKey: 'issue.updated',
        channels: ['in_app'],
        substitutions: { issueCode: out.issueCode, summary: out.msg },
        data: { issueId, issueCode: out.issueCode },
      })
    );
  }

  const detail = await adminGetIssueDetail(issueId);
  return { ...out, detail };
}

export async function adminResolveIssue(issueId, actorId, { resolutionNote, note, status = 'resolved' } = {}) {
  const finalNote = (resolutionNote ?? note ?? '').trim() || `Issue ${status} by ZBE Support`;
  return adminUpdateIssueStatus(issueId, actorId, { status, note: finalNote });
}

export async function adminMediateIssue(issueId, actorId, { body, message, expectedResolutionOn }) {
  const text = (body ?? message ?? '').trim();

  const out = await withTransaction(async (conn) => {
    const [[existing]] = await conn.query(
      `SELECT i.*, v.user_id AS vendor_user_id
       FROM issues i
       LEFT JOIN projects p ON i.project_id = p.id
       LEFT JOIN vendors v ON COALESCE(i.against_vendor_id, p.vendor_id) = v.id
       WHERE i.id = ? FOR UPDATE`,
      [issueId]
    );
    if (!existing) throw notFound('Issue not found');

    const nextStatus = existing.status === 'open' || existing.status === 'reopened' ? 'under_review' : existing.status;
    await conn.query(
      `UPDATE issues
       SET status = ?,
           expected_resolution_on = COALESCE(?, expected_resolution_on),
           updated_at = NOW()
       WHERE id = ?`,
      [nextStatus, expectedResolutionOn ?? null, issueId]
    );

    await conn.query(
      `INSERT INTO issue_comments (issue_id, author_id, author_role, kind, is_mediation, body)
       VALUES (?, ?, 'admin', 'comment', 1, ?)`,
      [issueId, actorId, text]
    );

    return {
      before: { status: existing.status },
      after: { status: nextStatus, mediationComment: text },
      issueCode: existing.issue_code,
      raisedBy: existing.raised_by,
      vendorUserId: existing.vendor_user_id,
    };
  });

  const summary = `ZBE Mediation: ${text.slice(0, 140)}`;
  for (const uid of [out.raisedBy, out.vendorUserId].filter(Boolean)) {
    await safeNotify(() =>
      notify({
        userId: uid,
        templateKey: 'issue.updated',
        channels: ['in_app'],
        substitutions: { issueCode: out.issueCode, summary },
        data: { issueId, issueCode: out.issueCode },
      })
    );
  }

  const detail = await adminGetIssueDetail(issueId);
  return { ...out, detail };
}

// ============ SUPPORT TICKETS (HelpSupport & ContactUs) ============

export async function createSupportTicket(userId, { subject, message }, file = null) {
  const attachmentPath = file ? relPath(file) : null;
  const res = await query(
    `INSERT INTO support_tickets (user_id, subject, message, attachment_path, status, created_at)
     VALUES (?, ?, ?, ?, 'open', NOW())`,
    [userId, subject, message, attachmentPath]
  );

  const ticket = await queryOne('SELECT * FROM support_tickets WHERE id = ?', [res.insertId]);

  await safeNotify(() =>
    notifyAdmins('issues.manage', {
      templateKey: 'support.ticket_created',
      substitutions: { ticketId: String(ticket.id), subject },
      data: { ticketId: ticket.id, subject },
    })
  );

  return {
    id: ticket.id,
    userId: ticket.user_id,
    subject: ticket.subject,
    message: ticket.message,
    attachmentPath: ticket.attachment_path,
    status: ticket.status,
    adminReply: ticket.admin_reply || null,
    repliedAt: ticket.replied_at || null,
    createdAt: ticket.created_at,
  };
}

export async function listMySupportTickets(userId) {
  const rows = await query(
    `SELECT st.*, u.full_name AS replied_by_name
     FROM support_tickets st
     LEFT JOIN users u ON st.replied_by = u.id
     WHERE st.user_id = ?
     ORDER BY st.created_at ASC, st.id ASC`,
    [userId]
  );
  return rows.map((t) => ({
    id: t.id,
    subject: t.subject,
    message: t.message,
    attachmentPath: t.attachment_path || null,
    status: t.status,
    adminReply: t.admin_reply || null,
    repliedByName: t.replied_by_name || null,
    repliedAt: t.replied_at || null,
    createdAt: t.created_at,
  }));
}

export async function adminListSupportTickets({ status, search, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (status) {
    where += ' AND st.status = ?';
    params.push(status);
  }
  if (search) {
    const like = `%${search.trim()}%`;
    where += ' AND (st.subject LIKE ? OR st.message LIKE ? OR u.full_name LIKE ? OR u.phone LIKE ?)';
    params.push(like, like, like, like);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM support_tickets st LEFT JOIN users u ON st.user_id = u.id WHERE ${where}`,
    params
  );

  const rows = await query(
    `SELECT st.*, u.full_name AS user_name, u.phone AS user_phone, u.email AS user_email,
            ru.full_name AS replied_by_name
     FROM support_tickets st
     LEFT JOIN users u ON st.user_id = u.id
     LEFT JOIN users ru ON st.replied_by = ru.id
     WHERE ${where}
     ORDER BY FIELD(st.status, 'open', 'in_progress', 'closed'), st.created_at DESC, st.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map((t) => ({
      id: t.id,
      userId: t.user_id,
      userName: t.user_name || 'User',
      userPhone: t.user_phone || null,
      userEmail: t.user_email || null,
      subject: t.subject,
      message: t.message,
      attachmentPath: t.attachment_path || null,
      status: t.status,
      adminReply: t.admin_reply || null,
      repliedByName: t.replied_by_name || null,
      repliedAt: t.replied_at || null,
      createdAt: t.created_at,
      updatedAt: t.updated_at,
    })),
    total: Number(countRow?.total || 0),
  };
}

export async function adminUpdateSupportTicket(ticketId, adminId, { status, adminReply }) {
  const existing = await queryOne('SELECT * FROM support_tickets WHERE id = ? LIMIT 1', [ticketId]);
  if (!existing) throw notFound('Support ticket not found');

  const nextStatus = status || (adminReply ? (existing.status === 'open' ? 'in_progress' : existing.status) : existing.status);
  const nextReply = adminReply !== undefined ? adminReply : existing.admin_reply;

  await query(
    `UPDATE support_tickets
     SET status = ?,
         admin_reply = ?,
         replied_by = IF(? IS NOT NULL, ?, replied_by),
         replied_at = IF(? IS NOT NULL, NOW(), replied_at),
         updated_at = NOW()
     WHERE id = ?`,
    [nextStatus, nextReply, adminReply ?? null, adminId, adminReply ?? null, ticketId]
  );

  if (existing.user_id) {
    await safeNotify(() =>
      notify({
        userId: existing.user_id,
        templateKey: 'support.ticket_replied',
        channels: ['in_app'],
        substitutions: {
          ticketId: String(ticketId),
          subject: existing.subject,
          status: nextStatus,
        },
        data: { ticketId, status: nextStatus },
      })
    );
  }

  const updated = await queryOne(
    `SELECT st.*, u.full_name AS user_name, u.phone AS user_phone, ru.full_name AS replied_by_name
     FROM support_tickets st
     LEFT JOIN users u ON st.user_id = u.id
     LEFT JOIN users ru ON st.replied_by = ru.id
     WHERE st.id = ? LIMIT 1`,
    [ticketId]
  );

  return {
    before: { status: existing.status, adminReply: existing.admin_reply },
    after: { status: updated.status, adminReply: updated.admin_reply },
    ticket: {
      id: updated.id,
      userId: updated.user_id,
      userName: updated.user_name || 'User',
      userPhone: updated.user_phone || null,
      subject: updated.subject,
      message: updated.message,
      attachmentPath: updated.attachment_path || null,
      status: updated.status,
      adminReply: updated.admin_reply || null,
      repliedByName: updated.replied_by_name || null,
      repliedAt: updated.replied_at || null,
      createdAt: updated.created_at,
      updatedAt: updated.updated_at,
    },
  };
}

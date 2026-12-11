import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, forbidden, conflict } from '../../utils/response.js';
import { relPath } from '../../middlewares/upload.js';
import { getNumber } from '../../services/settings.js';
import { notify, notifyAdmins } from '../../services/notify.js';
import { sendOtp as sendOtpAdapter } from '../../adapters/sms.js';
import { recomputeVendorPerformance } from '../reviews/service.js';

function otpCipherKey() {
  return crypto.createHash('sha256').update(String(env.jwtSecret)).digest();
}

function encryptOtp(otp) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', otpCipherKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(otp), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptOtp(payload) {
  if (!payload) return null;
  try {
    const [ivHex, tagHex, dataHex] = String(payload).split(':');
    if (!ivHex || !tagHex || !dataHex) return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', otpCipherKey(), Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const dec = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
    return dec.toString('utf8');
  } catch {
    return null;
  }
}

function generateNumericOtp(length = 4) {
  const len = Math.max(4, Math.min(8, Number(length) || 4));
  const max = 10 ** len;
  return String(crypto.randomInt(0, max)).padStart(len, '0');
}

function projectWhereByCodeOrId(codeOrId, alias = 'p') {
  const s = String(codeOrId).trim();
  if (/^\d+$/.test(s)) {
    return { clause: `(${alias}.project_code = ? OR ${alias}.id = ?)`, params: [s, Number(s)] };
  }
  return { clause: `${alias}.project_code = ?`, params: [s] };
}

async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error('[completion.notify]', err.message);
  }
}

async function userHasProjectManagePerm(userId) {
  const row = await queryOne(
    `SELECT 1 FROM user_roles ur
     JOIN roles r ON ur.role_id = r.id
     JOIN role_permissions rp ON r.id = rp.role_id
     JOIN permissions p ON rp.permission_id = p.id
     WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'projects.manage'
     LIMIT 1`,
    [userId]
  );
  return Boolean(row);
}

function collectUploadedFiles(filesInput) {
  if (!filesInput) return [];
  if (Array.isArray(filesInput)) {
    return filesInput.map((f) => ({
      file: f,
      docType: f.mimetype?.startsWith('image/') ? 'installation_photo' : 'completion',
    }));
  }
  const out = [];
  for (const f of filesInput.photos || []) {
    out.push({ file: f, docType: f.mimetype?.startsWith('image/') ? 'installation_photo' : 'completion' });
  }
  for (const f of filesInput.documents || []) {
    out.push({ file: f, docType: 'completion' });
  }
  for (const f of filesInput.files || []) {
    out.push({ file: f, docType: f.mimetype?.startsWith('image/') ? 'installation_photo' : 'completion' });
  }
  return out;
}

export async function requestCompletion(vendorId, userId, codeOrId, data = {}, filesInput = null) {
  const [otpLength, expiryHours, maxAttempts] = await Promise.all([
    getNumber('otp_length', 4),
    getNumber('completion_otp_expiry_hours', 24),
    getNumber('otp_max_attempts', 5),
  ]);

  const uploaded = collectUploadedFiles(filesInput);
  const otp = generateNumericOtp(otpLength);
  const codeHash = await bcrypt.hash(otp, 10);
  const otpEncrypted = encryptOtp(otp);
  const expiresAt = new Date(Date.now() + Math.max(1, expiryHours) * 3600 * 1000);

  const out = await withTransaction(async (conn) => {
    const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
    const [[project]] = await conn.query(
      `SELECT p.*, cu.phone AS customer_phone, cu.full_name AS customer_name,
              v.company_name AS vendor_name
       FROM projects p
       JOIN users cu ON p.customer_id = cu.id
       JOIN vendors v ON p.vendor_id = v.id
       WHERE ${clause}
       FOR UPDATE`,
      params
    );

    if (!project) throw notFound('Project not found');
    if (project.vendor_id !== vendorId) throw forbidden('You do not own this project');
    if (project.status === 'completed') throw conflict('Project is already completed');
    if (project.status === 'cancelled') throw badRequest('Cancelled project cannot be completed');

    let updateId = null;
    if (data.note) {
      const [updIns] = await conn.query(
        `INSERT INTO project_updates (project_id, author_id, title, description, progress_pct)
         VALUES (?, ?, 'Completion Handover Requested', ?, 100)`,
        [project.id, userId, data.note]
      );
      updateId = updIns.insertId;
    }

    for (const item of uploaded) {
      await conn.query(
        `INSERT INTO project_documents
         (project_id, update_id, doc_type, title, file_path, original_name, mime_type, size_bytes, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          project.id,
          updateId,
          item.docType,
          item.docType === 'installation_photo' ? 'Completion Site Photo' : 'Completion Handover Document',
          relPath(item.file),
          item.file.originalname,
          item.file.mimetype,
          item.file.size ?? null,
          userId,
        ]
      );
    }

    const nextProgress = Math.max(Number(project.progress_pct || 0), 95);
    await conn.query(
      `UPDATE projects
       SET status = 'completion_requested',
           progress_pct = ?,
           completion_requested_at = NOW(),
           completion_note = COALESCE(?, completion_note),
           otp_withheld_reason = NULL,
           otp_withheld_at = NULL,
           updated_at = NOW()
       WHERE id = ?`,
      [nextProgress, data.note || null, project.id]
    );

    await conn.query(
      `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
       VALUES (?, ?, 'completion_requested', ?, ?)`,
      [
        project.id,
        project.status,
        (data.note ? `Completion requested: ${data.note}` : 'Vendor marked installation complete and requested customer OTP handover').slice(0, 500),
        userId,
      ]
    );

    await conn.query(
      `UPDATE completion_otps
       SET invalidated_at = NOW(), otp_encrypted = NULL
       WHERE project_id = ? AND verified_at IS NULL AND invalidated_at IS NULL`,
      [project.id]
    );

    const [otpIns] = await conn.query(
      `INSERT INTO completion_otps (project_id, code_hash, otp_encrypted, expires_at, max_attempts)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR), ?)`,
      [project.id, codeHash, otpEncrypted, Math.max(1, expiryHours), maxAttempts]
    );

    return {
      projectId: project.id,
      projectCode: project.project_code,
      title: project.title,
      customerId: project.customer_id,
      customerPhone: project.customer_phone,
      otpId: otpIns.insertId,
      progressPct: nextProgress,
      documentsUploaded: uploaded.length,
    };
  });

  if (out.customerPhone) {
    try {
      await sendOtpAdapter(out.customerPhone, otp, 'completion');
    } catch (err) {
      console.error('[completion.sms]', err.message);
    }
  }

  await safeNotify(() =>
    notify({
      userId: out.customerId,
      templateKey: 'completion.requested',
      channels: ['in_app', 'sms'],
      substitutions: {
        projectCode: out.projectCode,
        title: out.title,
        otp,
      },
      data: {
        projectId: out.projectId,
        projectCode: out.projectCode,
      },
    })
  );

  // IMPORTANT: Never return OTP to the vendor!
  return {
    projectCode: out.projectCode,
    status: 'completion_requested',
    progressPct: out.progressPct,
    expiresAt,
    maxAttempts,
    documentsUploaded: out.documentsUploaded,
  };
}

export async function resendCompletionOtp(vendorId, userId, codeOrId) {
  const [otpLength, expiryHours, maxAttempts, cooldownSeconds] = await Promise.all([
    getNumber('otp_length', 4),
    getNumber('completion_otp_expiry_hours', 24),
    getNumber('otp_max_attempts', 5),
    getNumber('otp_resend_cooldown_seconds', 30),
  ]);

  const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
  const project = await queryOne(
    `SELECT p.*, cu.phone AS customer_phone
     FROM projects p
     JOIN users cu ON p.customer_id = cu.id
     WHERE ${clause}
     LIMIT 1`,
    params
  );

  if (!project) throw notFound('Project not found');
  if (project.vendor_id !== vendorId) throw forbidden('You do not own this project');
  if (project.status === 'completed') throw conflict('Project is already completed');
  if (project.status === 'cancelled') throw badRequest('Cancelled project cannot be completed');

  const latest = await queryOne(
    `SELECT id, created_at, TIMESTAMPDIFF(SECOND, created_at, NOW()) AS elapsed_seconds
     FROM completion_otps
     WHERE project_id = ? AND verified_at IS NULL
     ORDER BY id DESC LIMIT 1`,
    [project.id]
  );

  if (latest && cooldownSeconds > 0) {
    const elapsedSeconds = Number(latest.elapsed_seconds ?? 0);
    if (elapsedSeconds < cooldownSeconds) {
      const resendInSeconds = Math.max(1, cooldownSeconds - elapsedSeconds);
      throw badRequest(`Please wait ${resendInSeconds} seconds before resending completion OTP`, [
        { field: 'otp', code: 'OTP_COOLDOWN', resendInSeconds },
      ]);
    }
  }

  const otp = generateNumericOtp(otpLength);
  const codeHash = await bcrypt.hash(otp, 10);
  const otpEncrypted = encryptOtp(otp);
  const expiresAt = new Date(Date.now() + Math.max(1, expiryHours) * 3600 * 1000);

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE completion_otps
       SET invalidated_at = NOW(), otp_encrypted = NULL
       WHERE project_id = ? AND verified_at IS NULL AND invalidated_at IS NULL`,
      [project.id]
    );

    await conn.query(
      `INSERT INTO completion_otps (project_id, code_hash, otp_encrypted, expires_at, max_attempts)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR), ?)`,
      [project.id, codeHash, otpEncrypted, Math.max(1, expiryHours), maxAttempts]
    );

    if (project.status !== 'completion_requested') {
      await conn.query(
        `UPDATE projects SET status = 'completion_requested', otp_withheld_reason = NULL, otp_withheld_at = NULL, updated_at = NOW() WHERE id = ?`,
        [project.id]
      );
      await conn.query(
        `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
         VALUES (?, ?, 'completion_requested', 'Vendor resent completion handover OTP', ?)`,
        [project.id, project.status, userId]
      );
    }
  });

  if (project.customer_phone) {
    try {
      await sendOtpAdapter(project.customer_phone, otp, 'completion');
    } catch (err) {
      console.error('[completion.resend.sms]', err.message);
    }
  }

  await safeNotify(() =>
    notify({
      userId: project.customer_id,
      templateKey: 'completion.requested',
      channels: ['in_app', 'sms'],
      substitutions: {
        projectCode: project.project_code,
        title: project.title,
        otp,
      },
      data: {
        projectId: project.id,
        projectCode: project.project_code,
      },
    })
  );

  // IMPORTANT: Never return OTP to the vendor!
  return {
    projectCode: project.project_code,
    status: 'completion_requested',
    expiresAt,
    maxAttempts,
    cooldownSeconds,
  };
}

export async function getCompletionDetail(user, codeOrId) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
  const project = await queryOne(
    `SELECT p.*, v.user_id AS vendor_user_id, v.company_name AS vendor_name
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
    throw forbidden('You do not have access to this project');
  }

  const [docs, latestOtp, dlp, review] = await Promise.all([
    query(
      `SELECT id, doc_type, title, file_path, original_name, mime_type, size_bytes, created_at
       FROM project_documents
       WHERE project_id = ? AND doc_type IN ('completion', 'installation_photo', 'warranty', 'milestone_proof')
       ORDER BY created_at DESC, id DESC`,
      [project.id]
    ),
    queryOne(
      `SELECT id, expires_at, (expires_at < NOW()) AS is_expired, attempts, max_attempts, verified_at, invalidated_at, created_at
       FROM completion_otps
       WHERE project_id = ?
       ORDER BY id DESC LIMIT 1`,
      [project.id]
    ),
    queryOne('SELECT * FROM dlp_records WHERE project_id = ? LIMIT 1', [project.id]),
    queryOne('SELECT id, rating_overall, created_at FROM reviews WHERE project_id = ? LIMIT 1', [project.id]),
  ]);

  const mapDoc = (d) => ({
    id: d.id,
    docType: d.doc_type,
    title: d.title,
    filePath: d.file_path,
    originalName: d.original_name,
    mimeType: d.mime_type,
    sizeBytes: d.size_bytes !== null ? Number(d.size_bytes) : null,
    createdAt: d.created_at,
  });

  const mapped = docs.map(mapDoc);
  const isOtpActive = Boolean(latestOtp && !latestOtp.verified_at && !latestOtp.invalidated_at);
  const isExpired = latestOtp ? Boolean(latestOtp.is_expired) : false;
  const isLocked = latestOtp ? Number(latestOtp.attempts) >= Number(latestOtp.max_attempts) : false;

  // Note: NEVER include OTP in this endpoint (shared with vendor/admin). Customer uses GET /completion/:code/otp.
  return {
    projectCode: project.project_code,
    title: project.title,
    status: project.status,
    progressPct: Number(project.progress_pct || 0),
    completionRequestedAt: project.completion_requested_at || null,
    completionNote: project.completion_note || null,
    completedAt: project.completed_at || null,
    otpWithheldReason: project.otp_withheld_reason || null,
    otpWithheldAt: project.otp_withheld_at || null,
    completionDocs: mapped.filter((d) => d.docType !== 'installation_photo'),
    installationPhotos: mapped.filter((d) => d.docType === 'installation_photo'),
    otpStatus: latestOtp
      ? {
          hasActiveOtp: isOtpActive && !isExpired && !isLocked,
          expiresAt: latestOtp.expires_at,
          isExpired,
          attempts: Number(latestOtp.attempts),
          maxAttempts: Number(latestOtp.max_attempts),
          remainingAttempts: Math.max(0, Number(latestOtp.max_attempts) - Number(latestOtp.attempts)),
          isLocked,
          verifiedAt: latestOtp.verified_at,
          invalidatedAt: latestOtp.invalidated_at,
          createdAt: latestOtp.created_at,
        }
      : null,
    dlp: dlp
      ? {
          id: dlp.id,
          startsOn: dlp.starts_on,
          endsOn: dlp.ends_on,
          status: dlp.status,
        }
      : null,
    hasReview: Boolean(review),
    reviewId: review?.id || null,
  };
}

export async function getCustomerCompletionOtp(customerId, codeOrId) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
  const project = await queryOne(`SELECT id, project_code, customer_id, status FROM projects p WHERE ${clause} LIMIT 1`, params);
  if (!project) throw notFound('Project not found');
  if (project.customer_id !== customerId) throw forbidden('You do not have access to this project OTP');

  const otpLength = await getNumber('otp_length', 4);
  const otpRow = await queryOne(
    `SELECT *, (expires_at < NOW()) AS is_expired FROM completion_otps
     WHERE project_id = ? AND verified_at IS NULL AND invalidated_at IS NULL
     ORDER BY id DESC LIMIT 1`,
    [project.id]
  );

  if (!otpRow) {
    return {
      projectCode: project.project_code,
      status: project.status,
      otpLength,
      hasActiveOtp: false,
      otp: null,
      expiresAt: null,
      isExpired: false,
      isLocked: false,
      attempts: 0,
      maxAttempts: 0,
    };
  }

  const isExpired = Boolean(otpRow.is_expired);
  const isLocked = Number(otpRow.attempts) >= Number(otpRow.max_attempts);
  const plainOtp = !isExpired && !isLocked ? decryptOtp(otpRow.otp_encrypted) : null;

  return {
    projectCode: project.project_code,
    status: project.status,
    otpLength,
    hasActiveOtp: !isExpired && !isLocked && Boolean(plainOtp),
    otp: plainOtp,
    expiresAt: otpRow.expires_at,
    isExpired,
    isLocked,
    attempts: Number(otpRow.attempts),
    maxAttempts: Number(otpRow.max_attempts),
    remainingAttempts: Math.max(0, Number(otpRow.max_attempts) - Number(otpRow.attempts)),
    createdAt: otpRow.created_at,
  };
}

export async function withholdCompletionOtp(customerId, codeOrId, { reason }) {
  const out = await withTransaction(async (conn) => {
    const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
    const [[project]] = await conn.query(
      `SELECT p.*, v.user_id AS vendor_user_id
       FROM projects p
       JOIN vendors v ON p.vendor_id = v.id
       WHERE ${clause}
       FOR UPDATE`,
      params
    );

    if (!project) throw notFound('Project not found');
    if (project.customer_id !== customerId) throw forbidden('You do not have access to this project');
    if (project.status === 'completed') throw conflict('Completed project cannot be withheld');
    if (project.status === 'cancelled') throw badRequest('Cancelled project cannot be updated');

    const nextStatus = project.status === 'completion_requested' ? 'in_progress' : project.status;
    await conn.query(
      `UPDATE projects
       SET status = ?,
           otp_withheld_reason = ?,
           otp_withheld_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [nextStatus, reason, project.id]
    );

    await conn.query(
      `UPDATE completion_otps
       SET invalidated_at = NOW(), otp_encrypted = NULL
       WHERE project_id = ? AND verified_at IS NULL AND invalidated_at IS NULL`,
      [project.id]
    );

    await conn.query(
      `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
       VALUES (?, ?, ?, ?, ?)`,
      [project.id, project.status, nextStatus, `Customer withheld completion OTP: ${reason}`.slice(0, 500), customerId]
    );

    return {
      projectId: project.id,
      projectCode: project.project_code,
      title: project.title,
      vendorUserId: project.vendor_user_id,
      status: nextStatus,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.vendorUserId,
      templateKey: 'completion.withheld',
      channels: ['in_app', 'sms'],
      substitutions: {
        projectCode: out.projectCode,
        title: out.title,
        reason,
      },
      data: {
        projectId: out.projectId,
        projectCode: out.projectCode,
      },
    })
  );

  return {
    projectCode: out.projectCode,
    status: out.status,
    withheld: true,
    reason,
    canRaiseIssue: true,
  };
}

export async function verifyCompletionOtp(vendorId, userId, codeOrId, { otp }) {
  const { clause, params } = projectWhereByCodeOrId(codeOrId, 'p');
  const projCheck = await queryOne(
    `SELECT p.*, v.user_id AS vendor_user_id
     FROM projects p
     JOIN vendors v ON p.vendor_id = v.id
     WHERE ${clause}
     LIMIT 1`,
    params
  );

  if (!projCheck) throw notFound('Project not found');
  if (projCheck.vendor_id !== vendorId) throw forbidden('You do not own this project');
  if (projCheck.status === 'completed') throw conflict('Project is already completed');
  if (projCheck.status === 'cancelled') throw badRequest('Cancelled project cannot be completed');

  const otpRow = await queryOne(
    `SELECT *, (expires_at < NOW()) AS is_expired FROM completion_otps
     WHERE project_id = ? AND verified_at IS NULL AND invalidated_at IS NULL
     ORDER BY id DESC LIMIT 1`,
    [projCheck.id]
  );

  if (!otpRow) {
    throw badRequest('No active completion OTP found. Please request completion approval first.');
  }
  if (Boolean(otpRow.is_expired)) {
    throw badRequest('Completion OTP has expired. Please resend a new OTP.', [
      { field: 'otp', code: 'OTP_EXPIRED', expired: true },
    ]);
  }
  if (Number(otpRow.attempts) >= Number(otpRow.max_attempts)) {
    throw badRequest('Completion OTP is locked after maximum wrong attempts. Please resend a new OTP.', [
      { field: 'otp', code: 'OTP_LOCKED', locked: true, attempts: Number(otpRow.attempts), maxAttempts: Number(otpRow.max_attempts) },
    ]);
  }

  const isValid = await bcrypt.compare(String(otp).trim(), otpRow.code_hash);
  if (!isValid) {
    // Persist failed attempt outside completion transaction so rollback cannot undo the counter
    await query('UPDATE completion_otps SET attempts = attempts + 1 WHERE id = ?', [otpRow.id]);
    const nextAttempts = Number(otpRow.attempts) + 1;
    const maxAttempts = Number(otpRow.max_attempts);
    const locked = nextAttempts >= maxAttempts;
    const remainingAttempts = Math.max(0, maxAttempts - nextAttempts);

    throw badRequest(
      locked
        ? 'Maximum wrong OTP attempts reached. OTP is locked — please resend a new completion OTP.'
        : `Invalid completion OTP. ${remainingAttempts} attempt(s) remaining.`,
      [
        {
          field: 'otp',
          code: locked ? 'OTP_LOCKED' : 'INVALID_OTP',
          locked,
          attempts: nextAttempts,
          maxAttempts,
          remainingAttempts,
        },
      ]
    );
  }

  const dlpMonths = await getNumber('dlp_months', 12);

  const out = await withTransaction(async (conn) => {
    const [[project]] = await conn.query('SELECT * FROM projects WHERE id = ? FOR UPDATE', [projCheck.id]);
    if (project.status === 'completed') throw conflict('Project is already completed');

    const [[lockedOtp]] = await conn.query('SELECT * FROM completion_otps WHERE id = ? FOR UPDATE', [otpRow.id]);
    if (!lockedOtp || lockedOtp.verified_at || lockedOtp.invalidated_at) {
      throw badRequest('Completion OTP is no longer active');
    }
    if (Number(lockedOtp.attempts) >= Number(lockedOtp.max_attempts)) {
      throw badRequest('Completion OTP is locked. Please resend a new OTP.');
    }

    await conn.query(
      'UPDATE completion_otps SET verified_at = NOW(), otp_encrypted = NULL WHERE id = ?',
      [lockedOtp.id]
    );

    await conn.query(
      `UPDATE projects
       SET status = 'completed',
           progress_pct = 100,
           completed_at = NOW(),
           otp_withheld_reason = NULL,
           otp_withheld_at = NULL,
           updated_at = NOW()
       WHERE id = ?`,
      [project.id]
    );

    // Final milestone & schedule handover
    await conn.query(
      `UPDATE project_milestones
       SET status = IF(status IN ('paid', 'verified', 'completed'), 'completed', 'due'),
           completed_at = IF(status IN ('paid', 'verified', 'completed'), COALESCE(completed_at, NOW()), completed_at)
       WHERE project_id = ? AND is_final = 1`,
      [project.id]
    );
    await conn.query(
      `UPDATE payment_schedules ps
       JOIN project_milestones pm ON ps.milestone_id = pm.id
       SET ps.status = IF(ps.status = 'upcoming', 'due', ps.status)
       WHERE ps.project_id = ? AND pm.is_final = 1`,
      [project.id]
    );

    // Release pending settlements (especially final milestone) for finance review
    const [settleRes] = await conn.query(
      `UPDATE settlements
       SET status = 'approved',
           note = COALESCE(note, 'Completion OTP verified — ready for finance release')
       WHERE project_id = ? AND status = 'pending'`,
      [project.id]
    );

    // Auto-create DLP record (default 12 months from completion)
    await conn.query(
      `INSERT INTO dlp_records (project_id, starts_on, ends_on, status)
       VALUES (?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL ? MONTH), 'active')
       ON DUPLICATE KEY UPDATE
         starts_on = VALUES(starts_on),
         ends_on = VALUES(ends_on),
         status = 'active'`,
      [project.id, dlpMonths]
    );

    const [[dlpRow]] = await conn.query('SELECT * FROM dlp_records WHERE project_id = ? LIMIT 1', [project.id]);
    const [[projAfter]] = await conn.query('SELECT completed_at FROM projects WHERE id = ?', [project.id]);

    await conn.query(
      `INSERT INTO project_status_history (project_id, from_status, to_status, remarks, actor_id)
       VALUES (?, ?, 'completed', 'Project completed via customer OTP handover', ?)`,
      [project.id, project.status, userId]
    );

    await recomputeVendorPerformance(conn, project.vendor_id);

    return {
      projectId: project.id,
      projectCode: project.project_code,
      title: project.title,
      customerId: project.customer_id,
      completedAt: projAfter.completed_at,
      settlementsApprovedCount: settleRes.affectedRows || 0,
      dlp: dlpRow
        ? {
            id: dlpRow.id,
            startsOn: dlpRow.starts_on,
            endsOn: dlpRow.ends_on,
            status: dlpRow.status,
            months: dlpMonths,
          }
        : null,
    };
  });

  await safeNotify(() =>
    notify({
      userId: out.customerId,
      templateKey: 'project.completed_customer',
      channels: ['in_app', 'sms'],
      substitutions: {
        projectCode: out.projectCode,
        title: out.title,
        dlpMonths: String(dlpMonths),
      },
      data: { projectId: out.projectId, projectCode: out.projectCode },
    })
  );

  await safeNotify(() =>
    notify({
      userId,
      templateKey: 'project.completed_vendor',
      channels: ['in_app', 'sms'],
      substitutions: {
        projectCode: out.projectCode,
        title: out.title,
      },
      data: { projectId: out.projectId, projectCode: out.projectCode },
    })
  );

  if (out.settlementsApprovedCount > 0) {
    await safeNotify(() =>
      notifyAdmins('settlements.release', {
        templateKey: 'project.completed_vendor',
        title: `Final settlement ready: ${out.projectCode}`,
        body: `Project ${out.projectCode} ("${out.title}") completed via customer OTP. Settlement is ready for release.`,
        data: { projectId: out.projectId, projectCode: out.projectCode },
      })
    );
  }

  return {
    projectCode: out.projectCode,
    status: 'completed',
    progressPct: 100,
    completedAt: out.completedAt,
    dlp: out.dlp,
    reviewEnabled: true,
  };
}

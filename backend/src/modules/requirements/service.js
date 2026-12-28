import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, forbidden } from '../../utils/response.js';
import { relPath } from '../../middlewares/upload.js';
import { getNumber } from '../../services/settings.js';
import { notify, notifyAdmins } from '../../services/notify.js';
import { computeAndStoreEligibility } from './eligibility.js';

function safeJsonParse(val, fallback = []) {
  if (!val) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function mapPurchaseModelToDb(purchaseModel = 'standard') {
  if (purchaseModel === 'resco_ppa') return 'resco';
  if (purchaseModel === 'resco' || purchaseModel === 'ppa') return purchaseModel;
  return 'none';
}

function mapDbToPurchaseModel(rescoPpa) {
  if (!rescoPpa || rescoPpa === 'none') return 'standard';
  if (rescoPpa === 'resco' || rescoPpa === 'ppa') return 'resco_ppa';
  return 'standard';
}

function hasBatterySolution(solutionTypes = []) {
  return solutionTypes.includes('battery-storage') || solutionTypes.includes('solar-battery') ? 1 : 0;
}

function formatRequirement(row) {
  if (!row) return null;
  const solutionTypes = safeJsonParse(row.solution_types, []);
  return {
    id: row.id,
    requirementCode: row.requirement_code,
    type: row.type,
    customerId: row.customer_id,
    projectId: row.project_id,
    title: row.title,
    propertyType: row.property_type,
    solutionTypes,
    includesBattery: Boolean(row.includes_battery),
    capacityPath: row.capacity_path,
    capacityKnown: row.capacity_path === 'A',
    capacityKw: row.capacity_kw !== null && row.capacity_kw !== undefined ? Number(row.capacity_kw) : null,
    locationText: row.location_text,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    latitude: row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null,
    longitude: row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null,
    notes: row.notes,
    purchaseModel: mapDbToPurchaseModel(row.resco_ppa),
    rescoPpa: row.resco_ppa,
    wantsFinancing: Boolean(row.wants_financing),
    searchRadiusKm: row.search_radius_km,
    timeline: row.timeline,
    systemType: row.system_type,
    status: row.status,
    biddingDeadline: row.bidding_deadline,
    approvedBy: row.approved_by,
    approvedAt: row.approved_at,
    cancelReason: row.cancel_reason,
    cancelDescription: row.cancel_description,
    cancelledAt: row.cancelled_at,
    cancelledBy: row.cancelled_by,
    rejectReason: row.reject_reason,
    rejectedAt: row.rejected_at,
    duplicatedFrom: row.duplicated_from,
    requirementKind: row.type === 'om' ? 'amc' : 'new',
    amcDurationMonths: row.amc_duration_months,
    amcVisitsPerYear: row.amc_visits_per_year ?? null,
    amcCoverage: safeJsonParse(row.amc_coverage, []),
    siteName: row.site_name || row.title,
    bidsCount: Number(row.bids_count || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function formatFiles(files = []) {
  return files.map((f) => ({
    id: f.id,
    requirementId: f.requirement_id,
    fileKind: f.file_kind,
    filePath: f.file_path,
    originalName: f.original_name,
    mimeType: f.mime_type,
    sizeBytes: f.size_bytes,
    createdAt: f.created_at,
  }));
}

function formatEstimation(est) {
  if (!est) return null;
  return {
    id: est.id,
    requirementId: est.requirement_id,
    feeAmount: Number(est.fee_amount || 0),
    feeStatus: est.fee_status || 'pending',
    paymentId: est.payment_id,
    status: est.status,
    avgMonthlyBill: est.avg_monthly_bill !== null && est.avg_monthly_bill !== undefined ? Number(est.avg_monthly_bill) : null,
    avgMonthlyUnits: est.avg_monthly_units !== null && est.avg_monthly_units !== undefined ? Number(est.avg_monthly_units) : null,
    recommendedKw: est.recommended_kw !== null && est.recommended_kw !== undefined ? Number(est.recommended_kw) : null,
    recommendationNote: est.recommendation_note,
    estimatedBy: est.estimated_by,
    estimatedAt: est.estimated_at,
    createdAt: est.created_at,
  };
}

async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error('[requirements.notify]', err.message);
  }
}

async function addStatusHistory(conn, { requirementId, fromStatus = null, toStatus, title, description = null, actorId = null }) {
  await conn.query(
    `INSERT INTO requirement_status_history (requirement_id, from_status, to_status, title, description, actor_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [requirementId, fromStatus, toStatus, title, description, actorId]
  );
}

/** Create a new requirement (Path A or Path B, or O&M/AMC) */
export async function createRequirement(customerId, data, uploaded = { photos: [], electricityBills: [] }) {
  const photos = uploaded.photos || [];
  const bills = uploaded.electricityBills || [];
  const isOm = data.type === 'om';

  if (!isOm && photos.length === 0) {
    throw badRequest('Validation failed', [{ field: 'photos', message: 'Please upload at least one photograph' }]);
  }

  if (!isOm && !data.capacityKnown && bills.length === 0) {
    throw badRequest('Validation failed', [
      { field: 'electricityBills', message: 'Please upload 3-6 months of electricity bills for capacity estimation' },
    ]);
  }

  const capacityPath = isOm || data.capacityKnown ? 'A' : 'B';
  const initialStatus = capacityPath === 'A' ? 'submitted' : 'awaiting_estimation';
  const estimationFee = capacityPath === 'A' ? 0 : await getNumber('capacity_estimation_fee', 0);
  const locationText = data.locationText || [data.city, data.state].filter(Boolean).join(', ');
  const includesBattery = hasBatterySolution(data.solutionTypes);

  const createdReq = await withTransaction(async (conn) => {
    if (data.projectId) {
      const [[proj]] = await conn.query('SELECT id, customer_id FROM projects WHERE id = ? LIMIT 1', [data.projectId]);
      if (!proj) throw notFound('Linked project not found');
      if (proj.customer_id !== customerId) throw forbidden('You do not own the linked project');
    }

    const [res] = await conn.query(
      `INSERT INTO requirements (
        type, customer_id, project_id, title, property_type, solution_types, includes_battery,
        capacity_path, capacity_kw, location_text, city, state, pincode, latitude, longitude,
        notes, resco_ppa, wants_financing, search_radius_km, timeline, system_type, status,
        amc_duration_months, amc_visits_per_year, amc_coverage, site_name
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.type || 'new',
        customerId,
        data.projectId || null,
        data.title,
        data.propertyType,
        JSON.stringify(data.solutionTypes),
        includesBattery,
        capacityPath,
        data.capacityKw ?? null,
        locationText,
        data.city,
        data.state,
        data.pincode || null,
        data.lat ?? null,
        data.lng ?? null,
        data.notes || null,
        mapPurchaseModelToDb(data.purchaseModel),
        data.financingRequired ? 1 : 0,
        data.searchRadius ?? null,
        data.timeline || null,
        data.systemType || null,
        initialStatus,
        data.amcDurationMonths ?? null,
        data.amcVisitsPerYear ?? null,
        data.amcCoverage ? JSON.stringify(data.amcCoverage) : null,
        data.siteName || data.title || null,
      ]
    );

    const requirementId = res.insertId;
    const requirementCode = `REQ-${1000 + requirementId}`;
    await conn.query('UPDATE requirements SET requirement_code = ? WHERE id = ?', [requirementCode, requirementId]);

    for (const file of photos) {
      await conn.query(
        `INSERT INTO requirement_files (requirement_id, file_kind, file_path, original_name, mime_type, size_bytes)
         VALUES (?, 'photo', ?, ?, ?, ?)`,
        [requirementId, relPath(file), file.originalname, file.mimetype, file.size]
      );
    }

    for (const file of bills) {
      await conn.query(
        `INSERT INTO requirement_files (requirement_id, file_kind, file_path, original_name, mime_type, size_bytes)
         VALUES (?, 'electricity_bill', ?, ?, ?, ?)`,
        [requirementId, relPath(file), file.originalname, file.mimetype, file.size]
      );
    }

    if (capacityPath === 'B') {
      await conn.query(
        `INSERT INTO capacity_estimations (requirement_id, fee_amount, fee_status, status)
         VALUES (?, ?, 'pending', 'requested')`,
        [requirementId, estimationFee]
      );
    }

    await addStatusHistory(conn, {
      requirementId,
      fromStatus: null,
      toStatus: initialStatus,
      title: 'Requirement Submitted',
      description:
        capacityPath === 'B'
          ? 'Your requirement and electricity bills were submitted for ZBE capacity estimation.'
          : 'Your system installation requirement was captured successfully.',
      actorId: customerId,
    });

    return { id: requirementId, requirementCode };
  });

  // Notify customer & admins
  await safeNotify(() =>
    notify({
      userId: customerId,
      templateKey: 'requirement.submitted',
      substitutions: { title: data.title, requirementCode: createdReq.requirementCode },
      data: { requirementId: createdReq.id, requirementCode: createdReq.requirementCode },
    })
  );

  await safeNotify(() =>
    notifyAdmins('requirements.review', {
      templateKey: 'requirement.review',
      substitutions: { title: data.title, requirementCode: createdReq.requirementCode },
      data: { requirementId: createdReq.id, requirementCode: createdReq.requirementCode },
    })
  );

  return getCustomerRequirementDetail(customerId, createdReq.id);
}

/** List customer's requirements (paged, filterable) */
export async function listCustomerRequirements(customerId, { status, type, page = 1, limit = 10 } = {}) {
  const offset = (page - 1) * limit;
  let where = 'r.customer_id = ? AND r.deleted_at IS NULL';
  const params = [customerId];

  if (status) {
    const statuses = String(status).split(',').map((s) => s.trim()).filter(Boolean);
    if (statuses.length === 1) {
      where += ' AND r.status = ?';
      params.push(statuses[0]);
    } else if (statuses.length > 1) {
      where += ` AND r.status IN (${statuses.map(() => '?').join(',')})`;
      params.push(...statuses);
    }
  }

  if (type) {
    where += ' AND r.type = ?';
    params.push(type === 'amc' ? 'om' : type);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total FROM requirements r WHERE ${where}`,
    params
  );

  const rows = await query(
    `SELECT r.*,
            (SELECT COUNT(*) FROM bids b WHERE b.requirement_id = r.id AND b.status IN ('verified','shortlisted','won')) AS bids_count
     FROM requirements r
     WHERE ${where}
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  // Attach estimation info if Path B
  const reqIds = rows.map((r) => r.id);
  let estimationsMap = {};
  if (reqIds.length > 0) {
    const estRows = await query(
      `SELECT * FROM capacity_estimations WHERE requirement_id IN (${reqIds.map(() => '?').join(',')})`,
      reqIds
    );
    for (const e of estRows) {
      estimationsMap[e.requirement_id] = formatEstimation(e);
    }
  }

  const items = rows.map((r) => ({
    ...formatRequirement(r),
    estimation: estimationsMap[r.id] || null,
  }));

  return { items, total: countRow?.total || 0 };
}

/** Fetch full detail for customer owner */
export async function getCustomerRequirementDetail(customerId, requirementId) {
  const row = await queryOne(
    `SELECT r.*,
            (SELECT COUNT(*) FROM bids b WHERE b.requirement_id = r.id AND b.status IN ('verified','shortlisted','won')) AS bids_count
     FROM requirements r
     WHERE r.id = ? AND r.deleted_at IS NULL`,
    [requirementId]
  );
  if (!row) throw notFound('Requirement not found');
  if (row.customer_id !== customerId) throw forbidden('You do not have access to this requirement');

  const [files, history, notes, estimation] = await Promise.all([
    query('SELECT * FROM requirement_files WHERE requirement_id = ? ORDER BY id ASC', [requirementId]),
    query(
      `SELECT h.*, u.full_name AS actor_name
       FROM requirement_status_history h
       LEFT JOIN users u ON h.actor_id = u.id
       WHERE h.requirement_id = ?
       ORDER BY h.created_at ASC, h.id ASC`,
      [requirementId]
    ),
    query(
      `SELECT n.id, n.requirement_id, n.author_id, n.note, n.is_internal, n.created_at,
              u.full_name AS author_name
       FROM requirement_notes n
       LEFT JOIN users u ON n.author_id = u.id
       WHERE n.requirement_id = ? AND n.is_internal = 0
       ORDER BY n.created_at ASC, n.id ASC`,
      [requirementId]
    ),
    queryOne('SELECT * FROM capacity_estimations WHERE requirement_id = ?', [requirementId]),
  ]);

  const formattedFiles = formatFiles(files);

  return {
    ...formatRequirement(row),
    files: formattedFiles,
    photos: formattedFiles.filter((f) => f.fileKind === 'photo'),
    electricityBills: formattedFiles.filter((f) => f.fileKind === 'electricity_bill'),
    statusHistory: history.map((h) => ({
      id: h.id,
      fromStatus: h.from_status,
      toStatus: h.to_status,
      title: h.title,
      description: h.description,
      actorName: h.actor_name,
      createdAt: h.created_at,
    })),
    notes: notes.map((n) => ({
      id: n.id,
      note: n.note,
      authorId: n.author_id,
      authorName: n.author_name || 'ZBE Admin',
      isInternal: Boolean(n.is_internal),
      createdAt: n.created_at,
    })),
    estimation: formatEstimation(estimation),
  };
}

/** Update customer requirement (allowed only while submitted, needs_changes, or awaiting_estimation) */
export async function updateCustomerRequirement(customerId, requirementId, data, uploaded = { photos: [], electricityBills: [] }) {
  const existing = await queryOne(
    'SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL',
    [requirementId]
  );
  if (!existing) throw notFound('Requirement not found');
  if (existing.customer_id !== customerId) throw forbidden('Not authorized to edit this requirement');

  const editableStatuses = ['submitted', 'needs_changes', 'awaiting_estimation'];
  if (!editableStatuses.includes(existing.status)) {
    throw badRequest(`Cannot edit requirement while status is "${existing.status}"`);
  }

  const nextSolutionTypes = data.solutionTypes ?? safeJsonParse(existing.solution_types, []);
  const nextCapacityKnown = data.capacityKnown !== undefined ? data.capacityKnown : existing.capacity_path === 'A';
  const nextCapacityPath = nextCapacityKnown ? 'A' : 'B';
  const nextCapacityKw = nextCapacityKnown
    ? (data.capacityKw ?? (existing.capacity_kw !== null ? Number(existing.capacity_kw) : null))
    : null;

  if (nextCapacityKnown && (!nextCapacityKw || nextCapacityKw <= 0)) {
    throw badRequest('Validation failed', [
      { field: 'capacityKw', message: 'Capacity (kW) is required when capacity is known' },
    ]);
  }

  const existingFiles = await query('SELECT file_kind FROM requirement_files WHERE requirement_id = ?', [requirementId]);
  const existingPhotosCount = existingFiles.filter((f) => f.file_kind === 'photo').length;
  const existingBillsCount = existingFiles.filter((f) => f.file_kind === 'electricity_bill').length;
  const newPhotos = uploaded.photos || [];
  const newBills = uploaded.electricityBills || [];

  if (existingPhotosCount + newPhotos.length === 0) {
    throw badRequest('Validation failed', [{ field: 'photos', message: 'At least one photograph is required' }]);
  }
  if (!nextCapacityKnown && existingBillsCount + newBills.length === 0) {
    throw badRequest('Validation failed', [
      { field: 'electricityBills', message: 'Electricity bills are required for Path B' },
    ]);
  }

  const nextCity = data.city ?? existing.city;
  const nextState = data.state ?? existing.state;
  const nextLocationText = data.locationText ?? existing.location_text ?? [nextCity, nextState].filter(Boolean).join(', ');
  const nextStatus =
    existing.status === 'needs_changes'
      ? 'under_review'
      : nextCapacityPath === 'B'
        ? 'awaiting_estimation'
        : 'submitted';
  const fee = nextCapacityPath === 'B' ? await getNumber('capacity_estimation_fee', 0) : 0;

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE requirements
       SET title = ?, property_type = ?, solution_types = ?, includes_battery = ?,
           capacity_path = ?, capacity_kw = ?, location_text = ?, city = ?, state = ?,
           pincode = ?, latitude = ?, longitude = ?, notes = ?, resco_ppa = ?,
           wants_financing = ?, search_radius_km = ?, timeline = ?, system_type = ?,
           status = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        data.title ?? existing.title,
        data.propertyType ?? existing.property_type,
        JSON.stringify(nextSolutionTypes),
        hasBatterySolution(nextSolutionTypes),
        nextCapacityPath,
        nextCapacityKw,
        nextLocationText,
        nextCity,
        nextState,
        data.pincode !== undefined ? data.pincode : existing.pincode,
        data.lat !== undefined ? data.lat : existing.latitude,
        data.lng !== undefined ? data.lng : existing.longitude,
        data.notes !== undefined ? data.notes : existing.notes,
        data.purchaseModel !== undefined ? mapPurchaseModelToDb(data.purchaseModel) : existing.resco_ppa,
        data.financingRequired !== undefined ? (data.financingRequired ? 1 : 0) : existing.wants_financing,
        data.searchRadius !== undefined ? data.searchRadius : existing.search_radius_km,
        data.timeline !== undefined ? data.timeline : existing.timeline,
        data.systemType !== undefined ? data.systemType : existing.system_type,
        nextStatus,
        requirementId,
      ]
    );

    for (const file of newPhotos) {
      await conn.query(
        `INSERT INTO requirement_files (requirement_id, file_kind, file_path, original_name, mime_type, size_bytes)
         VALUES (?, 'photo', ?, ?, ?, ?)`,
        [requirementId, relPath(file), file.originalname, file.mimetype, file.size]
      );
    }

    for (const file of newBills) {
      await conn.query(
        `INSERT INTO requirement_files (requirement_id, file_kind, file_path, original_name, mime_type, size_bytes)
         VALUES (?, 'electricity_bill', ?, ?, ?, ?)`,
        [requirementId, relPath(file), file.originalname, file.mimetype, file.size]
      );
    }

    if (nextCapacityPath === 'B') {
      const [[existingEst]] = await conn.query('SELECT id FROM capacity_estimations WHERE requirement_id = ?', [requirementId]);
      if (!existingEst) {
        await conn.query(
          `INSERT INTO capacity_estimations (requirement_id, fee_amount, fee_status, status)
           VALUES (?, ?, 'pending', 'requested')`,
          [requirementId, fee]
        );
      }
    }

    await addStatusHistory(conn, {
      requirementId,
      fromStatus: existing.status,
      toStatus: nextStatus,
      title: existing.status === 'needs_changes' ? 'Changes Submitted' : 'Requirement Updated',
      description: 'Customer updated the requirement details.',
      actorId: customerId,
    });
  });

  if (existing.status === 'needs_changes') {
    await safeNotify(() =>
      notifyAdmins('requirements.review', {
        templateKey: 'requirement.review',
        substitutions: { title: data.title ?? existing.title, requirementCode: existing.requirement_code },
        data: { requirementId, requirementCode: existing.requirement_code },
      })
    );
  }

  return getCustomerRequirementDetail(customerId, requirementId);
}

/** Delete an uploaded file from an editable requirement */
export async function deleteRequirementFile(customerId, requirementId, fileId) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');
  if (existing.customer_id !== customerId) throw forbidden('Not authorized');
  if (!['submitted', 'needs_changes', 'awaiting_estimation'].includes(existing.status)) {
    throw badRequest(`Cannot modify files while status is "${existing.status}"`);
  }

  const file = await queryOne('SELECT * FROM requirement_files WHERE id = ? AND requirement_id = ?', [fileId, requirementId]);
  if (!file) throw notFound('File not found');

  if (file.file_kind === 'photo') {
    const countRow = await queryOne(
      "SELECT COUNT(*) AS cnt FROM requirement_files WHERE requirement_id = ? AND file_kind = 'photo'",
      [requirementId]
    );
    if ((countRow?.cnt || 0) <= 1) {
      throw badRequest('At least one site photograph must remain');
    }
  }

  await query('DELETE FROM requirement_files WHERE id = ?', [fileId]);
  return { deleted: true, fileId };
}

/** Customer posts a reply note on their requirement */
export async function addCustomerNote(customerId, requirementId, note) {
  const existing = await queryOne('SELECT id, customer_id, title, requirement_code FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');
  if (existing.customer_id !== customerId) throw forbidden('Not authorized');

  const res = await query(
    `INSERT INTO requirement_notes (requirement_id, author_id, note, is_internal) VALUES (?, ?, ?, 0)`,
    [requirementId, customerId, note]
  );

  return {
    id: res.insertId,
    requirementId,
    note,
    isInternal: false,
    createdAt: new Date().toISOString(),
  };
}

/** Cancel customer requirement before vendor finalization */
export async function cancelCustomerRequirement(customerId, requirementId, { reason, description } = {}) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');
  if (existing.customer_id !== customerId) throw forbidden('Not authorized to cancel this requirement');

  if (['finalized', 'cancelled', 'rejected'].includes(existing.status)) {
    throw badRequest(`Requirement cannot be cancelled when status is "${existing.status}"`);
  }

  const finalReason = reason || 'Cancelled by customer';

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE requirements
       SET status = 'cancelled', cancel_reason = ?, cancel_description = ?, cancelled_at = NOW(), cancelled_by = ?, updated_at = NOW()
       WHERE id = ?`,
      [finalReason, description || null, customerId, requirementId]
    );

    await addStatusHistory(conn, {
      requirementId,
      fromStatus: existing.status,
      toStatus: 'cancelled',
      title: 'Requirement Cancelled',
      description: description ? `${finalReason}: ${description}` : finalReason,
      actorId: customerId,
    });
  });

  return getCustomerRequirementDetail(customerId, requirementId);
}

/** Duplicate customer requirement */
export async function duplicateCustomerRequirement(customerId, requirementId) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');
  if (existing.customer_id !== customerId) throw forbidden('Not authorized to duplicate this requirement');

  const existingFiles = await query('SELECT * FROM requirement_files WHERE requirement_id = ?', [requirementId]);
  const initialStatus = existing.capacity_path === 'B' ? 'awaiting_estimation' : 'submitted';
  const fee = existing.capacity_path === 'B' ? await getNumber('capacity_estimation_fee', 0) : 0;
  const copyTitle = existing.title.endsWith('(Copy)') ? existing.title : `${existing.title} (Copy)`.slice(0, 160);

  const duplicated = await withTransaction(async (conn) => {
    const [res] = await conn.query(
      `INSERT INTO requirements (
        type, customer_id, project_id, title, property_type, solution_types, includes_battery,
        capacity_path, capacity_kw, location_text, city, state, pincode, latitude, longitude,
        notes, resco_ppa, wants_financing, search_radius_km, timeline, system_type, status,
        duplicated_from, amc_duration_months
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        existing.type,
        customerId,
        existing.project_id,
        copyTitle,
        existing.property_type,
        typeof existing.solution_types === 'string' ? existing.solution_types : JSON.stringify(existing.solution_types),
        existing.includes_battery,
        existing.capacity_path,
        existing.capacity_path === 'A' ? existing.capacity_kw : null,
        existing.location_text,
        existing.city,
        existing.state,
        existing.pincode,
        existing.latitude,
        existing.longitude,
        existing.notes,
        existing.resco_ppa,
        existing.wants_financing,
        existing.search_radius_km,
        existing.timeline,
        existing.system_type,
        initialStatus,
        existing.id,
        existing.amc_duration_months,
      ]
    );

    const newId = res.insertId;
    const newCode = `REQ-${1000 + newId}`;
    await conn.query('UPDATE requirements SET requirement_code = ? WHERE id = ?', [newCode, newId]);

    for (const f of existingFiles) {
      await conn.query(
        `INSERT INTO requirement_files (requirement_id, file_kind, file_path, original_name, mime_type, size_bytes)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [newId, f.file_kind, f.file_path, f.original_name, f.mime_type, f.size_bytes]
      );
    }

    if (existing.capacity_path === 'B') {
      await conn.query(
        `INSERT INTO capacity_estimations (requirement_id, fee_amount, fee_status, status)
         VALUES (?, ?, 'pending', 'requested')`,
        [newId, fee]
      );
    }

    await addStatusHistory(conn, {
      requirementId: newId,
      fromStatus: null,
      toStatus: initialStatus,
      title: 'Requirement Submitted',
      description: `Duplicated from ${existing.requirement_code || `#${existing.id}`}.`,
      actorId: customerId,
    });

    return { id: newId, code: newCode };
  });

  await safeNotify(() =>
    notifyAdmins('requirements.review', {
      templateKey: 'requirement.review',
      substitutions: { title: copyTitle, requirementCode: duplicated.code },
      data: { requirementId: duplicated.id, requirementCode: duplicated.code },
    })
  );

  return getCustomerRequirementDetail(customerId, duplicated.id);
}

// ============ ADMIN SERVICE METHODS ============

export async function adminRequirementsSummary() {
  const row = await queryOne(
    `SELECT
       SUM(CASE WHEN status IN ('submitted', 'awaiting_estimation', 'under_review') THEN 1 ELSE 0 END) AS new_count,
       SUM(CASE WHEN status = 'awaiting_estimation' THEN 1 ELSE 0 END) AS awaiting_estimation_count,
       SUM(CASE WHEN status = 'needs_changes' THEN 1 ELSE 0 END) AS needs_changes_count,
       SUM(CASE WHEN status IN ('open_for_bidding', 'approved', 'bidding') THEN 1 ELSE 0 END) AS bidding_count,
       COUNT(*) AS total_count
     FROM requirements
     WHERE deleted_at IS NULL`
  );
  return {
    newCount: Number(row?.new_count || 0),
    awaitingEstimationCount: Number(row?.awaiting_estimation_count || 0),
    needsChangesCount: Number(row?.needs_changes_count || 0),
    biddingCount: Number(row?.bidding_count || 0),
    totalCount: Number(row?.total_count || 0),
  };
}

export async function adminListRequirements({
  status,
  city,
  state,
  propertyType,
  type,
  capacityPath,
  search,
  page = 1,
  limit = 10,
} = {}) {
  const offset = (page - 1) * limit;
  let where = 'r.deleted_at IS NULL';
  const params = [];

  if (status) {
    const statuses = String(status).split(',').map((s) => s.trim()).filter(Boolean);
    if (statuses.length === 1) {
      where += ' AND r.status = ?';
      params.push(statuses[0]);
    } else if (statuses.length > 1) {
      where += ` AND r.status IN (${statuses.map(() => '?').join(',')})`;
      params.push(...statuses);
    }
  }
  if (city) {
    where += ' AND LOWER(r.city) LIKE LOWER(?)';
    params.push(`%${city}%`);
  }
  if (state) {
    where += ' AND LOWER(r.state) = LOWER(?)';
    params.push(state);
  }
  if (propertyType) {
    where += ' AND r.property_type = ?';
    params.push(propertyType);
  }
  if (type) {
    where += ' AND r.type = ?';
    params.push(type === 'amc' ? 'om' : type);
  }
  if (capacityPath) {
    where += ' AND r.capacity_path = ?';
    params.push(capacityPath);
  }
  if (search) {
    const like = `%${search.trim()}%`;
    where += ' AND (r.title LIKE ? OR r.requirement_code LIKE ? OR r.city LIKE ? OR r.state LIKE ? OR u.full_name LIKE ? OR u.phone LIKE ?)';
    params.push(like, like, like, like, like, like);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total
     FROM requirements r
     JOIN users u ON r.customer_id = u.id
     WHERE ${where}`,
    params
  );

  const rows = await query(
    `SELECT r.*,
            u.full_name AS customer_name, u.phone AS customer_phone, u.email AS customer_email,
            (SELECT COUNT(*) FROM bids b WHERE b.requirement_id = r.id) AS bids_count,
            (SELECT COUNT(*) FROM requirement_vendor_eligibility rve WHERE rve.requirement_id = r.id) AS eligible_vendors_count
     FROM requirements r
     JOIN users u ON r.customer_id = u.id
     WHERE ${where}
     ORDER BY FIELD(r.status, 'submitted', 'awaiting_estimation', 'under_review', 'needs_changes', 'open_for_bidding', 'approved', 'bidding', 'finalized', 'rejected', 'cancelled', 'draft'),
              r.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const items = rows.map((r) => ({
    ...formatRequirement(r),
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    customerEmail: r.customer_email,
    eligibleVendorsCount: Number(r.eligible_vendors_count || 0),
    isNew: ['submitted', 'awaiting_estimation'].includes(r.status),
  }));

  return { items, total: countRow?.total || 0 };
}

export async function adminGetRequirementDetail(requirementId) {
  const row = await queryOne(
    `SELECT r.*,
            u.full_name AS customer_name, u.phone AS customer_phone, u.email AS customer_email,
            u.account_type AS customer_account_type,
            (SELECT COUNT(*) FROM bids b WHERE b.requirement_id = r.id) AS bids_count
     FROM requirements r
     JOIN users u ON r.customer_id = u.id
     WHERE r.id = ? AND r.deleted_at IS NULL`,
    [requirementId]
  );
  if (!row) throw notFound('Requirement not found');

  const [files, history, notes, estimation, eligibleVendors] = await Promise.all([
    query('SELECT * FROM requirement_files WHERE requirement_id = ? ORDER BY id ASC', [requirementId]),
    query(
      `SELECT h.*, u.full_name AS actor_name, u.email AS actor_email
       FROM requirement_status_history h
       LEFT JOIN users u ON h.actor_id = u.id
       WHERE h.requirement_id = ?
       ORDER BY h.created_at DESC, h.id DESC`,
      [requirementId]
    ),
    query(
      `SELECT n.*, u.full_name AS author_name, u.email AS author_email
       FROM requirement_notes n
       LEFT JOIN users u ON n.author_id = u.id
       WHERE n.requirement_id = ?
       ORDER BY n.created_at ASC, n.id ASC`,
      [requirementId]
    ),
    queryOne('SELECT * FROM capacity_estimations WHERE requirement_id = ?', [requirementId]),
    query(
      `SELECT rve.vendor_id, rve.notified_at, rve.viewed_at,
              v.company_name, v.city, v.state, v.vendor_type, v.kyc_status
       FROM requirement_vendor_eligibility rve
       JOIN vendors v ON rve.vendor_id = v.id
       WHERE rve.requirement_id = ?
       ORDER BY v.company_name ASC`,
      [requirementId]
    ),
  ]);

  const formattedFiles = formatFiles(files);

  return {
    ...formatRequirement(row),
    customer: {
      id: row.customer_id,
      fullName: row.customer_name,
      phone: row.customer_phone,
      email: row.customer_email,
      accountType: row.customer_account_type,
    },
    files: formattedFiles,
    photos: formattedFiles.filter((f) => f.fileKind === 'photo'),
    electricityBills: formattedFiles.filter((f) => f.fileKind === 'electricity_bill'),
    statusHistory: history.map((h) => ({
      id: h.id,
      fromStatus: h.from_status,
      toStatus: h.to_status,
      title: h.title,
      description: h.description,
      actorId: h.actor_id,
      actorName: h.actor_name || h.actor_email || 'System',
      createdAt: h.created_at,
    })),
    notes: notes.map((n) => ({
      id: n.id,
      note: n.note,
      authorId: n.author_id,
      authorName: n.author_name || n.author_email || `User #${n.author_id}`,
      isInternal: Boolean(n.is_internal),
      createdAt: n.created_at,
    })),
    estimation: formatEstimation(estimation),
    eligibleVendors: eligibleVendors.map((v) => ({
      vendorId: v.vendor_id,
      companyName: v.company_name,
      city: v.city,
      state: v.state,
      vendorType: v.vendor_type,
      kycStatus: v.kyc_status,
      notifiedAt: v.notified_at,
      viewedAt: v.viewed_at,
    })),
  };
}

export async function adminAddNote(requirementId, adminId, { note, isInternal = true }) {
  const existing = await queryOne('SELECT id, customer_id, title, requirement_code FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');

  const res = await query(
    `INSERT INTO requirement_notes (requirement_id, author_id, note, is_internal) VALUES (?, ?, ?, ?)`,
    [requirementId, adminId, note, isInternal ? 1 : 0]
  );

  return {
    id: res.insertId,
    requirementId,
    note,
    isInternal: Boolean(isInternal),
    createdAt: new Date().toISOString(),
  };
}

export async function adminModifyRequirement(requirementId, adminId, data) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');

  if (['finalized', 'cancelled'].includes(existing.status)) {
    throw badRequest(`Cannot modify requirement while status is "${existing.status}"`);
  }

  const nextSolutions = data.solutionTypes ?? safeJsonParse(existing.solution_types, []);
  const nextCity = data.city ?? existing.city;
  const nextState = data.state ?? existing.state;
  const nextLocation = data.locationText !== undefined ? data.locationText : existing.location_text;

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE requirements
       SET title = ?, property_type = ?, solution_types = ?, includes_battery = ?,
           capacity_kw = ?, state = ?, city = ?, location_text = ?, pincode = ?,
           timeline = ?, system_type = ?, resco_ppa = ?, wants_financing = ?,
           search_radius_km = ?, notes = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        data.title ?? existing.title,
        data.propertyType ?? existing.property_type,
        JSON.stringify(nextSolutions),
        hasBatterySolution(nextSolutions),
        data.capacityKw !== undefined ? data.capacityKw : existing.capacity_kw,
        nextState,
        nextCity,
        nextLocation,
        data.pincode !== undefined ? data.pincode : existing.pincode,
        data.timeline !== undefined ? data.timeline : existing.timeline,
        data.systemType !== undefined ? data.systemType : existing.system_type,
        data.purchaseModel !== undefined ? mapPurchaseModelToDb(data.purchaseModel) : existing.resco_ppa,
        data.wantsFinancing !== undefined ? (data.wantsFinancing ? 1 : 0) : existing.wants_financing,
        data.searchRadius !== undefined ? data.searchRadius : existing.search_radius_km,
        data.notes !== undefined ? data.notes : existing.notes,
        requirementId,
      ]
    );

    await addStatusHistory(conn, {
      requirementId,
      fromStatus: existing.status,
      toStatus: existing.status,
      title: 'Details Modified by Admin',
      description: 'Admin updated requirement specifications.',
      actorId: adminId,
    });
  });

  const updated = await adminGetRequirementDetail(requirementId);
  return { before: formatRequirement(existing), after: updated };
}

export async function adminRequestChanges(requirementId, adminId, { message }) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');

  if (['finalized', 'cancelled', 'rejected'].includes(existing.status)) {
    throw badRequest(`Cannot request changes while status is "${existing.status}"`);
  }

  await withTransaction(async (conn) => {
    await conn.query("UPDATE requirements SET status = 'needs_changes', updated_at = NOW() WHERE id = ?", [requirementId]);
    await conn.query(
      'INSERT INTO requirement_notes (requirement_id, author_id, note, is_internal) VALUES (?, ?, ?, 0)',
      [requirementId, adminId, message]
    );
    await addStatusHistory(conn, {
      requirementId,
      fromStatus: existing.status,
      toStatus: 'needs_changes',
      title: 'Changes Requested',
      description: message,
      actorId: adminId,
    });
  });

  await safeNotify(() =>
    notify({
      userId: existing.customer_id,
      templateKey: 'requirement.changes_requested',
      substitutions: {
        title: existing.title,
        requirementCode: existing.requirement_code || `#${existing.id}`,
        message,
      },
      data: { requirementId, requirementCode: existing.requirement_code },
    })
  );

  const detail = await adminGetRequirementDetail(requirementId);
  return { before: { status: existing.status }, after: detail };
}

export async function adminEstimateCapacity(requirementId, adminId, { capacityKw, remarks, avgMonthlyBill, avgMonthlyUnits }) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');
  if (existing.capacity_path !== 'B') {
    throw badRequest('Capacity estimation is only applicable to Path B requirements');
  }
  if (['finalized', 'cancelled', 'rejected'].includes(existing.status)) {
    throw badRequest(`Cannot estimate capacity while status is "${existing.status}"`);
  }

  await withTransaction(async (conn) => {
    const [[est]] = await conn.query('SELECT * FROM capacity_estimations WHERE requirement_id = ?', [requirementId]);
    if (est) {
      await conn.query(
        `UPDATE capacity_estimations
         SET recommended_kw = ?, recommendation_note = ?, avg_monthly_bill = ?, avg_monthly_units = ?,
             status = 'estimated', estimated_by = ?, estimated_at = NOW()
         WHERE requirement_id = ?`,
        [capacityKw, remarks || null, avgMonthlyBill ?? null, avgMonthlyUnits ?? null, adminId, requirementId]
      );
    } else {
      const fee = await getNumber('capacity_estimation_fee', 0);
      await conn.query(
        `INSERT INTO capacity_estimations
         (requirement_id, fee_amount, fee_status, status, avg_monthly_bill, avg_monthly_units, recommended_kw, recommendation_note, estimated_by, estimated_at)
         VALUES (?, ?, 'pending', 'estimated', ?, ?, ?, ?, ?, NOW())`,
        [requirementId, fee, avgMonthlyBill ?? null, avgMonthlyUnits ?? null, capacityKw, remarks || null, adminId]
      );
    }

    const nextStatus = existing.status === 'awaiting_estimation' ? 'under_review' : existing.status;
    await conn.query(
      'UPDATE requirements SET capacity_kw = ?, status = ?, updated_at = NOW() WHERE id = ?',
      [capacityKw, nextStatus, requirementId]
    );

    await addStatusHistory(conn, {
      requirementId,
      fromStatus: existing.status,
      toStatus: nextStatus,
      title: 'Capacity Recommended',
      description: remarks
        ? `Recommended system capacity: ${capacityKw} kW. ${remarks}`
        : `Recommended system capacity: ${capacityKw} kW.`,
      actorId: adminId,
    });
  });

  await safeNotify(() =>
    notify({
      userId: existing.customer_id,
      templateKey: 'requirement.estimated',
      substitutions: {
        title: existing.title,
        requirementCode: existing.requirement_code || `#${existing.id}`,
        capacityKw: String(capacityKw),
      },
      data: { requirementId, requirementCode: existing.requirement_code, capacityKw },
    })
  );

  const detail = await adminGetRequirementDetail(requirementId);
  return { before: { capacity_kw: existing.capacity_kw, status: existing.status }, after: detail };
}

export async function adminStartReview(requirementId, adminId) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');

  if (!['submitted', 'awaiting_estimation'].includes(existing.status)) {
    throw badRequest(`Cannot start review while status is "${existing.status}"`);
  }

  await withTransaction(async (conn) => {
    await conn.query("UPDATE requirements SET status = 'under_review', updated_at = NOW() WHERE id = ?", [requirementId]);
    await addStatusHistory(conn, {
      requirementId,
      fromStatus: existing.status,
      toStatus: 'under_review',
      title: 'Under Review',
      description: 'Admin started reviewing the requirement.',
      actorId: adminId,
    });
  });

  const detail = await adminGetRequirementDetail(requirementId);
  return { before: { status: existing.status }, after: detail };
}

export async function adminApproveRequirement(requirementId, adminId, { biddingDays } = {}) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');

  if (['finalized', 'cancelled', 'rejected'].includes(existing.status)) {
    throw badRequest(`Cannot approve requirement while status is "${existing.status}"`);
  }

  if (existing.capacity_path === 'B' && (!existing.capacity_kw || Number(existing.capacity_kw) <= 0)) {
    throw badRequest('Please submit the Path B capacity estimate before approving');
  }

  const days = biddingDays || (await getNumber('default_bidding_days', 7));

  const matchedVendors = await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE requirements
       SET status = 'open_for_bidding',
           bidding_deadline = DATE_ADD(NOW(), INTERVAL ? DAY),
           approved_by = ?,
           approved_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [days, adminId, requirementId]
    );

    await addStatusHistory(conn, {
      requirementId,
      fromStatus: existing.status,
      toStatus: 'open_for_bidding',
      title: 'Approved & Published for Bidding',
      description: `Published to eligible vendors with a ${days}-day bidding window.`,
      actorId: adminId,
    });

    return computeAndStoreEligibility(conn, existing);
  });

  await safeNotify(() =>
    notify({
      userId: existing.customer_id,
      templateKey: 'requirement.approved',
      substitutions: { title: existing.title, requirementCode: existing.requirement_code || `#${existing.id}` },
      data: { requirementId, requirementCode: existing.requirement_code },
    })
  );

  for (const vendor of matchedVendors) {
    await safeNotify(() =>
      notify({
        userId: vendor.user_id,
        templateKey: 'opportunity.new',
        substitutions: { title: existing.title, requirementCode: existing.requirement_code || `#${existing.id}` },
        data: { requirementId, requirementCode: existing.requirement_code, vendorId: vendor.vendor_id },
      })
    );
  }

  const detail = await adminGetRequirementDetail(requirementId);
  return {
    before: { status: existing.status, bidding_deadline: existing.bidding_deadline },
    after: detail,
    eligibleVendorsCount: matchedVendors.length,
  };
}

export async function adminRejectRequirement(requirementId, adminId, { reason }) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');

  if (['finalized', 'cancelled'].includes(existing.status)) {
    throw badRequest(`Cannot reject requirement while status is "${existing.status}"`);
  }

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE requirements
       SET status = 'rejected', reject_reason = ?, rejected_by = ?, rejected_at = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [reason, adminId, requirementId]
    );

    await addStatusHistory(conn, {
      requirementId,
      fromStatus: existing.status,
      toStatus: 'rejected',
      title: 'Requirement Rejected',
      description: reason,
      actorId: adminId,
    });
  });

  await safeNotify(() =>
    notify({
      userId: existing.customer_id,
      templateKey: 'requirement.rejected',
      substitutions: {
        title: existing.title,
        requirementCode: existing.requirement_code || `#${existing.id}`,
        reason,
      },
      data: { requirementId, requirementCode: existing.requirement_code },
    })
  );

  const detail = await adminGetRequirementDetail(requirementId);
  return { before: { status: existing.status }, after: detail };
}

export async function adminUpdateDeadline(requirementId, adminId, { biddingDeadline, biddingDays }) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');

  let targetDeadline;
  if (biddingDeadline) {
    const parsed = new Date(biddingDeadline);
    if (Number.isNaN(parsed.getTime())) {
      throw badRequest('Invalid biddingDeadline date');
    }
    targetDeadline = parsed;
  } else {
    targetDeadline = new Date(Date.now() + Number(biddingDays) * 24 * 60 * 60 * 1000);
  }

  const nextStatus = existing.status === 'bidding_closed' && targetDeadline.getTime() > Date.now()
    ? 'open_for_bidding'
    : existing.status;

  await withTransaction(async (conn) => {
    await conn.query(
      'UPDATE requirements SET status = ?, bidding_deadline = ?, bidding_closed_at = NULL, updated_at = NOW() WHERE id = ?',
      [nextStatus, targetDeadline, requirementId]
    );
    await addStatusHistory(conn, {
      requirementId,
      fromStatus: existing.status,
      toStatus: nextStatus,
      title: 'Bidding Deadline Updated',
      description: `Bidding deadline set to ${targetDeadline.toISOString()}.`,
      actorId: adminId,
    });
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

  const detail = await adminGetRequirementDetail(requirementId);
  return { before: { bidding_deadline: existing.bidding_deadline }, after: detail };
}

export async function adminCancelRequirement(requirementId, adminId, { reason } = {}) {
  const existing = await queryOne('SELECT * FROM requirements WHERE id = ? AND deleted_at IS NULL', [requirementId]);
  if (!existing) throw notFound('Requirement not found');
  if (['finalized', 'cancelled'].includes(existing.status)) {
    throw badRequest(`Cannot cancel requirement while status is "${existing.status}"`);
  }

  const finalReason = reason || 'Cancelled by admin';

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE requirements
       SET status = 'cancelled', cancel_reason = ?, cancelled_at = NOW(), cancelled_by = ?, updated_at = NOW()
       WHERE id = ?`,
      [finalReason, adminId, requirementId]
    );

    await addStatusHistory(conn, {
      requirementId,
      fromStatus: existing.status,
      toStatus: 'cancelled',
      title: 'Requirement Cancelled by Admin',
      description: finalReason,
      actorId: adminId,
    });
  });

  await safeNotify(() =>
    notify({
      userId: existing.customer_id,
      templateKey: 'requirement.cancelled',
      substitutions: {
        title: existing.title,
        requirementCode: existing.requirement_code || `#${existing.id}`,
        reason: finalReason,
      },
      data: { requirementId, requirementCode: existing.requirement_code },
    })
  );

  const detail = await adminGetRequirementDetail(requirementId);
  return { before: { status: existing.status }, after: detail };
}

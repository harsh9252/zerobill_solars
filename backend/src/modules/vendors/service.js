// Vendor onboarding, KYC, service area, and profile management
import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound } from '../../utils/response.js';
import { relPath } from '../../middlewares/upload.js';
import { notifyAdmins } from '../../services/notify.js';
import { vendorResolveDlpRequest } from '../dlp/service.js';
import { recomputeVendorEligibility } from '../requirements/eligibility.js';

/** Update business type */
export async function updateBusinessType(vendorId, type) {
  const validTypes = ['manufacturer', 'distributor', 'dealer', 'epc'];
  if (!validTypes.includes(type)) {
    throw badRequest('Invalid business type');
  }

  await query(
    'UPDATE vendors SET vendor_type = ?, updated_at = NOW() WHERE id = ?',
    [type, vendorId]
  );

  return { success: true };
}

/** Update company details */
export async function updateCompanyDetails(vendorId, data) {
  const { companyName, gstNumber, panNumber, businessEmail, address, city, state, pincode, yearsOfExperience } = data;

  const existing = await queryOne(
    'SELECT gst_number, pan_number, experience_years FROM vendors WHERE id = ?',
    [vendorId]
  );

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE vendors 
       SET company_name = ?, gst_number = ?, pan_number = ?, business_email = ?,
           address = ?, city = ?, state = ?, pincode = ?, experience_years = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [
        companyName,
        gstNumber !== undefined ? (gstNumber || null) : (existing?.gst_number ?? null),
        panNumber !== undefined ? (panNumber || null) : (existing?.pan_number ?? null),
        businessEmail !== undefined ? (businessEmail || null) : null,
        address !== undefined ? (address || null) : null,
        city !== undefined ? (city || null) : null,
        state !== undefined ? (state || null) : null,
        pincode !== undefined ? (pincode || null) : null,
        yearsOfExperience !== undefined ? yearsOfExperience : (existing?.experience_years ?? 0),
        vendorId
      ]
    );

    // Create initials from company name (first 2-4 letters)
    if (companyName) {
      const initials = companyName.split(/\s+/)
        .filter(w => w.length > 0)
        .map(w => w[0].toUpperCase())
        .slice(0, 2)
        .join('');
      
      await conn.query('UPDATE vendors SET initials = ? WHERE id = ?', [initials || null, vendorId]);
    }

    // Auto-create or update service area when city and state are provided
    if (city && state) {
      // Check if service area already exists for this vendor with this city-state combination
      const [existingAreas] = await conn.query(
        'SELECT id FROM vendor_service_areas WHERE vendor_id = ? AND city = ? AND state = ?',
        [vendorId, city, state]
      );

      if (existingAreas.length === 0) {
        // Delete any old service areas (to avoid showing old data like Chandigarh)
        await conn.query('DELETE FROM vendor_service_areas WHERE vendor_id = ?', [vendorId]);
        
        // Insert new service area based on company location
        await conn.query(
          `INSERT INTO vendor_service_areas 
           (vendor_id, state, city, pincode, radius_km, offers_financing)
           VALUES (?, ?, ?, ?, 50, 0)`,
          [vendorId, state, city, pincode || null]
        );

        // Recompute eligibility if vendor is already approved
        const vendor = await queryOne('SELECT kyc_status FROM vendors WHERE id = ?', [vendorId]);
        if (vendor && vendor.kyc_status === 'approved') {
          await recomputeVendorEligibility(conn, vendorId);
        }
      } else if (pincode !== undefined) {
        await conn.query(
          'UPDATE vendor_service_areas SET pincode = ? WHERE id = ?',
          [pincode || null, existingAreas[0].id]
        );
      }
    }
  });

  return { success: true };
}

/** Mask bank account number safely */
function maskBankNumber(accountNumber) {
  if (!accountNumber) return '';
  if (accountNumber.includes('*') || accountNumber.includes('X')) return accountNumber;
  const last4 = accountNumber.slice(-4);
  return `****${last4}`;
}

/** Update bank account (onboarding single upsert, kept for backward compatibility) */
export async function updateBankAccount(vendorId, data) {
  const { accountNumber, accountHolder, ifsc, bankName } = data;

  // Check if vendor already has a bank account
  const existing = await queryOne(
    'SELECT id FROM vendor_bank_accounts WHERE vendor_id = ? AND deleted_at IS NULL LIMIT 1',
    [vendorId]
  );

  const masked = maskBankNumber(accountNumber);

  if (existing) {
    await query(
      `UPDATE vendor_bank_accounts 
       SET account_number = ?, account_holder = ?, ifsc = ?, bank_name = ?
       WHERE id = ?`,
      [masked, accountHolder, ifsc, bankName, existing.id]
    );
  } else {
    await query(
      `INSERT INTO vendor_bank_accounts 
       (vendor_id, account_number, account_holder, ifsc, bank_name, is_primary, created_at)
       VALUES (?, ?, ?, ?, ?, 1, NOW())`,
      [vendorId, masked, accountHolder, ifsc, bankName]
    );
  }

  return { success: true };
}

/** List all active bank accounts for vendor */
export async function listBankAccounts(vendorId) {
  const rows = await query(
    `SELECT id, account_number, account_holder, ifsc, bank_name, is_primary, verified_at, created_at
     FROM vendor_bank_accounts
     WHERE vendor_id = ? AND deleted_at IS NULL
     ORDER BY is_primary DESC, id ASC`,
    [vendorId]
  );
  return rows.map((r) => ({
    ...r,
    account_number: maskBankNumber(r.account_number),
    is_primary: Boolean(r.is_primary),
  }));
}

/** Add a new bank account */
export async function addBankAccount(vendorId, data) {
  const { accountNumber, accountHolder, ifsc, bankName, isPrimary } = data;
  const masked = maskBankNumber(accountNumber);

  const accountId = await withTransaction(async (conn) => {
    const [existingRows] = await conn.query(
      'SELECT id FROM vendor_bank_accounts WHERE vendor_id = ? AND deleted_at IS NULL',
      [vendorId]
    );
    const makePrimary = existingRows.length === 0 || Boolean(isPrimary);
    if (makePrimary) {
      await conn.query('UPDATE vendor_bank_accounts SET is_primary = 0 WHERE vendor_id = ?', [vendorId]);
    }
    const [res] = await conn.query(
      `INSERT INTO vendor_bank_accounts
       (vendor_id, account_number, account_holder, ifsc, bank_name, is_primary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [vendorId, masked, accountHolder, ifsc, bankName, makePrimary ? 1 : 0]
    );
    return res.insertId;
  });

  return listBankAccounts(vendorId).then((list) => ({
    account: list.find((a) => a.id === accountId),
    accounts: list,
  }));
}

/** Update an existing bank account */
export async function editBankAccount(vendorId, accountId, data) {
  const existing = await queryOne(
    'SELECT id, account_number FROM vendor_bank_accounts WHERE id = ? AND vendor_id = ? AND deleted_at IS NULL',
    [accountId, vendorId]
  );
  if (!existing) {
    throw notFound('Bank account not found');
  }

  const nextNumber = data.accountNumber ? maskBankNumber(data.accountNumber) : existing.account_number;
  await query(
    `UPDATE vendor_bank_accounts
     SET account_number = ?, account_holder = ?, ifsc = ?, bank_name = ?
     WHERE id = ? AND vendor_id = ?`,
    [nextNumber, data.accountHolder, data.ifsc, data.bankName, accountId, vendorId]
  );

  return { accounts: await listBankAccounts(vendorId) };
}

/** Set primary bank account */
export async function setPrimaryBankAccount(vendorId, accountId) {
  const existing = await queryOne(
    'SELECT id FROM vendor_bank_accounts WHERE id = ? AND vendor_id = ? AND deleted_at IS NULL',
    [accountId, vendorId]
  );
  if (!existing) {
    throw notFound('Bank account not found');
  }

  await withTransaction(async (conn) => {
    await conn.query('UPDATE vendor_bank_accounts SET is_primary = 0 WHERE vendor_id = ?', [vendorId]);
    await conn.query('UPDATE vendor_bank_accounts SET is_primary = 1 WHERE id = ? AND vendor_id = ?', [accountId, vendorId]);
  });

  return { accounts: await listBankAccounts(vendorId) };
}

/** Soft-delete a bank account */
export async function deleteBankAccount(vendorId, accountId) {
  const existing = await queryOne(
    'SELECT id, is_primary FROM vendor_bank_accounts WHERE id = ? AND vendor_id = ? AND deleted_at IS NULL',
    [accountId, vendorId]
  );
  if (!existing) {
    throw notFound('Bank account not found');
  }

  await withTransaction(async (conn) => {
    await conn.query(
      'UPDATE vendor_bank_accounts SET deleted_at = NOW(), is_primary = 0 WHERE id = ? AND vendor_id = ?',
      [accountId, vendorId]
    );
    if (existing.is_primary) {
      const [remaining] = await conn.query(
        'SELECT id FROM vendor_bank_accounts WHERE vendor_id = ? AND deleted_at IS NULL ORDER BY id ASC LIMIT 1',
        [vendorId]
      );
      if (remaining.length > 0) {
        await conn.query('UPDATE vendor_bank_accounts SET is_primary = 1 WHERE id = ?', [remaining[0].id]);
      }
    }
  });

  return { accounts: await listBankAccounts(vendorId) };
}

/** Upload KYC document */
export async function uploadKycDocument(vendorId, file, docType, title = null) {
  const validTypes = ['gst', 'pan', 'business_proof', 'logo', 'brand_logo', 'certification', 'project_image', 'work_photo', 'security_cheque', 'other'];
  if (!validTypes.includes(docType)) {
    throw badRequest('Invalid document type');
  }

  const result = await query(
    `INSERT INTO vendor_kyc_documents 
     (vendor_id, doc_type, title, file_path, original_name, mime_type, size_bytes, review_status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
    [vendorId, docType, title, relPath(file), file.originalname, file.mimetype, file.size]
  );

  // Update logo path if it's a logo upload
  if (docType === 'logo' || docType === 'brand_logo') {
    await query('UPDATE vendors SET logo_path = ? WHERE id = ?', [relPath(file), vendorId]);
  }

  return {
    id: result.insertId,
    docType,
    fileName: file.originalname,
    filePath: relPath(file),
    sizeBytes: file.size,
    status: 'pending'
  };
}

/** Delete KYC document */
export async function deleteKycDocument(vendorId, docId) {
  const doc = await queryOne(
    'SELECT id, doc_type, review_status FROM vendor_kyc_documents WHERE id = ? AND vendor_id = ?',
    [docId, vendorId]
  );

  if (!doc) {
    throw notFound('Document not found');
  }

  const profileDocTypes = ['certification', 'project_image', 'work_photo', 'logo', 'brand_logo'];
  if (!profileDocTypes.includes(doc.doc_type)) {
    const vendor = await queryOne('SELECT kyc_status FROM vendors WHERE id = ?', [vendorId]);
    if (!['draft', 'correction_requested', 'rejected'].includes(vendor.kyc_status)) {
      throw badRequest('Cannot delete KYC documents after submission');
    }
  }

  await query('DELETE FROM vendor_kyc_documents WHERE id = ?', [docId]);

  return { success: true };
}

/** Submit KYC for review */
export async function submitKyc(vendorId) {
  const vendor = await queryOne(
    'SELECT company_name, gst_number, vendor_type, kyc_status FROM vendors WHERE id = ?',
    [vendorId]
  );
  if (!vendor) {
    throw notFound('Vendor not found');
  }
  if (!['draft', 'correction_requested', 'rejected'].includes(vendor.kyc_status)) {
    throw badRequest(`Cannot submit KYC while status is "${vendor.kyc_status}"`);
  }

  // Validate that all mandatory documents are present
  const docs = await query(
    'SELECT doc_type FROM vendor_kyc_documents WHERE vendor_id = ? AND review_status IN ("pending", "approved")',
    [vendorId]
  );

  const docTypes = docs.map(d => d.doc_type);
  const required = ['gst'];
  const missing = required.filter(t => !docTypes.includes(t));

  if (missing.length > 0) {
    throw badRequest(`Missing required documents: ${missing.join(', ')}`);
  }

  if (!vendor.company_name || !vendor.gst_number || !vendor.vendor_type) {
    throw badRequest('Please complete company details before submitting');
  }

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE vendors 
       SET kyc_status = 'submitted', kyc_submitted_at = NOW(), kyc_stale_reminded_at = NULL, kyc_remarks = NULL, updated_at = NOW()
       WHERE id = ?`,
      [vendorId]
    );

    // Record history
    await conn.query(
      `INSERT INTO vendor_kyc_history 
       (vendor_id, from_status, to_status, remarks, created_at)
       VALUES (?, ?, 'submitted', 'KYC submitted for review', NOW())`,
      [vendorId, vendor.kyc_status]
    );
  });

  try {
    await notifyAdmins('vendors.kyc.review', {
      templateKey: 'vendor.kyc_submitted',
      substitutions: { companyName: vendor.company_name || `Vendor #${vendorId}` },
      data: { vendorId },
    });
  } catch (err) {
    console.error(`Failed to notify admins for vendor KYC ${vendorId}:`, err.message);
  }

  return { success: true, message: 'KYC submitted successfully', nextStep: 'success' };
}

/** Get vendor KYC status */
export async function getKycStatus(vendorId) {
  const vendor = await queryOne(
    `SELECT id, vendor_type, kyc_status, kyc_remarks, kyc_submitted_at, verified_at 
     FROM vendors WHERE id = ?`,
    [vendorId]
  );

  if (!vendor) {
    throw notFound('Vendor not found');
  }

  // Get documents with their review status
  const documents = await query(
    `SELECT id, doc_type, title, file_path, original_name, review_status, review_remarks, created_at
     FROM vendor_kyc_documents 
     WHERE vendor_id = ?
     ORDER BY created_at DESC`,
    [vendorId]
  );

  // Get history
  const history = await query(
    `SELECT from_status, to_status, remarks, created_at
     FROM vendor_kyc_history 
     WHERE vendor_id = ?
     ORDER BY created_at DESC
     LIMIT 10`,
    [vendorId]
  );

  return {
    vendorId: vendor.id,
    businessType: vendor.vendor_type,
    kycStatus: vendor.kyc_status,
    kycRemarks: vendor.kyc_remarks,
    submittedAt: vendor.kyc_submitted_at,
    verifiedAt: vendor.verified_at,
    documents,
    history
  };
}

/** Update service areas */
export async function updateServiceAreas(vendorId, data) {
  const {
    states = [],
    cities = [],
    districts = [],
    pincodes = [],
    radiusKm = null,
    installationCapacityKw = null,
    offersFinancing = false
  } = data;

  let eligibleOpportunitiesCount = 0;

  await withTransaction(async (conn) => {
    // Delete existing service areas
    await conn.query('DELETE FROM vendor_service_areas WHERE vendor_id = ?', [vendorId]);

    // Insert state-level coverage
    for (const state of states) {
      await conn.query(
        `INSERT INTO vendor_service_areas 
         (vendor_id, state, city, radius_km, max_kw, offers_financing)
         VALUES (?, ?, NULL, ?, ?, ?)`,
        [vendorId, state, radiusKm, installationCapacityKw, offersFinancing ? 1 : 0]
      );
    }

    // Insert city-level coverage
    for (const cityObj of cities) {
      const { state, city } = cityObj;
      await conn.query(
        `INSERT INTO vendor_service_areas 
         (vendor_id, state, city, radius_km, max_kw, offers_financing)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [vendorId, state, city, radiusKm, installationCapacityKw, offersFinancing ? 1 : 0]
      );
    }

    // Insert district-level coverage
    for (const distObj of districts) {
      const { state, district } = distObj;
      await conn.query(
        `INSERT INTO vendor_service_areas 
         (vendor_id, state, district, radius_km, max_kw, offers_financing)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [vendorId, state, district, radiusKm, installationCapacityKw, offersFinancing ? 1 : 0]
      );
    }

    // Insert pincode-level coverage
    const fallbackState = states[0] || cities[0]?.state || districts[0]?.state || '';
    for (const pincode of pincodes) {
      await conn.query(
        `INSERT INTO vendor_service_areas 
         (vendor_id, state, city, pincode, radius_km, max_kw, offers_financing)
         VALUES (?, ?, NULL, ?, ?, ?, ?)`,
        [vendorId, fallbackState, pincode, radiusKm, installationCapacityKw, offersFinancing ? 1 : 0]
      );
    }

    // Update installation capacity on vendor record if column exists
    if (installationCapacityKw !== undefined) {
      try {
        await conn.query(
          'UPDATE vendors SET installation_capacity_kw = ? WHERE id = ?',
          [installationCapacityKw, vendorId]
        );
      } catch {
        // Ignore if migration hasn't been applied yet
      }
    }

    // Recompute eligibility for all open requirements
    eligibleOpportunitiesCount = await recomputeVendorEligibility(conn, vendorId);
  });

  return { success: true, eligibleOpportunitiesCount };
}

/** Get service areas */
export async function getServiceAreas(vendorId) {
  const areas = await query(
    `SELECT state, city, district, pincode, radius_km, max_kw, offers_financing
     FROM vendor_service_areas 
     WHERE vendor_id = ?`,
    [vendorId]
  );

  // Group by type
  const states = areas.filter(a => a.state && !a.city && !a.district && !a.pincode).map(a => a.state);
  const cities = areas.filter(a => a.state && a.city).map(a => ({ state: a.state, city: a.city }));
  const districts = areas.filter(a => a.state && a.district).map(a => ({ state: a.state, district: a.district }));
  const pincodes = areas.filter(a => a.pincode).map(a => a.pincode);
  const radiusKm = areas.length > 0 ? areas[0].radius_km : null;
  const offersFinancing = areas.length > 0 ? Boolean(areas[0].offers_financing) : false;

  let installationCapacityKw = areas.length > 0 && areas[0].max_kw !== null && areas[0].max_kw !== undefined
    ? Number(areas[0].max_kw)
    : null;
  if (installationCapacityKw === null) {
    try {
      const [vendorRow] = await query('SELECT installation_capacity_kw FROM vendors WHERE id = ?', [vendorId]);
      if (vendorRow && vendorRow.installation_capacity_kw !== null && vendorRow.installation_capacity_kw !== undefined) {
        installationCapacityKw = Number(vendorRow.installation_capacity_kw);
      }
    } catch {
      // Ignore if migration hasn't been applied yet
    }
  }

  return { states, cities, districts, pincodes, radiusKm, installationCapacityKw, offersFinancing };
}

/** Update brands offered */
export async function updateBrands(vendorId, data) {
  const { panel = [], inverter = [], cable = [], battery = [], other = [] } = data;

  await withTransaction(async (conn) => {
    // Delete existing brands
    await conn.query('DELETE FROM vendor_brands WHERE vendor_id = ?', [vendorId]);

    // Insert new brands
    const allBrands = [
      ...panel.map(b => ({ type: 'panel', name: b })),
      ...inverter.map(b => ({ type: 'inverter', name: b })),
      ...cable.map(b => ({ type: 'cable', name: b })),
      ...battery.map(b => ({ type: 'battery', name: b })),
      ...other.map(b => ({ type: 'other', name: b })),
    ];

    for (const brand of allBrands) {
      await conn.query(
        'INSERT IGNORE INTO vendor_brands (vendor_id, brand_type, brand_name) VALUES (?, ?, ?)',
        [vendorId, brand.type, brand.name]
      );
    }
  });

  return { success: true };
}

/** Get brands offered */
export async function getBrands(vendorId) {
  const brands = await query(
    'SELECT brand_type, brand_name FROM vendor_brands WHERE vendor_id = ? ORDER BY brand_type, brand_name',
    [vendorId]
  );

  // Group by type
  const result = {
    panel: brands.filter(b => b.brand_type === 'panel').map(b => b.brand_name),
    inverter: brands.filter(b => b.brand_type === 'inverter').map(b => b.brand_name),
    cable: brands.filter(b => b.brand_type === 'cable').map(b => b.brand_name),
    battery: brands.filter(b => b.brand_type === 'battery').map(b => b.brand_name),
    other: brands.filter(b => b.brand_type === 'other').map(b => b.brand_name),
  };

  return result;
}

/** Safe JSON parse helper */
function safeJsonParse(val) {
  if (!val) return null;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return null;
  }
}

/** Get vendor profile */
export async function getProfile(vendorId) {
  const vendor = await queryOne(
    `SELECT v.*, u.phone, u.language
     FROM vendors v
     JOIN users u ON v.user_id = u.id
     WHERE v.id = ?`,
    [vendorId]
  );

  if (!vendor) {
    throw notFound('Vendor not found');
  }

  // Get bank accounts (masked)
  const bankAccounts = await listBankAccounts(vendorId);

  // Get documents (latest first)
  const documents = await query(
    `SELECT id, doc_type, title, file_path, original_name, size_bytes, review_status, review_remarks, created_at
     FROM vendor_kyc_documents
     WHERE vendor_id = ?
     ORDER BY created_at DESC, id DESC`,
    [vendorId]
  );

  // Get service areas
  const serviceAreas = await getServiceAreas(vendorId);

  // Get brands
  const brands = await getBrands(vendorId);

  return {
    ...vendor,
    servicesOffered: safeJsonParse(vendor.services_offered),
    bankAccount: bankAccounts[0] || null,
    bankAccounts,
    documents,
    serviceAreas,
    brands
  };
}

/** Update vendor profile */
export async function updateProfile(vendorId, data) {
  const { about, servicesOffered, experienceYears, projectsCompleted } = data;

  const existing = await queryOne(
    'SELECT about, services_offered, experience_years, projects_completed FROM vendors WHERE id = ?',
    [vendorId]
  );

  const servicesJson = servicesOffered !== undefined
    ? JSON.stringify(servicesOffered)
    : existing?.services_offered ?? null;

  await query(
    `UPDATE vendors 
     SET about = ?, services_offered = ?, experience_years = ?, projects_completed = ?, updated_at = NOW()
     WHERE id = ?`,
    [
      about !== undefined ? (about || null) : (existing?.about ?? null),
      servicesJson,
      experienceYears !== undefined ? experienceYears : (existing?.experience_years ?? 0),
      projectsCompleted !== undefined ? projectsCompleted : (existing?.projects_completed ?? 0),
      vendorId
    ]
  );

  return { success: true };
}

/** Format relative time label */
function formatRelativeLabel(dt) {
  if (!dt) return '';
  const diffMs = Date.now() - new Date(dt).getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Today';
  if (days === 1) return '1 Day Ago';
  return `${days} Days Ago`;
}

/** Format short date e.g. '14 Oct 2026' */
function formatDateLabel(dt) {
  if (!dt) return '';
  return new Date(dt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Saved opportunities for vendor */
export async function getSavedOpportunities(vendorId) {
  const rows = await query(
    `SELECT so.requirement_id, so.created_at AS saved_at,
            r.requirement_code, r.type, r.title, r.property_type, r.capacity_kw,
            r.city, r.state, r.location_text, r.amc_duration_months, r.created_at,
            (SELECT COUNT(*) FROM bids b WHERE b.requirement_id = r.id) AS bid_count
     FROM saved_opportunities so
     JOIN requirements r ON so.requirement_id = r.id
     WHERE so.vendor_id = ? AND r.deleted_at IS NULL
     ORDER BY so.created_at DESC`,
    [vendorId]
  );

  const mapItem = (r) => {
    const cap = r.capacity_kw ? `${Number(r.capacity_kw)} kW` : null;
    const prop = r.property_type ? r.property_type.charAt(0).toUpperCase() + r.property_type.slice(1) : null;
    const loc = r.city || r.location_text || r.state || null;
    const dur = r.type === 'om' && r.amc_duration_months ? `${r.amc_duration_months} Months` : null;
    return {
      id: r.requirement_id,
      requirementCode: r.requirement_code,
      type: r.type,
      title: r.title,
      meta: [cap, prop, loc, dur].filter(Boolean).join(' • '),
      when: formatRelativeLabel(r.created_at),
      bids: Number(r.bid_count || 0),
    };
  };

  return {
    opportunity: rows.filter((r) => r.type !== 'om').map(mapItem),
    amc: rows.filter((r) => r.type === 'om').map(mapItem),
  };
}

export async function toggleSavedOpportunity(vendorId, requirementId, save = true) {
  if (save) {
    await query(
      'INSERT IGNORE INTO saved_opportunities (vendor_id, requirement_id) VALUES (?, ?)',
      [vendorId, requirementId]
    );
  } else {
    await query(
      'DELETE FROM saved_opportunities WHERE vendor_id = ? AND requirement_id = ?',
      [vendorId, requirementId]
    );
  }
  return getSavedOpportunities(vendorId);
}

/** Vendor revenue & wallet transactions */
export async function getRevenue(vendorId) {
  const wallet = await queryOne(
    'SELECT balance, pending_balance FROM vendor_wallets WHERE vendor_id = ?',
    [vendorId]
  );

  const txns = await query(
    `SELECT wt.id, wt.direction, wt.amount, wt.ref_type, wt.project_code, wt.note, wt.created_at,
            p.title AS project_title, p.system_type
     FROM wallet_transactions wt
     LEFT JOIN projects p ON wt.project_code = p.project_code
     WHERE wt.vendor_id = ?
     ORDER BY wt.created_at DESC, wt.id DESC`,
    [vendorId]
  );

  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const prevMonthDate = new Date(curYear, curMonth - 1, 1);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth();

  const formatTxn = (t) => {
    const d = new Date(t.created_at);
    return {
      id: t.id,
      title: t.project_title || t.note || (t.ref_type ? t.ref_type.replace(/_/g, ' ') : 'Settlement'),
      date: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      ts: d.getTime(),
      ref: t.project_code || `TXN-${t.id}`,
      amount: Number(t.amount || 0),
      direction: t.direction,
    };
  };

  const monthTxns = [];
  const lastTxns = [];
  const yearTxns = [];

  for (const row of txns) {
    const d = new Date(row.created_at);
    const formatted = formatTxn(row);
    if (d.getFullYear() === curYear) {
      yearTxns.push(formatted);
      if (d.getMonth() === curMonth) {
        monthTxns.push(formatted);
      }
    }
    if (d.getFullYear() === prevYear && d.getMonth() === prevMonth) {
      lastTxns.push(formatted);
    }
  }

  const sumNet = (list) =>
    list.reduce((acc, t) => acc + (t.direction === 'debit' ? -t.amount : t.amount), 0);

  return {
    walletBalance: Number(wallet?.balance || 0),
    pendingBalance: Number(wallet?.pending_balance || 0),
    month: { label: 'THIS MONTH', balance: sumNet(monthTxns), txns: monthTxns },
    last: { label: 'LAST MONTH', balance: sumNet(lastTxns), txns: lastTxns },
    year: { label: 'THIS YEAR', balance: sumNet(yearTxns), txns: yearTxns },
  };
}

/** Vendor disputes (from issues table) */
export async function getDisputes(vendorId, userId) {
  const rows = await query(
    `SELECT i.*, p.project_code, p.title AS project_title, p.property_type,
            v.company_name AS vendor_name
     FROM issues i
     LEFT JOIN projects p ON i.project_id = p.id
     LEFT JOIN vendors v ON COALESCE(i.against_vendor_id, p.vendor_id) = v.id
     WHERE i.against_vendor_id = ? OR i.raised_by = ? OR p.vendor_id = ?
     ORDER BY i.created_at DESC`,
    [vendorId, userId, vendorId]
  );

  if (rows.length === 0) return [];

  const issueIds = rows.map((r) => r.id);
  const placeholders = issueIds.map(() => '?').join(',');
  const attachments = await query(
    `SELECT issue_id, file_path, original_name, size_bytes FROM issue_attachments WHERE issue_id IN (${placeholders})`,
    issueIds
  );
  const comments = await query(
    `SELECT issue_id, kind, body, created_at FROM issue_comments WHERE issue_id IN (${placeholders}) ORDER BY created_at ASC`,
    issueIds
  );

  return rows.map((r) => {
    const isClosed = ['resolved', 'closed'].includes(r.status);
    const issueAtt = attachments.filter((a) => a.issue_id === r.id).map((a) => ({
      name: a.original_name || a.file_path,
      size: a.size_bytes ? `${(a.size_bytes / (1024 * 1024)).toFixed(1)} MB` : '',
      icon: /\.(jpg|jpeg|png)$/i.test(a.original_name || a.file_path) ? 'image' : 'clip',
      filePath: a.file_path,
    }));
    const statusChange = comments.find((c) => c.issue_id === r.id && c.kind === 'status_change');
    return {
      id: r.id,
      status: isClosed ? 'closed' : 'open',
      rawStatus: r.status,
      icon: r.category?.toLowerCase().includes('wind') ? 'sun' : 'battery',
      title: r.project_title || r.category,
      type: r.category,
      filed: formatDateLabel(r.created_at),
      ref: r.project_code || r.issue_code,
      dspId: r.issue_code,
      project: r.project_title || 'General Project',
      category: r.property_type || r.category,
      vendor: r.vendor_name || '',
      reasonTitle: r.category,
      reason: r.description,
      evidence: issueAtt,
      reviewDate: statusChange ? formatDateLabel(statusChange.created_at) : formatDateLabel(r.updated_at),
      expected: r.expected_resolution_on ? formatDateLabel(r.expected_resolution_on) : 'Pending review',
      resolvedOn: r.resolved_at ? formatDateLabel(r.resolved_at) : null,
    };
  });
}

export async function resolveDispute(vendorId, userId, issueId, note = '') {
  const issue = await queryOne(
    `SELECT i.id, i.status, p.vendor_id AS project_vendor_id, i.against_vendor_id, i.raised_by
     FROM issues i
     LEFT JOIN projects p ON i.project_id = p.id
     WHERE i.id = ?`,
    [issueId]
  );
  if (!issue) throw notFound('Dispute not found');
  if (issue.against_vendor_id !== vendorId && issue.project_vendor_id !== vendorId && issue.raised_by !== userId) {
    throw badRequest('Not authorized to update this dispute');
  }

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE issues SET status = 'resolved', resolved_at = NOW(), resolution_note = ?, updated_at = NOW() WHERE id = ?`,
      [note || 'Resolved by vendor', issueId]
    );
    await conn.query(
      `INSERT INTO issue_comments (issue_id, author_id, kind, body) VALUES (?, ?, 'status_change', ?)`,
      [issueId, userId, note || 'Dispute marked resolved by vendor']
    );
  });

  return { success: true };
}

/** Vendor DLP requests */
export async function getDlpRequests(vendorId) {
  const rows = await query(
    `SELECT dr.*, p.project_code, p.title AS project_title, p.property_type,
            v.company_name AS vendor_name
     FROM dlp_requests dr
     JOIN projects p ON dr.project_id = p.id
     JOIN vendors v ON p.vendor_id = v.id
     WHERE p.vendor_id = ?
     ORDER BY dr.created_at DESC`,
    [vendorId]
  );

  if (rows.length === 0) return [];

  const reqIds = rows.map((r) => r.id);
  const placeholders = reqIds.map(() => '?').join(',');
  const attachments = await query(
    `SELECT request_id, file_path, original_name, size_bytes FROM dlp_attachments WHERE request_id IN (${placeholders})`,
    reqIds
  );

  const mapStatus = (s) => {
    if (s === 'resolved') return 'resolved';
    if (['under_review', 'vendor_responded', 'escalated'].includes(s)) return 'progress';
    return 'new';
  };

  return rows.map((r) => {
    let timeLeft = '';
    if (r.vendor_deadline_at) {
      const diffMs = new Date(r.vendor_deadline_at).getTime() - Date.now();
      if (diffMs > 0) {
        const hrs = Math.floor(diffMs / (1000 * 60 * 60));
        const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        timeLeft = hrs >= 24 ? `${Math.ceil(hrs / 24)} Days Left` : `${hrs}:${String(mins).padStart(2, '0')} Hr Left`;
      } else {
        timeLeft = 'Overdue';
      }
    }
    const evidence = attachments.filter((a) => a.request_id === r.id).map((a) => ({
      name: a.original_name || a.file_path,
      size: a.size_bytes ? `${(a.size_bytes / (1024 * 1024)).toFixed(1)} MB` : '',
      icon: /\.(jpg|jpeg|png)$/i.test(a.original_name || a.file_path) ? 'image' : 'clip',
      filePath: a.file_path,
    }));
    return {
      id: r.id,
      status: mapStatus(r.status),
      rawStatus: r.status,
      dspId: r.request_code,
      filed: formatDateLabel(r.created_at),
      title: r.project_title,
      ref: r.project_code,
      issue: r.reason,
      timeLeft,
      project: r.project_title,
      category: r.property_type,
      vendor: r.vendor_name,
      reasonTitle: r.reason,
      reason: r.description || r.reason,
      evidence,
      reviewDate: r.updated_at ? formatDateLabel(r.updated_at) : formatDateLabel(r.created_at),
      reviewedOn: r.updated_at ? formatDateLabel(r.updated_at) : formatDateLabel(r.created_at),
      expected: r.vendor_deadline_at ? formatDateLabel(r.vendor_deadline_at) : 'Pending',
      resolvedOn: r.resolved_at ? formatDateLabel(r.resolved_at) : null,
    };
  });
}

export async function reviewDlpRequest(vendorId, requestId) {
  const row = await queryOne(
    `SELECT dr.id FROM dlp_requests dr JOIN projects p ON dr.project_id = p.id WHERE dr.id = ? AND p.vendor_id = ?`,
    [requestId, vendorId]
  );
  if (!row) throw notFound('DLP request not found');
  await query(`UPDATE dlp_requests SET status = 'under_review', updated_at = NOW() WHERE id = ?`, [requestId]);
  return { success: true };
}

export async function resolveDlpRequest(vendorId, requestId, files = [], note = '') {
  await vendorResolveDlpRequest(vendorId, requestId, { note }, files);
  return { success: true };
}

/** Vendor reviews */
export async function getReviews(vendorId) {
  const rows = await query(
    `SELECT r.*, u.full_name AS customer_name, p.title AS project_title, p.project_code,
            rr.id AS reply_id, rr.reply AS reply_text, rr.created_at AS reply_created_at
     FROM reviews r
     JOIN users u ON r.customer_id = u.id
     JOIN projects p ON r.project_id = p.id
     LEFT JOIN review_replies rr ON rr.review_id = r.id
     WHERE r.vendor_id = ?
     ORDER BY r.created_at DESC`,
    [vendorId]
  );

  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const r of rows) {
    const s = Math.min(5, Math.max(1, Number(r.rating_overall || 5)));
    counts[s] += 1;
  }

  const breakdown = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: String(counts[stars]).padStart(2, '0'),
  }));

  const reviews = rows.map((r) => {
    const name = r.customer_name || 'Customer';
    const initials = name.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'CU';
    return {
      id: r.id,
      initials,
      name,
      project: r.project_title || r.project_code || 'Solar Installation',
      projectCode: r.project_code,
      rating: Number(r.rating_overall || 0),
      text: r.feedback || '',
      reply: r.reply_id ? { id: r.reply_id, reply: r.reply_text, createdAt: r.reply_created_at } : null,
      createdAt: formatDateLabel(r.created_at),
    };
  });

  return { breakdown, reviews };
}

/** Update user preferred language */
export async function updateLanguage(userId, language) {
  await query('UPDATE users SET language = ?, updated_at = NOW() WHERE id = ?', [language, userId]);
  return { language };
}

/** Support tickets (Contact Us & Help & Support) */
export async function getSupportTickets(userId) {
  return query(
    `SELECT id, subject, message, status, created_at
     FROM support_tickets
     WHERE user_id = ?
     ORDER BY created_at ASC`,
    [userId]
  );
}

export async function createSupportTicket(userId, { subject, message }) {
  const res = await query(
    `INSERT INTO support_tickets (user_id, subject, message, status, created_at)
     VALUES (?, ?, ?, 'open', NOW())`,
    [userId, subject, message]
  );
  return {
    id: res.insertId,
    subject,
    message,
    status: 'open',
    created_at: new Date().toISOString(),
  };
}

/** Get dashboard summary */
export async function getDashboardSummary(vendorId) {
  const [bidStats] = await query(
    `SELECT COUNT(*) AS totalBids,
            SUM(CASE WHEN status IN ('pending_verification','verified','shortlisted') THEN 1 ELSE 0 END) AS openBids,
            SUM(CASE WHEN status = 'won' THEN 1 ELSE 0 END) AS wonBids
     FROM bids WHERE vendor_id = ?`,
    [vendorId]
  );
  const [projStats] = await query(
    `SELECT SUM(CASE WHEN status IN ('awaiting_start','in_progress','completion_requested') THEN 1 ELSE 0 END) AS activeProjects,
            SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedProjects
     FROM projects WHERE vendor_id = ?`,
    [vendorId]
  );
  const [dlpStats] = await query(
    `SELECT COUNT(*) AS openDlp
     FROM dlp_requests dr
     JOIN projects p ON dr.project_id = p.id
     WHERE p.vendor_id = ? AND dr.status IN ('raised','under_review','vendor_responded','escalated')`,
    [vendorId]
  );
  const [oppStats] = await query(
    `SELECT COUNT(*) AS openOpportunities
     FROM requirement_vendor_eligibility rve
     JOIN requirements r ON rve.requirement_id = r.id
     WHERE rve.vendor_id = ?
       AND r.deleted_at IS NULL
       AND r.status IN ('open_for_bidding', 'bidding')
       AND (r.bidding_deadline IS NULL OR r.bidding_deadline > NOW())`,
    [vendorId]
  );
  const vendor = await queryOne('SELECT rating_avg, rating_count, projects_completed FROM vendors WHERE id = ?', [vendorId]);
  const wallet = await queryOne('SELECT balance, pending_balance FROM vendor_wallets WHERE vendor_id = ?', [vendorId]);

  const totalBids = Number(bidStats?.totalBids || 0);
  const wonBids = Number(bidStats?.wonBids || 0);
  const rating = Number(vendor?.rating_avg || 0);
  const completedProjects = Number(projStats?.completedProjects || 0);

  return {
    totalBids,
    openBids: Number(bidStats?.openBids || 0),
    wonBids,
    activeProjects: Number(projStats?.activeProjects || 0),
    completedProjects,
    dlpRequests: Number(dlpStats?.openDlp || 0),
    openOpportunities: Number(oppStats?.openOpportunities || 0),
    totalEarnings: Number(wallet?.balance || 0),
    pendingPayments: Number(wallet?.pending_balance || 0),
    rating,
    ratingCount: Number(vendor?.rating_count || 0),
    winRatePct: totalBids > 0 ? Math.round((wonBids / totalBids) * 100) : 0,
    customerSatisfactionPct: rating > 0 ? Math.round((rating / 5) * 100) : 0,
  };
}

// ============================================================
// Internal Employees Management (Verified Business Accounts)
// ============================================================

export async function listEmployees(vendorId) {
  return query(
    `SELECT ve.id, ve.vendor_id, ve.user_id, ve.role, ve.is_active, ve.added_by, ve.created_at,
            u.full_name AS name, u.phone, u.email, u.status AS user_status
     FROM vendor_employees ve
     JOIN users u ON u.id = ve.user_id
     WHERE ve.vendor_id = ?
     ORDER BY ve.is_active DESC, ve.created_at DESC`,
    [vendorId]
  );
}

export async function addEmployee(vendorId, addedByUserId, { name, phone, email, role = 'member' }) {
  const cleanPhone = phone ? String(phone).trim() : null;
  const cleanEmail = email ? String(email).toLowerCase().trim() : null;
  const cleanName = name ? String(name).trim() : '';

  if (!cleanPhone && !cleanEmail) {
    throw badRequest('Either phone number or email is required');
  }
  if (!['admin', 'member'].includes(role)) {
    throw badRequest('Role must be admin or member');
  }

  let user = null;
  if (cleanPhone && cleanEmail) {
    user = await queryOne('SELECT * FROM users WHERE phone = ? OR email = ? LIMIT 1', [cleanPhone, cleanEmail]);
  } else if (cleanPhone) {
    user = await queryOne('SELECT * FROM users WHERE phone = ? LIMIT 1', [cleanPhone]);
  } else {
    user = await queryOne('SELECT * FROM users WHERE email = ? LIMIT 1', [cleanEmail]);
  }

  let userId;
  if (user) {
    const ownsOther = await queryOne('SELECT id FROM vendors WHERE user_id = ? LIMIT 1', [user.id]);
    if (ownsOther) {
      throw badRequest('This user already owns a business account');
    }
    const otherEmp = await queryOne(
      'SELECT id FROM vendor_employees WHERE user_id = ? AND vendor_id != ? AND is_active = 1 LIMIT 1',
      [user.id, vendorId]
    );
    if (otherEmp) {
      throw badRequest('This user is already an active employee of another business');
    }
    await query("INSERT IGNORE INTO user_roles (user_id, role_id) SELECT ?, id FROM roles WHERE name = 'vendor' LIMIT 1", [user.id]);
    if (cleanName && !user.full_name) {
      await query('UPDATE users SET full_name = ? WHERE id = ?', [cleanName, user.id]);
    }
    userId = user.id;
  } else {
    const res = await query(
      `INSERT INTO users (full_name, phone, email, status, profile_completed, created_at, updated_at)
       VALUES (?, ?, ?, 'active', 1, NOW(), NOW())`,
      [cleanName || 'Team Member', cleanPhone, cleanEmail]
    );
    userId = res.insertId;
    await query("INSERT IGNORE INTO user_roles (user_id, role_id) SELECT ?, id FROM roles WHERE name = 'vendor' LIMIT 1", [userId]);
  }

  await query(
    `INSERT INTO vendor_employees (vendor_id, user_id, role, is_active, added_by, created_at, updated_at)
     VALUES (?, ?, ?, 1, ?, NOW(), NOW())
     ON DUPLICATE KEY UPDATE role = VALUES(role), is_active = 1, added_by = VALUES(added_by), updated_at = NOW()`,
    [vendorId, userId, role, addedByUserId]
  );

  return queryOne(
    `SELECT ve.id, ve.vendor_id, ve.user_id, ve.role, ve.is_active, ve.added_by, ve.created_at,
            u.full_name AS name, u.phone, u.email, u.status AS user_status
     FROM vendor_employees ve
     JOIN users u ON u.id = ve.user_id
     WHERE ve.vendor_id = ? AND ve.user_id = ?`,
    [vendorId, userId]
  );
}

export async function updateEmployee(vendorId, employeeId, { role, isActive }) {
  const existing = await queryOne(
    'SELECT * FROM vendor_employees WHERE id = ? AND vendor_id = ?',
    [employeeId, vendorId]
  );
  if (!existing) {
    throw notFound('Employee not found');
  }

  const updates = [];
  const params = [];
  if (role !== undefined) {
    if (!['admin', 'member'].includes(role)) {
      throw badRequest('Role must be admin or member');
    }
    updates.push('role = ?');
    params.push(role);
  }
  if (isActive !== undefined) {
    updates.push('is_active = ?');
    params.push(isActive ? 1 : 0);
  }
  if (updates.length === 0) {
    return existing;
  }

  params.push(employeeId, vendorId);
  await query(
    `UPDATE vendor_employees SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ? AND vendor_id = ?`,
    params
  );

  return queryOne(
    `SELECT ve.id, ve.vendor_id, ve.user_id, ve.role, ve.is_active, ve.added_by, ve.created_at,
            u.full_name AS name, u.phone, u.email, u.status AS user_status
     FROM vendor_employees ve
     JOIN users u ON u.id = ve.user_id
     WHERE ve.id = ? AND ve.vendor_id = ?`,
    [employeeId, vendorId]
  );
}

export async function removeEmployee(vendorId, employeeId) {
  const existing = await queryOne(
    'SELECT id FROM vendor_employees WHERE id = ? AND vendor_id = ?',
    [employeeId, vendorId]
  );
  if (!existing) {
    throw notFound('Employee not found');
  }
  await query('DELETE FROM vendor_employees WHERE id = ? AND vendor_id = ?', [employeeId, vendorId]);
  return { deleted: true };
}

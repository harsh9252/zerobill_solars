// Admin service: roles, permissions, admin users, audit, vendors, customers
import bcryptjs from 'bcryptjs';
import crypto from 'crypto';
import { query, queryOne, withTransaction } from '../../config/db.js';
import { badRequest, notFound, conflict, unauthorized } from '../../utils/response.js';
import { notify } from '../../services/notify.js';
import { sendSms } from '../../adapters/sms.js';
import { recomputeVendorEligibility } from '../requirements/eligibility.js';

// ============ PERMISSIONS ============

export async function getAllPermissions() {
  try {
    return await query('SELECT * FROM permissions ORDER BY module, code');
  } catch (err) {
    throw err;
  }
}

export async function getPermissionById(id) {
  try {
    return await queryOne('SELECT * FROM permissions WHERE id = ?', [id]);
  } catch (err) {
    throw err;
  }
}

// ============ ROLES ============

export async function getAllRoles(isAdmin = null) {
  try {
    let sql = 'SELECT * FROM roles';
    const params = [];
    
    if (isAdmin !== null) {
      sql += ' WHERE is_admin = ?';
      params.push(isAdmin ? 1 : 0);
    }
    
    sql += ' ORDER BY is_admin DESC, name';
    return await query(sql, params);
  } catch (err) {
    throw err;
  }
}

export async function getRoleById(id) {
  try {
    const role = await queryOne('SELECT * FROM roles WHERE id = ?', [id]);
    if (!role) return null;

    // Get permissions for this role
    const permissions = await query(`
      SELECT p.* FROM role_permissions rp
      JOIN permissions p ON rp.permission_id = p.id
      WHERE rp.role_id = ?
      ORDER BY p.module, p.code
    `, [id]);

    return { ...role, permissions };
  } catch (err) {
    throw err;
  }
}

export async function createRole(data) {
  try {
    const existing = await queryOne('SELECT id FROM roles WHERE code = ?', [data.code]);
    if (existing) {
      throw conflict(`Role code "${data.code}" already exists`);
    }

    const result = await query(
      'INSERT INTO roles (code, name, is_admin) VALUES (?, ?, 1)',
      [data.code, data.name]
    );
    
    return result.insertId;
  } catch (err) {
    throw err;
  }
}

export async function updateRole(id, data) {
  try {
    const existing = await getRoleById(id);
    if (!existing) {
      throw notFound('Role not found');
    }

    if (data.name) {
      await query('UPDATE roles SET name = ? WHERE id = ?', [data.name, id]);
    }
  } catch (err) {
    throw err;
  }
}

export async function assignRolePermissions(roleId, permissionIds) {
  return withTransaction(async (conn) => {
    // Verify role exists and is admin role
    const role = await queryOne('SELECT * FROM roles WHERE id = ? AND is_admin = 1', [roleId]);
    if (!role) {
      throw notFound('Admin role not found');
    }

    // Verify all permission IDs exist
    if (permissionIds.length > 0) {
      const permsResult = await query(
        `SELECT id FROM permissions WHERE id IN (${permissionIds.map(() => '?').join(',')})`,
        permissionIds
      );
      if (permsResult.length !== permissionIds.length) {
        throw badRequest('One or more permissions not found');
      }
    }

    // Clear existing permissions
    const deleteSql = 'DELETE FROM role_permissions WHERE role_id = ?';
    if (conn.execute) {
      await conn.execute(deleteSql, [roleId]);
    } else {
      await query(deleteSql, [roleId]);
    }

    // Insert new permissions
    for (const permId of permissionIds) {
      const insertSql = 'INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)';
      if (conn.execute) {
        await conn.execute(insertSql, [roleId, permId]);
      } else {
        await query(insertSql, [roleId, permId]);
      }
    }
  });
}

// ============ ADMIN USERS ============

/**
 * Generate temp password and hash it
 * @returns {Promise<{tempPassword: string, hash: string}>}
 */
async function generateTempPassword() {
  const tempPassword = crypto.randomBytes(8).toString('hex'); // 16 chars
  const hash = await bcryptjs.hash(tempPassword, 10);
  return { tempPassword, hash };
}

export async function getAllAdminUsers(filters = {}) {
  try {
    let sql = `
      SELECT u.id, u.email, u.full_name, u.status, u.created_at,
        GROUP_CONCAT(r.code) as role_codes,
        GROUP_CONCAT(r.name) as role_names
      FROM users u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id AND r.is_admin = 1
      WHERE r.is_admin = 1
    `;
    const params = [];

    if (filters.status) {
      sql += ' AND u.status = ?';
      params.push(filters.status);
    }

    sql += ' GROUP BY u.id ORDER BY u.created_at DESC';
    return await query(sql, params);
  } catch (err) {
    throw err;
  }
}

export async function getAdminUserById(id) {
  try {
    const user = await queryOne(`
      SELECT u.id, u.email, u.full_name, u.status, u.created_at, u.password_hash
      FROM users u
      WHERE u.id = ? AND u.email IS NOT NULL
    `, [id]);

    if (!user) return null;

    // Get roles
    const roles = await query(`
      SELECT r.id, r.code, r.name
      FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id AND r.is_admin = 1
      WHERE ur.user_id = ?
    `, [id]);

    return { ...user, roles, password_hash: undefined }; // Don't expose hash
  } catch (err) {
    throw err;
  }
}

export async function createAdminUser(data) {
  return withTransaction(async (conn) => {
    // Check email doesn't exist
    const existing = await queryOne('SELECT id FROM users WHERE email = ?', [data.email]);
    if (existing) {
      throw conflict('Email already registered');
    }

    // Verify role IDs are admin roles
    const rolesSql = `
      SELECT id FROM roles WHERE id IN (${data.role_ids.map(() => '?').join(',')}) AND is_admin = 1
    `;
    const rolesResult = await query(rolesSql, data.role_ids);
    if (rolesResult.length !== data.role_ids.length) {
      throw badRequest('One or more roles are not admin roles');
    }

    // Generate temp password
    const { tempPassword, hash } = await generateTempPassword();

    // Create user
    const userSql = `
      INSERT INTO users (email, full_name, password_hash, status)
      VALUES (?, ?, ?, 'active')
    `;
    const userResult = await (conn.execute
      ? conn.execute(userSql, [data.email, data.full_name, hash])
      : Promise.resolve(await query(userSql, [data.email, data.full_name, hash]))
    );

    const userId = userResult.insertId || userResult[0]?.insertId;

    // Assign roles
    for (const roleId of data.role_ids) {
      const roleAssignSql = 'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)';
      if (conn.execute) {
        await conn.execute(roleAssignSql, [userId, roleId]);
      } else {
        await query(roleAssignSql, [userId, roleId]);
      }
    }

    return { userId, tempPassword };
  });
}

export async function updateAdminUserStatus(id, status) {
  try {
    const existing = await getAdminUserById(id);
    if (!existing) {
      throw notFound('Admin user not found');
    }

    await query('UPDATE users SET status = ? WHERE id = ?', [status, id]);
  } catch (err) {
    throw err;
  }
}

export async function changeAdminPassword(email, oldPassword, newPassword) {
  try {
    // Find user by email
    const user = await queryOne('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      throw unauthorized('User not found');
    }

    // Verify old password
    const isValid = await bcryptjs.compare(oldPassword, user.password_hash);
    if (!isValid) {
      throw unauthorized('Current password is incorrect');
    }

    // Hash new password
    const newHash = await bcryptjs.hash(newPassword, 10);
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, user.id]);
  } catch (err) {
    throw err;
  }
}

// ============ AUDIT LOGS ============

export async function getAuditLogs(filters = {}) {
  try {
    let sql = 'SELECT * FROM audit_logs WHERE 1=1';
    const params = [];

    if (filters.actor_id) {
      sql += ' AND actor_id = ?';
      params.push(filters.actor_id);
    }

    if (filters.action) {
      sql += ' AND action = ?';
      params.push(filters.action);
    }

    if (filters.entity_type) {
      sql += ' AND entity_type = ?';
      params.push(filters.entity_type);
    }

    if (filters.entity_id) {
      sql += ' AND entity_id = ?';
      params.push(filters.entity_id);
    }

    if (filters.start_date) {
      sql += ' AND created_at >= ?';
      params.push(filters.start_date);
    }

    if (filters.end_date) {
      sql += ' AND created_at <= ?';
      params.push(filters.end_date);
    }

    sql += ' ORDER BY created_at DESC';

    // Pagination
    const limit = Math.min(filters.limit || 20, 100);
    const offset = ((filters.page || 1) - 1) * limit;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    // Get total count
    let countSql = 'SELECT COUNT(*) as total FROM audit_logs WHERE 1=1';
    const countParams = [];

    if (filters.actor_id) {
      countSql += ' AND actor_id = ?';
      countParams.push(filters.actor_id);
    }
    if (filters.action) {
      countSql += ' AND action = ?';
      countParams.push(filters.action);
    }
    if (filters.entity_type) {
      countSql += ' AND entity_type = ?';
      countParams.push(filters.entity_type);
    }
    if (filters.entity_id) {
      countSql += ' AND entity_id = ?';
      countParams.push(filters.entity_id);
    }
    if (filters.start_date) {
      countSql += ' AND created_at >= ?';
      countParams.push(filters.start_date);
    }
    if (filters.end_date) {
      countSql += ' AND created_at <= ?';
      countParams.push(filters.end_date);
    }

    const countResult = await queryOne(countSql, countParams);
    const total = countResult?.total || 0;

    const data = await query(sql, params);

    return {
      data,
      pagination: {
        page: filters.page || 1,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  } catch (err) {
    throw err;
  }
}

// ============ VENDORS (KYC REVIEW) ============

function maskAccountNumber(acc) {
  if (!acc) return '';
  if (acc.includes('*') || acc.includes('X')) return acc;
  return `****${acc.slice(-4)}`;
}

async function notifyVendorKyc({ userId, phone, status, title, body, data }) {
  try {
    const res = await notify({
      userId,
      templateKey: 'vendor.kyc_status',
      title,
      body,
      data,
      channels: ['in_app', 'sms'],
      substitutions: { status },
    });
    if (!res?.channels?.sms && phone) {
      await sendSms(phone, body);
    }
  } catch (err) {
    console.error(`Failed to notify vendor user ${userId}:`, err.message);
  }
}

export async function listVendors({ kyc_status, search, page = 1, limit = 10 } = {}) {
  const offset = (page - 1) * limit;
  let where = '1=1';
  const params = [];

  if (kyc_status) {
    where += ' AND v.kyc_status = ?';
    params.push(kyc_status);
  }
  if (search) {
    const like = `%${search.trim()}%`;
    where += ' AND (v.company_name LIKE ? OR v.gst_number LIKE ? OR v.business_email LIKE ? OR u.phone LIKE ? OR v.city LIKE ?)';
    params.push(like, like, like, like, like);
  }

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total
     FROM vendors v
     JOIN users u ON v.user_id = u.id
     WHERE ${where}`,
    params
  );

  const items = await query(
    `SELECT v.id, v.user_id, v.vendor_type, v.company_name, v.gst_number, v.pan_number,
            v.business_email, v.city, v.state, v.kyc_status, v.kyc_remarks,
            v.kyc_submitted_at, v.verified_at, v.created_at, v.updated_at,
            u.phone, u.status AS user_status,
            (SELECT COUNT(*) FROM vendor_kyc_documents d WHERE d.vendor_id = v.id) AS documents_count
     FROM vendors v
     JOIN users u ON v.user_id = u.id
     WHERE ${where}
     ORDER BY FIELD(v.kyc_status, 'submitted', 'under_review', 'correction_requested', 'draft', 'approved', 'rejected', 'suspended'),
              v.updated_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return { items, total: countRow?.total || 0 };
}

export async function getVendorDetail(vendorId) {
  const vendor = await queryOne(
    `SELECT v.*, u.phone, u.email AS user_email, u.full_name, u.status AS user_status,
            u.last_login_at, u.created_at AS user_created_at
     FROM vendors v
     JOIN users u ON v.user_id = u.id
     WHERE v.id = ?`,
    [vendorId]
  );
  if (!vendor) {
    throw notFound('Vendor not found');
  }

  const documents = await query(
    `SELECT id, doc_type, title, file_path, original_name, mime_type, size_bytes,
            review_status, review_remarks, created_at
     FROM vendor_kyc_documents
     WHERE vendor_id = ?
     ORDER BY created_at DESC, id DESC`,
    [vendorId]
  );

  const bankAccountsRaw = await query(
    `SELECT id, account_number, account_holder, ifsc, bank_name, is_primary, verified_at, created_at
     FROM vendor_bank_accounts
     WHERE vendor_id = ? AND deleted_at IS NULL
     ORDER BY is_primary DESC, id ASC`,
    [vendorId]
  );
  const bankAccounts = bankAccountsRaw.map((b) => ({
    ...b,
    account_number: maskAccountNumber(b.account_number),
    is_primary: Boolean(b.is_primary),
  }));

  const serviceAreasRaw = await query(
    `SELECT id, state, city, district, pincode, radius_km, min_kw, max_kw, offers_financing
     FROM vendor_service_areas
     WHERE vendor_id = ?
     ORDER BY state, city`,
    [vendorId]
  );
  const vendorCity = (vendor.city || '').trim().toLowerCase();
  const vendorState = (vendor.state || '').trim().toLowerCase();
  const serviceAreas = serviceAreasRaw.map((a) => {
    const sameLocation =
      vendor.pincode &&
      (a.city || '').trim().toLowerCase() === vendorCity &&
      (a.state || '').trim().toLowerCase() === vendorState;
    return {
      ...a,
      pincode: a.pincode || (sameLocation ? vendor.pincode : null),
    };
  });

  const brands = await query(
    `SELECT id, brand_type, brand_name
     FROM vendor_brands
     WHERE vendor_id = ?
     ORDER BY brand_type, brand_name`,
    [vendorId]
  );

  const securityCheques = await query(
    `SELECT id, cheque_number, bank_name, amount, file_path, status, created_at
     FROM security_cheques
     WHERE vendor_id = ?
     ORDER BY created_at DESC`,
    [vendorId]
  );

  const history = await query(
    `SELECT h.id, h.from_status, h.to_status, h.remarks, h.changed_by, h.created_at,
            u.full_name AS actor_name, u.email AS actor_email
     FROM vendor_kyc_history h
     LEFT JOIN users u ON h.changed_by = u.id
     WHERE h.vendor_id = ?
     ORDER BY h.created_at DESC, h.id DESC`,
    [vendorId]
  );

  let servicesOffered = null;
  if (vendor.services_offered) {
    try {
      servicesOffered = typeof vendor.services_offered === 'string'
        ? JSON.parse(vendor.services_offered)
        : vendor.services_offered;
    } catch {
      servicesOffered = null;
    }
  }

  return {
    vendor: { ...vendor, servicesOffered },
    documents,
    bankAccounts,
    serviceAreas,
    brands,
    securityCheques,
    history,
  };
}

export async function startVendorKycReview(vendorId, adminId) {
  const vendor = await queryOne(
    `SELECT v.id, v.user_id, v.company_name, v.kyc_status
     FROM vendors v WHERE v.id = ?`,
    [vendorId]
  );
  if (!vendor) throw notFound('Vendor not found');
  if (vendor.kyc_status !== 'submitted') {
    throw badRequest(`Cannot start KYC review while status is "${vendor.kyc_status}"`);
  }

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE vendors SET kyc_status = 'under_review', updated_at = NOW() WHERE id = ?`,
      [vendorId]
    );
    await conn.query(
      `INSERT INTO vendor_kyc_history (vendor_id, from_status, to_status, remarks, changed_by, created_at)
       VALUES (?, ?, 'under_review', ?, ?, NOW())`,
      [vendorId, vendor.kyc_status, 'KYC review started by admin', adminId]
    );
  });

  return {
    before: { kyc_status: vendor.kyc_status },
    after: { kyc_status: 'under_review' },
    vendorId,
  };
}

export async function approveVendorKyc(vendorId, adminId, remarks = '') {
  const vendor = await queryOne(
    `SELECT v.id, v.user_id, v.company_name, v.kyc_status, v.kyc_remarks, u.phone
     FROM vendors v JOIN users u ON v.user_id = u.id WHERE v.id = ?`,
    [vendorId]
  );
  if (!vendor) throw notFound('Vendor not found');

  let eligibleOpportunitiesCount = 0;

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE vendors
       SET kyc_status = 'approved', kyc_remarks = ?, kyc_stale_reminded_at = NULL, verified_at = NOW(), verified_by = ?, b2b_enabled = 1, updated_at = NOW()
       WHERE id = ?`,
      [remarks || null, adminId, vendorId]
    );
    await conn.query(
      `UPDATE vendor_kyc_documents
       SET review_status = 'approved', review_remarks = NULL
       WHERE vendor_id = ? AND review_status = 'pending'`,
      [vendorId]
    );
    await conn.query(
      `INSERT INTO vendor_kyc_history (vendor_id, from_status, to_status, remarks, changed_by, created_at)
       VALUES (?, ?, 'approved', ?, ?, NOW())`,
      [vendorId, vendor.kyc_status, remarks || 'KYC approved by admin', adminId]
    );

    // Recompute eligibility for all open requirements
    eligibleOpportunitiesCount = await recomputeVendorEligibility(conn, vendorId);
  });

  await notifyVendorKyc({
    userId: vendor.user_id,
    phone: vendor.phone,
    status: 'approved',
    title: 'KYC Approved',
    body: `Congratulations! Your vendor KYC for ${vendor.company_name || 'your account'} has been approved.`,
    data: { vendorId, kycStatus: 'approved' },
  });

  return {
    before: { kyc_status: vendor.kyc_status, kyc_remarks: vendor.kyc_remarks },
    after: { kyc_status: 'approved', kyc_remarks: remarks || null },
    vendorId,
    eligibleOpportunitiesCount,
  };
}

export async function rejectVendorKyc(vendorId, adminId, { reason, mode, perDocument = [] }) {
  const vendor = await queryOne(
    `SELECT v.id, v.user_id, v.company_name, v.kyc_status, v.kyc_remarks, u.phone
     FROM vendors v JOIN users u ON v.user_id = u.id WHERE v.id = ?`,
    [vendorId]
  );
  if (!vendor) throw notFound('Vendor not found');

  const targetStatus =
    mode === 'reject'
      ? 'rejected'
      : mode === 'correction' || perDocument.length > 0
        ? 'correction_requested'
        : 'rejected';

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE vendors SET kyc_status = ?, kyc_remarks = ?, updated_at = NOW() WHERE id = ?`,
      [targetStatus, reason, vendorId]
    );

    for (const item of perDocument) {
      await conn.query(
        `UPDATE vendor_kyc_documents
         SET review_status = 'rejected', review_remarks = ?
         WHERE id = ? AND vendor_id = ?`,
        [item.reason, item.docId, vendorId]
      );
    }

    await conn.query(
      `INSERT INTO vendor_kyc_history (vendor_id, from_status, to_status, remarks, changed_by, created_at)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [vendorId, vendor.kyc_status, targetStatus, reason, adminId]
    );
  });

  const label = targetStatus === 'correction_requested' ? 'KYC Corrections Requested' : 'KYC Rejected';
  await notifyVendorKyc({
    userId: vendor.user_id,
    phone: vendor.phone,
    status: targetStatus,
    title: label,
    body: `${label}: ${reason}`,
    data: { vendorId, kycStatus: targetStatus, perDocument },
  });

  return {
    before: { kyc_status: vendor.kyc_status, kyc_remarks: vendor.kyc_remarks },
    after: { kyc_status: targetStatus, kyc_remarks: reason, perDocument },
    targetStatus,
    vendorId,
  };
}

export async function suspendVendor(vendorId, adminId, reason = '') {
  const vendor = await queryOne(
    `SELECT v.id, v.user_id, v.company_name, v.kyc_status, v.kyc_remarks, u.phone
     FROM vendors v JOIN users u ON v.user_id = u.id WHERE v.id = ?`,
    [vendorId]
  );
  if (!vendor) throw notFound('Vendor not found');

  const note = reason || 'Vendor suspended by admin';

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE vendors SET kyc_status = 'suspended', kyc_remarks = ?, updated_at = NOW() WHERE id = ?`,
      [note, vendorId]
    );
    await conn.query(
      `INSERT INTO vendor_kyc_history (vendor_id, from_status, to_status, remarks, changed_by, created_at)
       VALUES (?, ?, 'suspended', ?, ?, NOW())`,
      [vendorId, vendor.kyc_status, note, adminId]
    );
  });

  await notifyVendorKyc({
    userId: vendor.user_id,
    phone: vendor.phone,
    status: 'suspended',
    title: 'Vendor Account Suspended',
    body: `Your vendor account has been suspended. Reason: ${note}`,
    data: { vendorId, kycStatus: 'suspended' },
  });

  return {
    before: { kyc_status: vendor.kyc_status, kyc_remarks: vendor.kyc_remarks },
    after: { kyc_status: 'suspended', kyc_remarks: note },
    vendorId,
  };
}

export async function activateVendor(vendorId, adminId, reason = '') {
  const vendor = await queryOne(
    `SELECT v.id, v.user_id, v.company_name, v.kyc_status, v.kyc_remarks, v.verified_at, u.phone
     FROM vendors v JOIN users u ON v.user_id = u.id WHERE v.id = ?`,
    [vendorId]
  );
  if (!vendor) throw notFound('Vendor not found');

  const prevNonSuspended = await queryOne(
    `SELECT from_status FROM vendor_kyc_history
     WHERE vendor_id = ? AND to_status = 'suspended' AND from_status != 'suspended'
     ORDER BY id DESC LIMIT 1`,
    [vendorId]
  );
  const restoredStatus = prevNonSuspended?.from_status || (vendor.verified_at ? 'approved' : 'submitted');
  const note = reason || 'Vendor activated by admin';

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE vendors SET kyc_status = ?, kyc_remarks = ?, updated_at = NOW() WHERE id = ?`,
      [restoredStatus, reason || null, vendorId]
    );
    await conn.query(
      `INSERT INTO vendor_kyc_history (vendor_id, from_status, to_status, remarks, changed_by, created_at)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [vendorId, vendor.kyc_status, restoredStatus, note, adminId]
    );
  });

  await notifyVendorKyc({
    userId: vendor.user_id,
    phone: vendor.phone,
    status: restoredStatus,
    title: 'Vendor Account Activated',
    body: `Your vendor account has been activated (status: ${restoredStatus}).`,
    data: { vendorId, kycStatus: restoredStatus },
  });

  return {
    before: { kyc_status: vendor.kyc_status, kyc_remarks: vendor.kyc_remarks },
    after: { kyc_status: restoredStatus, kyc_remarks: reason || null },
    restoredStatus,
    vendorId,
  };
}

// ============ CUSTOMERS ============

export async function listCustomers({ search, status, page = 1, limit = 10 } = {}) {
  const offset = (page - 1) * limit;
  let where = "r.code = 'customer'";
  const params = [];

  if (status) {
    where += ' AND u.status = ?';
    params.push(status);
  }
  if (search) {
    const like = `%${search.trim()}%`;
    where += ' AND (u.full_name LIKE ? OR u.phone LIKE ? OR u.email LIKE ? OR cp.city LIKE ? OR cp.state LIKE ?)';
    params.push(like, like, like, like, like);
  }

  const countRow = await queryOne(
    `SELECT COUNT(DISTINCT u.id) AS total
     FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id
     LEFT JOIN customer_profiles cp ON u.id = cp.user_id
     WHERE ${where}`,
    params
  );

  const items = await query(
    `SELECT u.id, u.phone, u.email, u.full_name, u.account_type, u.status,
            u.profile_completed, u.last_login_at, u.created_at,
            cp.company_name, cp.city, cp.state, cp.pincode,
            (SELECT COUNT(*) FROM requirements req WHERE req.customer_id = u.id AND req.deleted_at IS NULL) AS requirements_count,
            (SELECT COUNT(*) FROM projects p WHERE p.customer_id = u.id) AS projects_count
     FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id
     LEFT JOIN customer_profiles cp ON u.id = cp.user_id
     WHERE ${where}
     GROUP BY u.id
     ORDER BY u.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return { items, total: countRow?.total || 0 };
}

export async function getCustomerDetail(userId) {
  const customer = await queryOne(
    `SELECT u.id, u.phone, u.email, u.full_name, u.account_type, u.status,
            u.language, u.profile_completed, u.phone_verified_at, u.last_login_at, u.created_at,
            cp.profile_type, cp.company_name, cp.gst_number, cp.business_email,
            cp.address, cp.city, cp.state, cp.pincode
     FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id AND r.code = 'customer'
     LEFT JOIN customer_profiles cp ON u.id = cp.user_id
     WHERE u.id = ?
     LIMIT 1`,
    [userId]
  );
  if (!customer) throw notFound('Customer not found');

  const addresses = await query(
    `SELECT id, label, address_line, city, state, pincode, is_default, created_at
     FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC`,
    [userId]
  );

  const requirements = await query(
    `SELECT id, requirement_code, type, title, property_type, capacity_kw, status, created_at
     FROM requirements WHERE customer_id = ? AND deleted_at IS NULL
     ORDER BY created_at DESC LIMIT 20`,
    [userId]
  );

  const projects = await query(
    `SELECT p.id, p.project_code, p.title, p.total_amount, p.status, p.created_at, v.company_name AS vendor_name
     FROM projects p LEFT JOIN vendors v ON p.vendor_id = v.id
     WHERE p.customer_id = ?
     ORDER BY p.created_at DESC LIMIT 20`,
    [userId]
  );

  const issues = await query(
    `SELECT id, issue_code, category, status, created_at
     FROM issues WHERE raised_by = ?
     ORDER BY created_at DESC LIMIT 20`,
    [userId]
  );

  const sessions = await query(
    `SELECT id, active_role, ip, expires_at, revoked_at, created_at
     FROM sessions WHERE user_id = ?
     ORDER BY created_at DESC LIMIT 10`,
    [userId]
  );

  const auditHistory = await query(
    `SELECT id, actor_id, actor_role, action, old_value, new_value, created_at
     FROM audit_logs
     WHERE entity_type IN ('user', 'customer') AND entity_id = ?
     ORDER BY created_at DESC LIMIT 20`,
    [String(userId)]
  );

  return {
    customer,
    addresses,
    requirements,
    projects,
    issues,
    sessions,
    auditHistory,
  };
}

export async function suspendCustomer(userId) {
  const customer = await queryOne(
    `SELECT u.id, u.status FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id AND r.code = 'customer'
     WHERE u.id = ? LIMIT 1`,
    [userId]
  );
  if (!customer) throw notFound('Customer not found');

  await withTransaction(async (conn) => {
    await conn.query("UPDATE users SET status = 'suspended', updated_at = NOW() WHERE id = ?", [userId]);
    await conn.query('UPDATE sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [userId]);
  });

  return {
    before: { status: customer.status },
    after: { status: 'suspended', sessionsRevoked: true },
  };
}

export async function activateCustomer(userId) {
  const customer = await queryOne(
    `SELECT u.id, u.status FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id AND r.code = 'customer'
     WHERE u.id = ? LIMIT 1`,
    [userId]
  );
  if (!customer) throw notFound('Customer not found');

  await query("UPDATE users SET status = 'active', updated_at = NOW() WHERE id = ?", [userId]);

  return {
    before: { status: customer.status },
    after: { status: 'active' },
  };
}

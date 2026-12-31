// Vendor-specific middleware
import { query, queryOne } from '../config/db.js';
import { unauthorized, forbidden } from '../utils/response.js';

/**
 * Load vendor record for authenticated vendor user
 * Requires authenticate + requireRole('vendor') to run first
 */
export const loadVendor = async (req, res, next) => {
  try {
    if (!req.user) {
      throw unauthorized('Not authenticated');
    }

    const vendor = await queryOne(
      'SELECT * FROM vendors WHERE user_id = ?',
      [req.user.id]
    );

    if (vendor) {
      req.vendor = vendor;
      req.isBusinessOwner = true;
      req.employeeRole = 'owner';
      return next();
    }

    // Check if user is an active internal employee of a verified business
    const employeeVendor = await queryOne(
      `SELECT v.*, ve.id AS employee_id, ve.role AS employee_role
       FROM vendor_employees ve
       JOIN vendors v ON v.id = ve.vendor_id
       WHERE ve.user_id = ? AND ve.is_active = 1
       LIMIT 1`,
      [req.user.id]
    );

    if (employeeVendor) {
      req.vendor = employeeVendor;
      req.isBusinessOwner = false;
      req.employeeRole = employeeVendor.employee_role;
      return next();
    }

    // Create vendor record if it doesn't exist
    const result = await query(
      `INSERT INTO vendors (user_id, company_name, kyc_status, created_at, updated_at)
       VALUES (?, '', 'draft', NOW(), NOW())`,
      [req.user.id]
    );
    
    const newVendor = await queryOne(
      'SELECT * FROM vendors WHERE id = ?',
      [result.insertId]
    );
    
    req.vendor = newVendor;
    req.isBusinessOwner = true;
    req.employeeRole = 'owner';

    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Require vendor to have approved KYC status
 * Use this for endpoints that should only be accessible to verified vendors
 */
export const requireApprovedVendor = async (req, res, next) => {
  try {
    if (!req.vendor) {
      throw unauthorized('Vendor record not found');
    }

    if (req.vendor.kyc_status !== 'approved') {
      throw forbidden('Vendor KYC must be approved to access this resource');
    }

    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Check if vendor is suspended
 */
export const checkVendorSuspension = async (req, res, next) => {
  try {
    if (!req.vendor) {
      throw unauthorized('Vendor record not found');
    }

    if (req.vendor.kyc_status === 'suspended') {
      throw forbidden('Your vendor account has been suspended. Please contact support.');
    }

    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Require business owner or internal admin role
 */
export const requireBusinessAdmin = (req, res, next) => {
  if (!req.isBusinessOwner && req.employeeRole !== 'admin') {
    return next(forbidden('Only the business owner or an internal admin can perform this action'));
  }
  return next();
};

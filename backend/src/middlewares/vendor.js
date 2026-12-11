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

    if (!vendor) {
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
    } else {
      req.vendor = vendor;
    }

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

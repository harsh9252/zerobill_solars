// Auth middleware: JWT verification, role checks, permission checks
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { queryOne, query } from '../config/db.js';
import { unauthorized, forbidden } from '../utils/response.js';

/** Verify access JWT, attach user and session to req */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw unauthorized('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7);
    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      throw unauthorized(err.message === 'jwt expired' ? 'Token expired' : 'Invalid token');
    }

    // Handle login token (for /select-role)
    if (decoded.purpose === 'role_select') {
      const user = await queryOne('SELECT * FROM users WHERE id = ?', [decoded.sub]);
      if (!user) {
        throw unauthorized('User not found');
      }
      req.user = user;
      req.decoded = decoded;
      return next();
    }

    // Load user and session
    const user = await queryOne('SELECT * FROM users WHERE id = ?', [decoded.sub]);
    if (!user) {
      throw unauthorized('User not found');
    }

    // Check if user is suspended/deactivated
    if (user.status !== 'active') {
      throw forbidden(`User status is ${user.status}`);
    }

    const session = await queryOne(
      'SELECT * FROM sessions WHERE id = ? AND user_id = ? AND revoked_at IS NULL',
      [decoded.sid, decoded.sub]
    );
    if (!session) {
      throw unauthorized('Session not found or revoked');
    }

    // Check if session is expired
    if (new Date(session.expires_at) < new Date()) {
      throw unauthorized('Session expired');
    }

    req.user = user;
    req.session = session;
    req.decoded = decoded;
    next();
  } catch (err) {
    next(err);
  }
};

/** Optional auth: attach user if token exists, but don't fail if missing */
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const decoded = jwt.verify(token, env.jwtSecret);
        const user = await queryOne('SELECT * FROM users WHERE id = ?', [decoded.sub]);
        if (user && user.status === 'active') {
          req.user = user;
          req.decoded = decoded;
        }
      } catch (err) {
        // Silent fail: continue without auth
      }
    }
  } catch (err) {
    // Silent fail
  }
  next();
};

/** Require one of the specified roles */
export const requireRole = (...roles) => async (req, res, next) => {
  try {
    if (!req.user) {
      throw unauthorized('Not authenticated');
    }

    const userRoles = await query(
      `SELECT r.code FROM user_roles ur
       JOIN roles r ON ur.role_id = r.id
       WHERE ur.user_id = ?`,
      [req.user.id]
    );

    const roleCodes = userRoles.map((r) => r.code);
    const activeRole = req.session?.active_role || req.decoded?.role;
    if (!roles.some((r) => roleCodes.includes(r))) {
      throw forbidden(`Requires one of: ${roles.join(', ')}`);
    }
    if (activeRole && !roles.includes(activeRole)) {
      throw forbidden(`Active role "${activeRole}" is not permitted for this action`);
    }

    next();
  } catch (err) {
    next(err);
  }
};

/** Require admin role and specific permission */
export const requirePermission = (permissionCode) => async (req, res, next) => {
  try {
    if (!req.user) {
      throw unauthorized('Not authenticated');
    }

    // Check if user has admin role
    const hasAdmin = await queryOne(
      `SELECT 1 FROM user_roles ur
       JOIN roles r ON ur.role_id = r.id
       WHERE ur.user_id = ? AND r.is_admin = 1
       LIMIT 1`,
      [req.user.id]
    );

    if (!hasAdmin) {
      throw forbidden('Requires admin role');
    }

    // Check if user has the specific permission
    const hasPermission = await queryOne(
      `SELECT 1 FROM user_roles ur
       JOIN role_permissions rp ON ur.role_id = rp.role_id
       JOIN permissions p ON rp.permission_id = p.id
       WHERE ur.user_id = ? AND p.code = ?
       LIMIT 1`,
      [req.user.id, permissionCode]
    );

    if (!hasPermission) {
      throw forbidden(`Missing permission: ${permissionCode}`);
    }

    next();
  } catch (err) {
    next(err);
  }
};

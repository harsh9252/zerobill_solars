import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { queryOne } from '../../config/db.js';
import { getFilePath, fileExists, canAccessFile } from '../../services/files.js';
import { badRequest, forbidden, notFound, asyncHandler } from '../../utils/response.js';

const router = Router();
const ALLOWED_FOLDERS = ['kyc', 'dlp', 'amc', 'avatars', 'requirements', 'bids', 'agreements', 'projects', 'chat', 'payments', 'invoices', 'reviews', 'issues', 'support', 'b2b'];

/**
 * GET /api/v1/files/:folder/:filename
 * Authenticated document/media streaming — accessible only to resource owner or authorized admin.
 */
router.get(
  '/:folder/:filename',
  authenticate,
  asyncHandler(async (req, res) => {
    const { folder, filename } = req.params;
    if (!ALLOWED_FOLDERS.includes(folder)) {
      throw badRequest('Invalid file folder');
    }

    let fullPath;
    try {
      fullPath = getFilePath(folder, filename);
    } catch {
      throw badRequest('Invalid file path');
    }

    const relFilePath = `${folder}/${filename}`;
    let allowed = false;

    if (folder === 'kyc') {
      const hasKycPerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'vendors.kyc.review'
         LIMIT 1`,
        [req.user.id]
      );
      if (hasKycPerm) {
        allowed = true;
      } else {
        const docOwner = await queryOne(
          `SELECT v.user_id FROM vendor_kyc_documents d
           JOIN vendors v ON d.vendor_id = v.id
           WHERE d.file_path = ? LIMIT 1`,
          [relFilePath]
        );
        const logoOwner = !docOwner
          ? await queryOne('SELECT user_id FROM vendors WHERE logo_path = ? LIMIT 1', [relFilePath])
          : null;
        const ownerUserId = docOwner?.user_id ?? logoOwner?.user_id;
        if (ownerUserId && ownerUserId === req.user.id) {
          allowed = true;
        }
      }
    } else if (folder === 'dlp') {
      const hasDlpPerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'dlp.manage'
         LIMIT 1`,
        [req.user.id]
      );
      if (hasDlpPerm) {
        allowed = true;
      } else {
        const dlpOwner = await queryOne(
          `SELECT p.customer_id, v.user_id AS vendor_user_id
           FROM dlp_attachments da
           JOIN dlp_requests dr ON da.request_id = dr.id
           JOIN projects p ON dr.project_id = p.id
           JOIN vendors v ON p.vendor_id = v.id
           WHERE da.file_path = ? LIMIT 1`,
          [relFilePath]
        );
        if (dlpOwner && (dlpOwner.customer_id === req.user.id || dlpOwner.vendor_user_id === req.user.id)) {
          allowed = true;
        }
      }
    } else if (folder === 'avatars') {
      // Avatars are viewable by any authenticated user
      allowed = true;
    } else if (folder === 'requirements') {
      const reqFile = await queryOne(
        `SELECT rf.id, rf.file_kind, rf.requirement_id, r.customer_id
         FROM requirement_files rf
         JOIN requirements r ON rf.requirement_id = r.id
         WHERE rf.file_path = ? AND r.deleted_at IS NULL
         LIMIT 1`,
        [relFilePath]
      );
      if (!reqFile) {
        throw notFound('File not found');
      }
      const hasReqPerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'requirements.review'
         LIMIT 1`,
        [req.user.id]
      );
      allowed = await canAccessFile(
        { id: req.user.id, roles: hasReqPerm ? ['admin'] : [] },
        'requirement',
        reqFile.customer_id,
        { fileKind: reqFile.file_kind, requirementId: reqFile.requirement_id }
      );
    } else if (folder === 'bids') {
      const bidFile = await queryOne(
        `SELECT bd.id, bd.bid_id, b.requirement_id, b.status AS bid_status,
                v.user_id AS vendor_user_id, r.customer_id
         FROM bid_documents bd
         JOIN bids b ON bd.bid_id = b.id
         JOIN vendors v ON b.vendor_id = v.id
         JOIN requirements r ON b.requirement_id = r.id
         WHERE bd.file_path = ? AND r.deleted_at IS NULL
         LIMIT 1`,
        [relFilePath]
      );
      if (!bidFile) {
        throw notFound('File not found');
      }
      const hasBidPerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'bids.verify'
         LIMIT 1`,
        [req.user.id]
      );
      allowed = await canAccessFile(
        { id: req.user.id, roles: hasBidPerm ? ['admin'] : [] },
        'bid',
        bidFile.vendor_user_id,
        {
          bidId: bidFile.bid_id,
          requirementId: bidFile.requirement_id,
          bidStatus: bidFile.bid_status,
          customerId: bidFile.customer_id,
        }
      );
    } else if (folder === 'agreements' || folder === 'projects') {
      const hasProjPerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'projects.manage'
         LIMIT 1`,
        [req.user.id]
      );
      if (hasProjPerm) {
        allowed = true;
      } else {
        const projOwner = await queryOne(
          `SELECT p.customer_id, v.user_id AS vendor_user_id
           FROM project_agreements pa
           JOIN projects p ON pa.project_id = p.id
           JOIN vendors v ON p.vendor_id = v.id
           WHERE pa.file_path = ?
           LIMIT 1`,
          [relFilePath]
        );
        const docOwner = !projOwner
          ? await queryOne(
              `SELECT p.customer_id, v.user_id AS vendor_user_id
               FROM project_documents pd
               JOIN projects p ON pd.project_id = p.id
               JOIN vendors v ON p.vendor_id = v.id
               WHERE pd.file_path = ?
               LIMIT 1`,
              [relFilePath]
            )
          : null;
        const owner = projOwner || docOwner;
        if (!owner) {
          throw notFound('File not found');
        }
        if (owner.customer_id === req.user.id || owner.vendor_user_id === req.user.id) {
          allowed = true;
        }
      }
    } else if (folder === 'b2b') {
      const b2bVendor = await queryOne(
        "SELECT id FROM vendors WHERE user_id = ? AND kyc_status = 'approved' LIMIT 1",
        [req.user.id]
      );
      if (b2bVendor) {
        allowed = true;
      }
    } else if (folder === 'chat') {
      const hasProjPerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'projects.manage'
         LIMIT 1`,
        [req.user.id]
      );
      if (hasProjPerm) {
        allowed = true;
      } else {
        const chatOwner = await queryOne(
          `SELECT ct.customer_id, v.user_id AS vendor_user_id
           FROM chat_attachments ca
           JOIN chat_messages cm ON ca.message_id = cm.id
           JOIN chat_threads ct ON cm.thread_id = ct.id
           JOIN vendors v ON ct.vendor_id = v.id
           WHERE ca.file_path = ?
           LIMIT 1`,
          [relFilePath]
        );
        if (!chatOwner) {
          throw notFound('File not found');
        }
        if (chatOwner.customer_id === req.user.id || chatOwner.vendor_user_id === req.user.id) {
          allowed = true;
        }
      }
    } else if (folder === 'payments') {
      const hasPayPerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code IN ('payments.verify', 'projects.manage')
         LIMIT 1`,
        [req.user.id]
      );
      if (hasPayPerm) {
        allowed = true;
      } else {
        const payOwner = await queryOne(
          `SELECT pay.payer_id, p.customer_id, v.user_id AS vendor_user_id
           FROM payment_proofs pp
           JOIN payments pay ON pp.payment_id = pay.id
           LEFT JOIN projects p ON pay.project_id = p.id
           LEFT JOIN vendors v ON p.vendor_id = v.id
           WHERE pp.file_path = ?
           LIMIT 1`,
          [relFilePath]
        );
        if (!payOwner) {
          throw notFound('File not found');
        }
        if (
          payOwner.payer_id === req.user.id ||
          payOwner.customer_id === req.user.id ||
          payOwner.vendor_user_id === req.user.id
        ) {
          allowed = true;
        }
      }
    } else if (folder === 'invoices') {
      const hasInvPerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code IN ('payments.verify', 'settlements.release', 'reports.view')
         LIMIT 1`,
        [req.user.id]
      );
      if (hasInvPerm) {
        allowed = true;
      } else {
        const invOwner = await queryOne(
          `SELECT inv.billed_to_user_id, v.user_id AS billed_vendor_user_id,
                  pay.payer_id, p.customer_id, pv.user_id AS proj_vendor_user_id
           FROM invoices inv
           LEFT JOIN vendors v ON inv.billed_to_vendor_id = v.id
           LEFT JOIN payments pay ON inv.payment_id = pay.id
           LEFT JOIN projects p ON (pay.project_id = p.id OR inv.project_code = p.project_code)
           LEFT JOIN vendors pv ON p.vendor_id = pv.id
           WHERE inv.file_path = ?
           LIMIT 1`,
          [relFilePath]
        );
        if (!invOwner) {
          throw notFound('File not found');
        }
        if (
          invOwner.billed_to_user_id === req.user.id ||
          invOwner.billed_vendor_user_id === req.user.id ||
          invOwner.payer_id === req.user.id ||
          invOwner.customer_id === req.user.id ||
          invOwner.proj_vendor_user_id === req.user.id
        ) {
          allowed = true;
        }
      }
    } else if (folder === 'reviews') {
      const revPhoto = await queryOne('SELECT id FROM review_photos WHERE file_path = ? LIMIT 1', [relFilePath]);
      if (!revPhoto) {
        throw notFound('File not found');
      }
      allowed = true;
    } else if (folder === 'issues') {
      const hasIssuePerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'issues.manage'
         LIMIT 1`,
        [req.user.id]
      );
      if (hasIssuePerm) {
        allowed = true;
      } else {
        const issueOwner = await queryOne(
          `SELECT i.raised_by, p.customer_id, v.user_id AS vendor_user_id, av.user_id AS against_vendor_user_id
           FROM issue_attachments ia
           JOIN issues i ON ia.issue_id = i.id
           LEFT JOIN projects p ON i.project_id = p.id
           LEFT JOIN vendors v ON p.vendor_id = v.id
           LEFT JOIN vendors av ON i.against_vendor_id = av.id
           WHERE ia.file_path = ?
           LIMIT 1`,
          [relFilePath]
        );
        if (!issueOwner) {
          throw notFound('File not found');
        }
        if (
          issueOwner.raised_by === req.user.id ||
          issueOwner.customer_id === req.user.id ||
          issueOwner.vendor_user_id === req.user.id ||
          issueOwner.against_vendor_user_id === req.user.id
        ) {
          allowed = true;
        }
      }
    } else if (folder === 'support') {
      const hasSupportPerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'issues.manage'
         LIMIT 1`,
        [req.user.id]
      );
      if (hasSupportPerm) {
        allowed = true;
      } else {
        const ticket = await queryOne('SELECT user_id FROM support_tickets WHERE attachment_path = ? LIMIT 1', [relFilePath]);
        if (!ticket) {
          throw notFound('File not found');
        }
        if (ticket.user_id === req.user.id) {
          allowed = true;
        }
      }
    } else if (folder === 'amc') {
      const hasAmcPerm = await queryOne(
        `SELECT 1 FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         JOIN role_permissions rp ON r.id = rp.role_id
         JOIN permissions p ON rp.permission_id = p.id
         WHERE ur.user_id = ? AND r.is_admin = 1 AND p.code = 'dlp.manage'
         LIMIT 1`,
        [req.user.id]
      );
      if (hasAmcPerm) {
        allowed = true;
      } else {
        const attOwner = await queryOne(
          `SELECT s.customer_id, v.user_id AS vendor_user_id
           FROM amc_attachments aa
           JOIN amc_subscriptions s ON aa.subscription_id = s.id
           LEFT JOIN vendors v ON s.vendor_id = v.id
           WHERE aa.file_path = ?
           LIMIT 1`,
          [relFilePath]
        );
        const repOwner = !attOwner
          ? await queryOne(
              `SELECT s.customer_id, v.user_id AS vendor_user_id
               FROM service_reports sr
               JOIN amc_visits av ON sr.visit_id = av.id
               JOIN amc_subscriptions s ON av.subscription_id = s.id
               LEFT JOIN vendors v ON s.vendor_id = v.id
               WHERE sr.file_path = ?
               LIMIT 1`,
              [relFilePath]
            )
          : null;
        const owner = attOwner || repOwner;
        if (!owner) {
          throw notFound('File not found');
        }
        if (owner.customer_id === req.user.id || owner.vendor_user_id === req.user.id) {
          allowed = true;
        }
      }
    } else if (folder === 'b2b') {
      const b2bVendor = await queryOne(
        "SELECT id FROM vendors WHERE user_id = ? AND kyc_status = 'approved' LIMIT 1",
        [req.user.id]
      );
      if (b2bVendor) {
        allowed = true;
      }
    }

    if (!allowed) {
      throw forbidden('You are not authorized to view this document');
    }

    if (!fileExists(fullPath)) {
      throw notFound('File not found');
    }

    res.sendFile(fullPath);
  })
);

export default router;

import { Router } from 'express';
import { authenticate, requirePermission } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();
const supportUpload = uploader({ folder: 'support', types: 'document', maxMB: 10 }).single('file');

// Authenticated users (Customer / Vendor): Help & Support / Contact Us
router.post(
  '/tickets',
  authenticate,
  supportUpload,
  validate(schema.createSupportTicketSchema),
  controller.createSupportTicket
);

router.get('/tickets', authenticate, controller.listMySupportTickets);

// Admin: list and respond to support tickets
router.get(
  '/admin/tickets',
  authenticate,
  requirePermission('issues.manage'),
  validate(schema.adminListTicketsSchema),
  controller.adminListSupportTickets
);

router.patch(
  '/admin/tickets/:id',
  authenticate,
  requirePermission('issues.manage'),
  validate(schema.adminUpdateTicketSchema),
  controller.adminUpdateSupportTicket
);

export default router;

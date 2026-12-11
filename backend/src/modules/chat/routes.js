import { Router } from 'express';
import { authenticate, requirePermission } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();

const chatUpload = uploader({ folder: 'chat', types: 'document', maxMB: 10 }).fields([
  { name: 'attachments', maxCount: 5 },
  { name: 'files', maxCount: 5 },
  { name: 'file', maxCount: 5 },
]);

// Admin read-only chat history by project code
router.get(
  '/admin/project/:code',
  authenticate,
  requirePermission('projects.manage'),
  validate(schema.adminProjectCodeParamSchema),
  controller.adminGetProjectChat
);

// Participant threads & messages
router.get(
  '/threads',
  authenticate,
  validate(schema.listThreadsSchema),
  controller.listThreads
);

router.get(
  '/threads/:id/messages',
  authenticate,
  validate(schema.listMessagesSchema),
  controller.getMessages
);

router.post(
  '/threads/:id/messages',
  authenticate,
  chatUpload,
  validate(schema.sendMessageSchema),
  controller.sendMessage
);

router.post(
  '/threads/:id/read',
  authenticate,
  validate(schema.markReadSchema),
  controller.markRead
);

export default router;

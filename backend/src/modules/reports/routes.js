import { Router } from 'express';
import { authenticate, requirePermission } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();

// All reports require authentication + 'reports.view' permission
router.use(authenticate, requirePermission('reports.view'));

// Marketplace & Platform reports
router.get('/customers', validate(schema.reportQuerySchema), controller.customersReport);
router.get('/vendors', validate(schema.reportQuerySchema), controller.vendorsReport);
router.get('/requirements', validate(schema.reportQuerySchema), controller.requirementsReport);
router.get('/projects', validate(schema.reportQuerySchema), controller.projectsReport);
router.get('/dlp-amc', validate(schema.reportQuerySchema), controller.dlpAmcReport);
router.get('/platform-usage', validate(schema.reportQuerySchema), controller.platformUsageReport);

// Finance reports additionally require finance permissions (so marketplace_admin gets 403)
router.get('/payments', requirePermission('payments.verify'), validate(schema.reportQuerySchema), controller.paymentsReport);
router.get('/settlements', requirePermission('settlements.release'), validate(schema.reportQuerySchema), controller.settlementsReport);
router.get('/gst', requirePermission('payments.verify'), validate(schema.reportQuerySchema), controller.gstReport);

export default router;

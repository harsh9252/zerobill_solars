import { Router } from 'express';
import { authenticate, requirePermission } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();

// Active ads for placement display
router.get('/active', validate(schema.activeAdsQuerySchema), controller.getActiveAds);

// Admin CRUD for ad_slots & ad_campaigns (requires 'ads.manage')
router.get('/admin/slots', authenticate, requirePermission('ads.manage'), validate(schema.listSlotsSchema), controller.listSlots);
router.post('/admin/slots', authenticate, requirePermission('ads.manage'), validate(schema.createSlotSchema), controller.createSlot);
router.put('/admin/slots/:id', authenticate, requirePermission('ads.manage'), validate(schema.updateSlotSchema), controller.updateSlot);
router.delete('/admin/slots/:id', authenticate, requirePermission('ads.manage'), validate(schema.idParamSchema), controller.deleteSlot);

router.get('/admin/campaigns', authenticate, requirePermission('ads.manage'), validate(schema.listCampaignsSchema), controller.listCampaigns);
router.post('/admin/campaigns', authenticate, requirePermission('ads.manage'), validate(schema.createCampaignSchema), controller.createCampaign);
router.put('/admin/campaigns/:id', authenticate, requirePermission('ads.manage'), validate(schema.updateCampaignSchema), controller.updateCampaign);
router.patch('/admin/campaigns/:id/status', authenticate, requirePermission('ads.manage'), validate(schema.updateCampaignStatusSchema), controller.updateCampaignStatus);
router.delete('/admin/campaigns/:id', authenticate, requirePermission('ads.manage'), validate(schema.idParamSchema), controller.deleteCampaign);

export default router;

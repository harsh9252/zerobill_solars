import { Router } from 'express';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { loadVendor, requireApprovedVendor, checkVendorSuspension } from '../../middlewares/vendor.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();
const uploadB2b = uploader({ folder: 'b2b', types: 'document', maxMB: 10 });

// All B2B routes are restricted to approved vendors (B2C customers never see B2B)
router.use(authenticate, requireRole('vendor'), loadVendor, checkVendorSuspension, requireApprovedVendor);

router.get('/profile', controller.getProfile);

router.get('/listings', validate(schema.listingsQuerySchema), controller.listListings);
router.post('/listings', uploadB2b.single('image'), validate(schema.createListingSchema), controller.createListing);
router.put('/listings/:id', uploadB2b.single('image'), validate(schema.updateListingSchema), controller.updateListing);
router.delete('/listings/:id', validate(schema.idParamSchema), controller.deleteListing);

router.get('/requirements', validate(schema.requirementsQuerySchema), controller.listRequirements);
router.post('/requirements', uploadB2b.array('files', 10), validate(schema.createRequirementSchema), controller.createRequirement);
router.get('/requirements/:id', validate(schema.idParamSchema), controller.getRequirementDetail);
router.post('/requirements/:id/save', validate(schema.idParamSchema), controller.saveRequirement);
router.delete('/requirements/:id/save', validate(schema.idParamSchema), controller.unsaveRequirement);
router.post('/requirements/:id/bids', uploadB2b.array('files', 10), validate(schema.submitBidSchema), controller.submitBid);
router.post('/requirements/:id/finalize', validate(schema.finalizeSchema), controller.finalizeRequirement);

router.put('/bids/:id', uploadB2b.array('files', 10), validate(schema.updateBidSchema), controller.updateBid);
router.delete('/bids/:id', validate(schema.idParamSchema), controller.deleteBid);

router.get('/orders', validate(schema.ordersQuerySchema), controller.listOrders);
router.post('/orders/:id/pay', validate(schema.payOrderSchema), controller.payOrder);
router.post('/orders/:id/dispute', uploadB2b.array('files', 5), validate(schema.disputeOrderSchema), controller.disputeOrder);

router.post('/reports', validate(schema.reportSchema), controller.reportB2b);

export default router;

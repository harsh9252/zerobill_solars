import { Router } from 'express';
import { authenticate, optionalAuth, requireRole } from '../../middlewares/auth.js';
import { loadVendor, checkVendorSuspension } from '../../middlewares/vendor.js';
import { validate } from '../../middlewares/validate.js';
import { uploader } from '../../middlewares/upload.js';
import * as schema from './schema.js';
import * as controller from './controller.js';

const router = Router();
const vendorGuard = [authenticate, requireRole('vendor'), loadVendor, checkVendorSuspension];
const reviewUpload = uploader({ folder: 'reviews', types: 'image', maxMB: 10 }).array('photos', 5);

// Public / customer comparison: vendor ratings & reviews
router.get('/vendor/:vendorId', optionalAuth, validate(schema.vendorReviewsParamSchema), controller.getVendorReviews);

// Customer's own reviews
router.get('/mine', authenticate, requireRole('customer'), controller.listMyReviews);

// Project review lookup (customer/vendor/admin)
router.get('/project/:code', authenticate, validate(schema.projectCodeParamSchema), controller.getProjectReview);

// Customer: submit review (only after project completion)
router.post(
  '/',
  authenticate,
  requireRole('customer'),
  reviewUpload,
  validate(schema.createReviewSchema),
  controller.createReview
);

// Customer: edit review within review_edit_window_days
router.put(
  '/:id',
  authenticate,
  requireRole('customer'),
  reviewUpload,
  validate(schema.updateReviewSchema),
  controller.updateReview
);

// Vendor: reply once to a review
router.post(
  '/:id/reply',
  ...vendorGuard,
  validate(schema.replyReviewSchema),
  controller.replyToReview
);

export default router;

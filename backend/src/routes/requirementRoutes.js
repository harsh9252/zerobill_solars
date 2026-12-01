import express from 'express';
import RequirementController from '../controllers/requirementController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All requirement routes require user authentication
router.use(authenticateToken);

router.post('/', RequirementController.createRequirement);
router.get('/', RequirementController.getMyRequirements);

export default router;

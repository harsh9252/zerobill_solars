import { Router } from 'express';
import UserController from '../controllers/userController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = Router();

// Protected profile update route
router.put('/profile', authenticateToken, UserController.updateProfile);

// Bank account routes
router.post('/bank-account', authenticateToken, UserController.saveBankAccount);
router.get('/bank-account', authenticateToken, UserController.getBankAccount);

// KYC and documents route
router.post('/kyc', authenticateToken, UserController.saveKyc);

export default router;

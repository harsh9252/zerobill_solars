import { Router } from 'express';
import AuthController from '../controllers/authController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = Router();

// Public Auth Endpoints
router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.post('/otp/request', AuthController.requestOtp);
router.post('/otp/verify', AuthController.verifyOtp);

// Protected Auth Endpoints
router.get('/me', authenticateToken, AuthController.getMe);
router.post('/logout', authenticateToken, AuthController.logout);

export default router;

import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { authenticateToken } from '../middleware/auth';
import { validateRequest, authSchema, registerSchema, updateUserSchema, changePasswordSchema } from '../middleware/validation';
import { generateCSRF, verifyCSRF } from '../middleware/csrf';

const router = Router();

// Public routes
router.get('/csrf', generateCSRF, (req, res) => {
  res.json({ success: true, message: 'CSRF token generated' });
});
router.post('/register', validateRequest(registerSchema), AuthController.register);
router.post('/login', validateRequest(authSchema), AuthController.login);
router.post('/refresh', AuthController.refreshToken);

// Protected routes
router.get('/profile', authenticateToken, AuthController.getProfile as any);
router.put('/profile', authenticateToken, validateRequest(updateUserSchema), AuthController.updateProfile as any);
router.put('/change-password', authenticateToken, validateRequest(changePasswordSchema), AuthController.changePassword as any);
router.post('/logout', authenticateToken, AuthController.logout as any);

export default router;

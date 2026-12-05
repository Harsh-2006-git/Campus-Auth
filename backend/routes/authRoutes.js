import express from 'express';
import {
  googleAuth,
  getAuthProfile,
  regeneratePasskey,
  verifyPasskey,
  revokePasskey,
} from '../controllers/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimiters.js';

const router = express.Router();

router.post('/google', authRateLimiter, googleAuth);
router.get('/profile', authMiddleware, getAuthProfile);
router.post('/passkey/regenerate', authMiddleware, regeneratePasskey);
router.post('/passkey/verify', authRateLimiter, verifyPasskey);
router.post('/passkey/revoke', authMiddleware, revokePasskey);

export default router;

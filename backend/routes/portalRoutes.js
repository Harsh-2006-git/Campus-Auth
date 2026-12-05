import express from 'express';
import { portalAuthRateLimiter } from '../middleware/rateLimiters.js';
import { authenticatePortal, getPortalStatus, logoutPortal } from '../controllers/portalController.js';

const router = express.Router();

router.post('/authenticate', portalAuthRateLimiter, authenticatePortal);
router.get('/status', getPortalStatus);
router.post('/logout', logoutPortal);

export default router;

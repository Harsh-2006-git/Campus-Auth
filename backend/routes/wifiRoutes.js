import express from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import { credentialResetRateLimiter } from '../middleware/rateLimiters.js';
import {
  generateCredentials,
  getCredentials,
  resetCredentials,
  revokeOwnCredentials,
  getWifiStatus,
  getMyDevices,
  removeMyDevice,
  getMySessions,
  getMyAuthLogs,
} from '../controllers/wifiController.js';

const router = express.Router();

router.post('/credentials/generate', authMiddleware, credentialResetRateLimiter, generateCredentials);
router.get('/credentials', authMiddleware, getCredentials);
router.post('/credentials/reset', authMiddleware, credentialResetRateLimiter, resetCredentials);
router.post('/credentials/revoke', authMiddleware, revokeOwnCredentials);
router.get('/status', authMiddleware, getWifiStatus);
router.get('/devices', authMiddleware, getMyDevices);
router.delete('/devices/:id', authMiddleware, removeMyDevice);
router.get('/sessions', authMiddleware, getMySessions);
router.get('/logs', authMiddleware, getMyAuthLogs);

export default router;

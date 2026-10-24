import express from 'express';
import { registerApp, getMyAppDetails, getPendingApps, approveApp, getAllApps } from '../controllers/applicationController.js';
import authMiddleware, { isAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Developer Routes
router.post('/register', authMiddleware, registerApp);
router.get('/my-apps', authMiddleware, getMyAppDetails);

// Admin Routes
router.get('/admin/all', authMiddleware, isAdmin, getAllApps);
router.get('/admin/pending', authMiddleware, isAdmin, getPendingApps);
router.put('/admin/approve/:appId', authMiddleware, isAdmin, approveApp);

export default router;

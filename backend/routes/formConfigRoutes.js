import express from 'express';
import { getFormConfig, updateFormConfig } from '../controllers/formConfigController.js';
import authMiddleware, { isAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Publicly available to students during onboarding
router.get('/onboarding', getFormConfig);

// Restricted to admins
router.put('/onboarding', authMiddleware, isAdmin, updateFormConfig);

export default router;

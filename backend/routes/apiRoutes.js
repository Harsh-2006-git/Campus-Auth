import express from 'express';
import { lookupStudent } from '../controllers/apiController.js';

const router = express.Router();

// The public-facing institutional API
router.get('/student-lookup', lookupStudent);

export default router;

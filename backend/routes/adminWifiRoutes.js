import express from 'express';
import authMiddleware, { isAdmin } from '../middleware/authMiddleware.js';
import {
  getWifiOverview,
  getAdminWifiStudents,
  activateStudentWifi,
  suspendStudentWifi,
  blockStudentWifi,
  revokeStudentWifi,
  resetStudentWifiCredentials,
  getAdminSessions,
  getAdminAuthLogs,
  adminDisconnectOrRemoveDevice,
  getAdminSystemSettings,
  updateAdminSystemSettings,
  syncStudentToRadius,
} from '../controllers/adminWifiController.js';

const router = express.Router();

router.use(authMiddleware, isAdmin);

router.get('/overview', getWifiOverview);
router.get('/students', getAdminWifiStudents);
router.get('/sessions', getAdminSessions);
router.get('/logs', getAdminAuthLogs);

router.patch('/students/:id/activate', activateStudentWifi);
router.patch('/students/:id/suspend', suspendStudentWifi);
router.patch('/students/:id/block', blockStudentWifi);
router.post('/students/:id/revoke', revokeStudentWifi);
router.post('/students/:id/reset-credentials', resetStudentWifiCredentials);
router.post('/students/:id/sync-radius', syncStudentToRadius);

router.delete('/devices/:id', adminDisconnectOrRemoveDevice);

router.get('/settings', getAdminSystemSettings);
router.put('/settings', updateAdminSystemSettings);

export default router;

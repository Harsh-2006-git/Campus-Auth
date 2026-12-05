import express from 'express';
import gatewayAuth from '../middleware/gatewayAuth.js';
import {
  authorizeGatewayDevice,
  disconnectGatewayDevice,
  getGatewayStatus,
  registerGateway,
  syncGatewayAccounting,
  getGatewaySessions,
} from '../controllers/gatewayController.js';

const router = express.Router();

router.use(gatewayAuth);

router.post('/register', registerGateway);
router.post('/authorize', authorizeGatewayDevice);
router.post('/disconnect', disconnectGatewayDevice);
router.post('/accounting', syncGatewayAccounting);
router.get('/sessions', getGatewaySessions);
router.get('/status', getGatewayStatus);

export default router;

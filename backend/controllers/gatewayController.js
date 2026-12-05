import { getGatewayAdapter } from '../services/gateway/index.js';
import { recordAuthLog } from '../utils/auditLogger.js';
import WifiSession from '../models/WifiSession.js';
import WifiDevice from '../models/WifiDevice.js';
import WifiAccount from '../models/WifiAccount.js';
import GatewayNode from '../models/GatewayNode.js';
import { getRadiusPool, isRadiusSqlConfigured } from '../config/radiusDb.js';

export const authorizeGatewayDevice = async (req, res) => {
  try {
    const { username, macAddress, ipAddress, gatewaySessionId, sessionTimeoutSeconds } = req.body || {};
    if (!username) {
      return res.status(400).json({ success: false, message: 'username is required.' });
    }

    const gateway = await getGatewayAdapter();
    const result = await gateway.authorizeDevice({
      username,
      macAddress,
      ipAddress,
      gatewaySessionId,
      sessionTimeoutSeconds,
    });

    if (!result.ok) {
      await recordAuthLog({
        wifiUsername: username,
        eventType: 'gateway_error',
        success: false,
        reason: result.error,
        macAddress,
        ipAddress,
      });
      return res.status(502).json({ success: false, message: result.error });
    }

    return res.status(200).json({ success: true, result: result.data });
  } catch (error) {
    console.error('Gateway authorize error:', error);
    return res.status(500).json({ success: false, message: 'Gateway authorization error.' });
  }
};

export const disconnectGatewayDevice = async (req, res) => {
  try {
    const { macAddress, gatewaySessionId, username } = req.body || {};
    if (!macAddress && !gatewaySessionId && !username) {
      return res.status(400).json({
        success: false,
        message: 'Provide macAddress, gatewaySessionId, or username.',
      });
    }

    const gateway = await getGatewayAdapter();
    const result = await gateway.disconnectDevice({ macAddress, gatewaySessionId, username });

    if (gatewaySessionId) {
      await WifiSession.updateMany(
        { gatewaySessionId, status: 'active' },
        { $set: { status: 'terminated', endedAt: new Date(), terminateCause: 'Gateway-Disconnect' } }
      );
    }
    if (macAddress) {
      await WifiDevice.updateMany(
        { macAddress: String(macAddress).toUpperCase(), status: 'active' },
        { $set: { status: 'disconnected', lastSeenAt: new Date() } }
      );
    }

    if (!result.ok) {
      await recordAuthLog({
        wifiUsername: username || '',
        eventType: 'gateway_error',
        success: false,
        reason: result.error,
        macAddress: macAddress || '',
      });
      return res.status(502).json({ success: false, message: result.error });
    }

    return res.status(200).json({ success: true, message: 'Device disconnected via gateway.', result: result.data });
  } catch (error) {
    console.error('Gateway disconnect error:', error);
    return res.status(500).json({ success: false, message: 'Gateway disconnect error.' });
  }
};

export const getGatewayStatus = async (req, res) => {
  try {
    const gateway = await getGatewayAdapter();
    const health = await gateway.getHealthStatus();
    const nodes = await GatewayNode.find().sort({ updatedAt: -1 });
    return res.status(200).json({ success: true, gateway: health, registeredGateways: nodes });
  } catch (error) {
    console.error('Gateway status error:', error);
    return res.status(500).json({ success: false, message: 'Failed to inspect gateway status.' });
  }
};

export const registerGateway = async (req, res) => {
  try {
    const { name, nasIdentifier, vendor, ipAddress, location = '' } = req.body || {};
    if (!name || !nasIdentifier || !vendor || !ipAddress) {
      return res.status(400).json({
        success: false,
        message: 'name, nasIdentifier, vendor, and ipAddress are required.',
      });
    }

    const node = await GatewayNode.findOneAndUpdate(
      { nasIdentifier: String(nasIdentifier).trim() },
      {
        $set: {
          name: String(name).trim(),
          vendor,
          ipAddress: String(ipAddress).trim(),
          location: String(location).trim(),
          status: 'active',
          lastHeartbeatAt: new Date(),
          registeredBy: req.user?.userId || null,
        },
      },
      { upsert: true, new: true }
    );

    // Sync NAS entry to FreeRADIUS SQL `nas` table if configured (without storing shared secrets in MongoDB)
    if (isRadiusSqlConfigured() && req.body?.radiusSecret) {
      const pool = getRadiusPool();
      await pool.query(
        `INSERT INTO nas (nasname, shortname, type, secret, description)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING`,
        [node.ipAddress, node.nasIdentifier, node.vendor, req.body.radiusSecret, node.location || node.name]
      );
    }

    return res.status(201).json({ success: true, gateway: node });
  } catch (error) {
    console.error('Register gateway error:', error);
    return res.status(500).json({ success: false, message: 'Failed to register gateway.' });
  }
};

export const syncGatewayAccounting = async (req, res) => {
  try {
    const {
      username,
      gatewaySessionId,
      macAddress = '',
      ipAddress = '',
      nasIpAddress = '',
      bytesIn = 0,
      bytesOut = 0,
      status = 'active',
      terminateCause = '',
    } = req.body || {};

    if (!username || !gatewaySessionId) {
      return res.status(400).json({
        success: false,
        message: 'username and gatewaySessionId are required.',
      });
    }

    const normalizedUsername = String(username).trim().toUpperCase();
    const account = await WifiAccount.findOne({ wifiUsername: normalizedUsername });
    if (!account) {
      return res.status(404).json({ success: false, message: 'Wi-Fi account not found.' });
    }

    const update = {
      userId: account.userId,
      wifiAccountId: account._id,
      wifiUsername: normalizedUsername,
      macAddress: String(macAddress).toUpperCase(),
      ipAddress,
      nasIpAddress,
      bytesIn: Number(bytesIn) || 0,
      bytesOut: Number(bytesOut) || 0,
      status: status === 'closed' || status === 'terminated' ? status : 'active',
      ...(terminateCause ? { terminateCause } : {}),
      ...(status === 'closed' || status === 'terminated' ? { endedAt: new Date() } : {}),
    };

    const session = await WifiSession.findOneAndUpdate(
      { gatewaySessionId },
      { $set: update, $setOnInsert: { deviceId: `GW-${gatewaySessionId}`, startedAt: new Date() } },
      { upsert: true, new: true }
    );

    return res.status(200).json({ success: true, session });
  } catch (error) {
    console.error('Gateway accounting sync error:', error);
    return res.status(500).json({ success: false, message: 'Failed to synchronize gateway accounting.' });
  }
};

export const getGatewaySessions = async (req, res) => {
  try {
    const gateway = await getGatewayAdapter();
    const resData = await gateway.getActiveSessions();
    if (!resData.ok) {
      return res.status(502).json({ success: false, message: resData.error });
    }
    return res.status(200).json({ success: true, sessions: resData.data });
  } catch (error) {
    console.error('Gateway sessions fetch error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch gateway sessions.' });
  }
};

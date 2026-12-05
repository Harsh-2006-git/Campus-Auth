import crypto from 'crypto';
import WifiAccount from '../models/WifiAccount.js';
import WifiDevice from '../models/WifiDevice.js';
import WifiSession from '../models/WifiSession.js';
import SystemSettings from '../models/SystemSettings.js';
import { sendRadiusAccessRequest } from '../services/radiusClient.js';
import { getGatewayAdapter } from '../services/gateway/index.js';
import { recordAuthLog } from '../utils/auditLogger.js';

const DEFAULT_FALLBACK_REDIRECT = '/';

/**
 * Prevents open-redirect attacks by allowing only relative paths or URLs whose hostname
 * matches configured gateway/portal allowlisted hosts.
 */
export const validatePortalRedirectUrl = (candidateUrl, allowedHosts = []) => {
  if (!candidateUrl || typeof candidateUrl !== 'string') {
    return null;
  }

  const trimmed = candidateUrl.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return null;
    }

    const envHosts = (process.env.PORTAL_ALLOWED_REDIRECT_HOSTS || '')
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
    const allAllowed = new Set([
      ...allowedHosts.map((h) => String(h).trim().toLowerCase()),
      ...envHosts,
    ]);

    if (allAllowed.has(parsed.hostname.toLowerCase())) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
};

const detectDeviceName = (userAgent = '', explicitName = '') => {
  if (explicitName && String(explicitName).trim()) {
    return String(explicitName).trim().slice(0, 60);
  }
  const ua = String(userAgent).toLowerCase();
  if (ua.includes('iphone')) return 'iPhone';
  if (ua.includes('ipad')) return 'iPad';
  if (ua.includes('android')) return 'Android Device';
  if (ua.includes('windows')) return 'Windows PC';
  if (ua.includes('macintosh') || ua.includes('mac os')) return 'Mac';
  if (ua.includes('linux')) return 'Linux Device';
  return 'Wi-Fi Client';
};

export const authenticatePortal = async (req, res) => {
  const {
    username,
    password,
    gatewaySessionId = '',
    macAddress = '',
    ipAddress = '',
    nasId = '',
    deviceName = '',
    redirectUrl = '',
  } = req.body || {};

  const normalizedUsername = String(username || '').trim().toUpperCase();
  const userAgent = req.get('user-agent') || '';
  const clientIp = ipAddress || req.ip || '';

  try {
    if (!normalizedUsername || !password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Wi-Fi username and password are required.',
      });
    }

    const settings = await SystemSettings.getSettings();
    const safeRedirect = validatePortalRedirectUrl(redirectUrl, settings.allowedRedirectHosts) || DEFAULT_FALLBACK_REDIRECT;

    // Require gateway-provided session context in strict gateway-bound mode
    if (process.env.REQUIRE_GATEWAY_SESSION === 'true' && !gatewaySessionId) {
      await recordAuthLog({
        wifiUsername: normalizedUsername,
        eventType: 'portal_login',
        success: false,
        reason: 'Missing gateway-validated session identifier',
        ipAddress: clientIp,
        nasId,
        userAgent,
      });
      return res.status(400).json({
        success: false,
        message: 'Connect through the institute Wi-Fi captive portal redirect so the gateway session is verified.',
      });
    }

    const account = await WifiAccount.findOne({ wifiUsername: normalizedUsername });
    if (!account) {
      await recordAuthLog({
        wifiUsername: normalizedUsername,
        eventType: 'portal_login',
        success: false,
        reason: 'Unknown Wi-Fi username',
        ipAddress: clientIp,
        macAddress,
        nasId,
        userAgent,
      });
      return res.status(401).json({
        success: false,
        message: 'Invalid Wi-Fi username or password.',
      });
    }

    if (account.wifiStatus !== 'active') {
      await recordAuthLog({
        userId: account.userId,
        wifiUsername: normalizedUsername,
        eventType: 'portal_login',
        success: false,
        reason: `Account status is ${account.wifiStatus}`,
        ipAddress: clientIp,
        macAddress,
        nasId,
        userAgent,
      });
      return res.status(403).json({
        success: false,
        message: `Your Wi-Fi account is currently ${account.wifiStatus}. Contact the MITS Network Administrator.`,
      });
    }

    if (account.expiresAt && account.expiresAt < new Date()) {
      account.wifiStatus = 'expired';
      await account.save();
      await recordAuthLog({
        userId: account.userId,
        wifiUsername: normalizedUsername,
        eventType: 'portal_login',
        success: false,
        reason: 'Wi-Fi account expired',
        ipAddress: clientIp,
        macAddress,
        nasId,
        userAgent,
      });
      return res.status(403).json({
        success: false,
        message: 'Your Wi-Fi account has expired. Please renew or contact the administrator.',
      });
    }

    // Never trust a client-supplied MAC alone; bind device identity to gatewaySessionId when present
    const normalizedMac = String(macAddress || '').trim().toUpperCase();
    const effectiveDeviceId = gatewaySessionId
      ? `GW-${crypto.createHash('sha256').update(String(gatewaySessionId)).digest('hex').slice(0, 16).toUpperCase()}`
      : normalizedMac
        ? `MAC-${normalizedMac.replace(/[^A-F0-9]/g, '')}`
        : `SESS-${crypto.createHash('sha256').update(`${normalizedUsername}:${clientIp}:${userAgent}`).digest('hex').slice(0, 16).toUpperCase()}`;

    // Check active device limit before authorizing new device
    const activeDevices = await WifiDevice.find({
      wifiAccountId: account._id,
      status: 'active',
    });
    const isAlreadyActiveDevice = activeDevices.some(
      (d) => d.deviceId === effectiveDeviceId || (normalizedMac && d.macAddress === normalizedMac)
    );
    const maxAllowed = account.maxDevices || settings.maxDevicesPerStudent || 2;

    if (!isAlreadyActiveDevice && activeDevices.length >= maxAllowed) {
      await recordAuthLog({
        userId: account.userId,
        wifiUsername: normalizedUsername,
        eventType: 'portal_login',
        success: false,
        reason: `Device limit exceeded (${activeDevices.length}/${maxAllowed})`,
        ipAddress: clientIp,
        macAddress: normalizedMac,
        nasId,
        userAgent,
      });
      return res.status(403).json({
        success: false,
        message: `Device limit reached (${maxAllowed} active devices allowed). Disconnect an existing device from your CampusAuth profile first.`,
      });
    }

    // Step 1: Real FreeRADIUS Access-Request verification (fails closed if unreachable or Access-Reject)
    const radiusResult = await sendRadiusAccessRequest({
      username: normalizedUsername,
      password,
      macAddress: normalizedMac,
      ipAddress: clientIp,
    });

    await recordAuthLog({
      userId: account.userId,
      wifiUsername: normalizedUsername,
      eventType: 'radius_auth',
      success: Boolean(radiusResult.accepted),
      reason: radiusResult.reason,
      ipAddress: clientIp,
      macAddress: normalizedMac,
      nasId,
      userAgent,
    });

    if (!radiusResult.accepted) {
      const statusCode = radiusResult.unavailable ? 503 : 401;
      return res.status(statusCode).json({
        success: false,
        radiusUnavailable: Boolean(radiusResult.unavailable),
        message: radiusResult.unavailable
          ? 'Authentication service (FreeRADIUS) is currently unavailable. Access cannot be granted.'
          : (radiusResult.reason || 'Invalid Wi-Fi username or password.'),
      });
    }

    // Step 2: Authorize the device on the Wi-Fi Gateway (Approach B) unless operating in radius-direct mode
    const portalMode = process.env.PORTAL_GATEWAY_MODE || 'gateway-api';
    if (portalMode !== 'radius-direct') {
      const gateway = await getGatewayAdapter();
      const gwResult = await gateway.authorizeDevice({
        username: normalizedUsername,
        macAddress: normalizedMac,
        ipAddress: clientIp,
        gatewaySessionId,
        sessionTimeoutSeconds: radiusResult.attributes?.sessionTimeout || settings.sessionTimeoutSeconds || 28800,
      });

      if (!gwResult.ok) {
        await recordAuthLog({
          userId: account.userId,
          wifiUsername: normalizedUsername,
          eventType: 'gateway_error',
          success: false,
          reason: gwResult.error || 'Gateway authorization failed',
          ipAddress: clientIp,
          macAddress: normalizedMac,
          nasId,
          userAgent,
        });
        return res.status(502).json({
          success: false,
          gatewayUnavailable: true,
          message: gwResult.error || 'Wi-Fi gateway authorization failed. Access denied.',
        });
      }
    }

    // Record device and active session
    const resolvedDeviceName = detectDeviceName(userAgent, deviceName);
    await WifiDevice.findOneAndUpdate(
      { wifiAccountId: account._id, deviceId: effectiveDeviceId },
      {
        $set: {
          userId: account.userId,
          wifiAccountId: account._id,
          deviceId: effectiveDeviceId,
          deviceName: resolvedDeviceName,
          macAddress: normalizedMac,
          isGatewayValidated: Boolean(gatewaySessionId),
          ipAddress: clientIp,
          gatewaySessionId,
          nasId,
          userAgent,
          status: 'active',
          lastSeenAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    const session = await WifiSession.create({
      userId: account.userId,
      wifiAccountId: account._id,
      wifiUsername: normalizedUsername,
      deviceId: effectiveDeviceId,
      deviceName: resolvedDeviceName,
      macAddress: normalizedMac,
      ipAddress: clientIp,
      gatewaySessionId,
      nasId,
      status: 'active',
      startedAt: new Date(),
    });

    await recordAuthLog({
      userId: account.userId,
      wifiUsername: normalizedUsername,
      eventType: 'portal_login',
      success: true,
      reason: 'Captive portal login accepted by FreeRADIUS and gateway',
      ipAddress: clientIp,
      macAddress: normalizedMac,
      nasId,
      userAgent,
    });

    return res.status(200).json({
      success: true,
      message: 'Connected to MITS Gwalior Institute Wi-Fi.',
      session: {
        sessionId: session._id,
        wifiUsername: normalizedUsername,
        deviceId: effectiveDeviceId,
        deviceName: resolvedDeviceName,
        startedAt: session.startedAt,
        sessionTimeoutSeconds: radiusResult.attributes?.sessionTimeout || settings.sessionTimeoutSeconds || 28800,
      },
      redirectUrl: safeRedirect,
    });
  } catch (error) {
    console.error('Captive portal authentication error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal authentication error. Please try again.',
    });
  }
};

export const getPortalStatus = async (req, res) => {
  try {
    const { sessionId = '', gatewaySessionId = '' } = req.query;
    const settings = await SystemSettings.getSettings();

    let activeSession = null;
    if (sessionId) {
      activeSession = await WifiSession.findOne({ _id: sessionId, status: 'active' });
    } else if (gatewaySessionId) {
      activeSession = await WifiSession.findOne({ gatewaySessionId, status: 'active' });
    }

    return res.status(200).json({
      success: true,
      instituteName: 'Madhav Institute of Technology and Science (MITS), Gwalior',
      gatewayName: settings.gatewayName,
      connected: Boolean(activeSession),
      session: activeSession
        ? {
            sessionId: activeSession._id,
            wifiUsername: activeSession.wifiUsername,
            deviceName: activeSession.deviceName,
            startedAt: activeSession.startedAt,
          }
        : null,
    });
  } catch (error) {
    console.error('Portal status error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const logoutPortal = async (req, res) => {
  try {
    const { sessionId = '', gatewaySessionId = '' } = req.body || {};

    const query = sessionId
      ? { _id: sessionId, status: 'active' }
      : gatewaySessionId
        ? { gatewaySessionId, status: 'active' }
        : null;

    if (!query) {
      return res.status(400).json({ success: false, message: 'sessionId or gatewaySessionId is required.' });
    }

    const session = await WifiSession.findOne(query);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Active Wi-Fi session not found.' });
    }

    session.status = 'closed';
    session.endedAt = new Date();
    session.terminateCause = 'User-Request';
    await session.save();

    await WifiDevice.findOneAndUpdate(
      { wifiAccountId: session.wifiAccountId, deviceId: session.deviceId },
      { $set: { status: 'disconnected', lastSeenAt: new Date() } }
    );

    const portalMode = process.env.PORTAL_GATEWAY_MODE || 'gateway-api';
    if (portalMode !== 'radius-direct') {
      const gateway = await getGatewayAdapter();
      await gateway.disconnectDevice({
        macAddress: session.macAddress,
        gatewaySessionId: session.gatewaySessionId,
        username: session.wifiUsername,
      }).catch(() => null);
    }

    await recordAuthLog({
      userId: session.userId,
      wifiUsername: session.wifiUsername,
      eventType: 'portal_logout',
      success: true,
      reason: 'User logged out via Captive Portal',
      ipAddress: req.ip,
      macAddress: session.macAddress,
      nasId: session.nasId,
      userAgent: req.get('user-agent'),
    });

    return res.status(200).json({ success: true, message: 'Disconnected from Institute Wi-Fi.' });
  } catch (error) {
    console.error('Portal logout error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

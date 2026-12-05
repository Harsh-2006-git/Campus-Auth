import User from '../models/User.js';
import WifiAccount from '../models/WifiAccount.js';
import WifiDevice from '../models/WifiDevice.js';
import WifiSession from '../models/WifiSession.js';
import AuthLog from '../models/AuthLog.js';
import {
  provisionStudentWifiCredentials,
  syncAccountToRadiusSql,
} from '../services/radiusProvisioner.js';
import { getGatewayAdapter } from '../services/gateway/index.js';
import { recordAuthLog } from '../utils/auditLogger.js';

export const generateCredentials = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: 'Institute email ownership must be verified before generating Wi-Fi credentials.',
      });
    }

    const { account, plainPassword, alreadyExists } = await provisionStudentWifiCredentials(user, {
      resetIfExists: false,
      actorId: user._id,
    });

    if (alreadyExists) {
      return res.status(200).json({
        success: true,
        alreadyExists: true,
        message: 'Wi-Fi account already exists. Use reset to generate a new password.',
        credentials: {
          studentId: account.studentId,
          wifiUsername: account.wifiUsername,
          wifiStatus: account.wifiStatus,
          maxDevices: account.maxDevices,
          expiresAt: account.expiresAt,
          radiusSyncStatus: account.radiusSyncStatus,
        },
      });
    }

    await recordAuthLog({
      userId: user._id,
      wifiUsername: account.wifiUsername,
      email: user.email,
      eventType: 'credential_generate',
      success: true,
      reason: 'Initial Wi-Fi credentials generated',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.status(201).json({
      success: true,
      alreadyExists: false,
      message: 'Wi-Fi credentials generated successfully. Save your password securely; it will not be shown again.',
      credentials: {
        studentId: account.studentId,
        wifiUsername: account.wifiUsername,
        wifiPassword: plainPassword,
        wifiStatus: account.wifiStatus,
        maxDevices: account.maxDevices,
        createdAt: account.createdAt,
        expiresAt: account.expiresAt,
        radiusSyncStatus: account.radiusSyncStatus,
      },
    });
  } catch (error) {
    console.error('Error generating Wi-Fi credentials:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate Wi-Fi credentials.',
    });
  }
};

export const getCredentials = async (req, res) => {
  try {
    const account = await WifiAccount.findOne({ userId: req.user.userId });
    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'No Wi-Fi credentials found for this account.',
      });
    }

    const devices = await WifiDevice.find({ wifiAccountId: account._id, status: { $ne: 'revoked' } })
      .sort({ lastSeenAt: -1 });

    return res.status(200).json({
      success: true,
      credentials: {
        studentId: account.studentId,
        wifiUsername: account.wifiUsername,
        wifiStatus: account.wifiStatus,
        maxDevices: account.maxDevices,
        createdAt: account.createdAt,
        expiresAt: account.expiresAt,
        lastPasswordResetAt: account.lastPasswordResetAt,
        radiusSyncStatus: account.radiusSyncStatus,
        lastSyncedAt: account.lastSyncedAt,
      },
      devices,
    });
  } catch (error) {
    console.error('Error fetching Wi-Fi credentials:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const resetCredentials = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const existing = await WifiAccount.findOne({ userId: user._id });
    if (existing && ['blocked', 'suspended'].includes(existing.wifiStatus)) {
      return res.status(403).json({
        success: false,
        message: `Cannot reset credentials while Wi-Fi account is ${existing.wifiStatus}.`,
      });
    }

    const { account, plainPassword } = await provisionStudentWifiCredentials(user, {
      resetIfExists: true,
      actorId: user._id,
    });

    await recordAuthLog({
      userId: user._id,
      wifiUsername: account.wifiUsername,
      email: user.email,
      eventType: 'credential_reset',
      success: true,
      reason: 'Student rotated Wi-Fi password',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.status(200).json({
      success: true,
      message: 'Wi-Fi password reset successfully. Previous password is now invalid.',
      credentials: {
        studentId: account.studentId,
        wifiUsername: account.wifiUsername,
        wifiPassword: plainPassword,
        wifiStatus: account.wifiStatus,
        maxDevices: account.maxDevices,
        expiresAt: account.expiresAt,
        lastPasswordResetAt: account.lastPasswordResetAt,
        radiusSyncStatus: account.radiusSyncStatus,
      },
    });
  } catch (error) {
    console.error('Error resetting Wi-Fi credentials:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to reset Wi-Fi credentials.',
    });
  }
};

export const revokeOwnCredentials = async (req, res) => {
  try {
    const account = await WifiAccount.findOne({ userId: req.user.userId });
    if (!account) {
      return res.status(404).json({ success: false, message: 'Wi-Fi account not found.' });
    }

    account.wifiStatus = 'revoked';
    account.statusReason = 'Revoked by account owner';
    account.updatedBy = req.user.userId;

    try {
      const syncResult = await syncAccountToRadiusSql(account);
      account.radiusSyncStatus = syncResult.synced ? 'synced' : 'pending';
      account.lastSyncedAt = syncResult.synced ? new Date() : account.lastSyncedAt;
    } catch (syncErr) {
      account.radiusSyncStatus = 'failed';
      account.radiusSyncError = syncErr.message;
    }
    await account.save();

    await WifiSession.updateMany(
      { wifiAccountId: account._id, status: 'active' },
      { $set: { status: 'terminated', endedAt: new Date(), terminateCause: 'User-Revoked' } }
    );
    await WifiDevice.updateMany(
      { wifiAccountId: account._id, status: 'active' },
      { $set: { status: 'disconnected' } }
    );

    const gateway = await getGatewayAdapter();
    await gateway.revokeUser({ username: account.wifiUsername }).catch(() => null);

    await recordAuthLog({
      userId: req.user.userId,
      wifiUsername: account.wifiUsername,
      eventType: 'account_revoke',
      success: true,
      reason: 'User revoked own Wi-Fi access',
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.status(200).json({
      success: true,
      message: 'Wi-Fi access revoked and active sessions terminated.',
    });
  } catch (error) {
    console.error('Error revoking Wi-Fi credentials:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const getWifiStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    const account = await WifiAccount.findOne({ userId: req.user.userId });
    const activeSessions = account
      ? await WifiSession.find({ wifiAccountId: account._id, status: 'active' }).sort({ startedAt: -1 })
      : [];
    const devices = account
      ? await WifiDevice.find({ wifiAccountId: account._id, status: { $ne: 'revoked' } }).sort({ lastSeenAt: -1 })
      : [];

    return res.status(200).json({
      success: true,
      email: user?.email || '',
      isVerified: Boolean(user?.isEmailVerified),
      wifiAccess: Boolean(account && account.wifiStatus === 'active'),
      account: account || null,
      activeSessions,
      devices,
    });
  } catch (error) {
    console.error('Error fetching Wi-Fi status:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const getMyDevices = async (req, res) => {
  try {
    const account = await WifiAccount.findOne({ userId: req.user.userId });
    if (!account) {
      return res.status(200).json({ success: true, devices: [], maxDevices: 0 });
    }

    const devices = await WifiDevice.find({ wifiAccountId: account._id, status: { $ne: 'revoked' } })
      .sort({ lastSeenAt: -1 });

    return res.status(200).json({
      success: true,
      devices,
      maxDevices: account.maxDevices,
    });
  } catch (error) {
    console.error('Error fetching devices:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const removeMyDevice = async (req, res) => {
  try {
    const device = await WifiDevice.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!device) {
      return res.status(404).json({ success: false, message: 'Device not found.' });
    }

    device.status = 'revoked';
    await device.save();

    await WifiSession.updateMany(
      { wifiAccountId: device.wifiAccountId, deviceId: device.deviceId, status: 'active' },
      { $set: { status: 'terminated', endedAt: new Date(), terminateCause: 'Device-Removed' } }
    );

    const account = await WifiAccount.findById(device.wifiAccountId);
    const gateway = await getGatewayAdapter();
    await gateway.disconnectDevice({
      macAddress: device.macAddress,
      gatewaySessionId: device.gatewaySessionId,
      username: account?.wifiUsername || '',
    }).catch(() => null);

    await recordAuthLog({
      userId: req.user.userId,
      wifiUsername: account?.wifiUsername || '',
      eventType: 'device_disconnect',
      success: true,
      reason: `Student removed device ${device.deviceName}`,
      macAddress: device.macAddress,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.status(200).json({ success: true, message: 'Device removed and disconnected.' });
  } catch (error) {
    console.error('Error removing device:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const getMySessions = async (req, res) => {
  try {
    const sessions = await WifiSession.find({ userId: req.user.userId })
      .sort({ startedAt: -1 })
      .limit(50);
    return res.status(200).json({ success: true, sessions });
  } catch (error) {
    console.error('Error fetching student sessions:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

export const getMyAuthLogs = async (req, res) => {
  try {
    const logs = await AuthLog.find({ userId: req.user.userId })
      .sort({ timestamp: -1 })
      .limit(50);
    return res.status(200).json({ success: true, logs });
  } catch (error) {
    console.error('Error fetching student auth logs:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

import User from '../models/User.js';
import WifiAccount from '../models/WifiAccount.js';
import WifiDevice from '../models/WifiDevice.js';
import WifiSession from '../models/WifiSession.js';
import AuthLog from '../models/AuthLog.js';
import SystemSettings from '../models/SystemSettings.js';
import {
  provisionStudentWifiCredentials,
  syncAccountToRadiusSql,
} from '../services/radiusProvisioner.js';
import { checkRadiusDbHealth, getRadiusPool, isRadiusSqlConfigured } from '../config/radiusDb.js';
import { getRadiusServerConfig } from '../services/radiusClient.js';
import { getGatewayAdapter } from '../services/gateway/index.js';
import { recordAuthLog } from '../utils/auditLogger.js';

export const getWifiOverview = async (req, res) => {
  try {
    const [
      totalStudents,
      activeWifiAccounts,
      blockedAccounts,
      suspendedAccounts,
      revokedAccounts,
      activeSessionsCount,
      connectedDevicesCount,
      failedAuthCount,
      recentLogs,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      WifiAccount.countDocuments({ wifiStatus: 'active' }),
      WifiAccount.countDocuments({ wifiStatus: 'blocked' }),
      WifiAccount.countDocuments({ wifiStatus: 'suspended' }),
      WifiAccount.countDocuments({ wifiStatus: 'revoked' }),
      WifiSession.countDocuments({ status: 'active' }),
      WifiDevice.countDocuments({ status: 'active' }),
      AuthLog.countDocuments({ success: false }),
      AuthLog.find().sort({ timestamp: -1 }).limit(8),
    ]);

    let radiusAccounting = {
      available: false,
      activeSessions: 0,
      totalBytesIn: 0,
      totalBytesOut: 0,
    };

    if (isRadiusSqlConfigured()) {
      try {
        const pool = getRadiusPool();
        const acctRes = await pool.query(`
          SELECT
            COUNT(*) FILTER (WHERE acctstoptime IS NULL)::int AS active_sessions,
            COALESCE(SUM(acctinputoctets), 0)::bigint AS total_bytes_in,
            COALESCE(SUM(acctoutputoctets), 0)::bigint AS total_bytes_out
          FROM radacct
        `);
        const row = acctRes.rows[0];
        radiusAccounting = {
          available: true,
          activeSessions: Number(row?.active_sessions || 0),
          totalBytesIn: Number(row?.total_bytes_in || 0),
          totalBytesOut: Number(row?.total_bytes_out || 0),
        };
      } catch {
        // Keep overview resilient if RADIUS SQL is temporarily down
      }
    }

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        activeWifiAccounts,
        blockedAccounts: blockedAccounts + suspendedAccounts + revokedAccounts,
        blockedOnly: blockedAccounts,
        suspendedOnly: suspendedAccounts,
        revokedOnly: revokedAccounts,
        currentlyConnectedUsers: activeSessionsCount,
        activeSessions: activeSessionsCount,
        connectedDevices: connectedDevicesCount,
        authenticationFailures: failedAuthCount,
        radiusAccounting,
      },
      recentLogs,
    });
  } catch (error) {
    console.error('Admin Wi-Fi overview error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load Wi-Fi overview.' });
  }
};

export const getAdminWifiStudents = async (req, res) => {
  try {
    const { search = '', status = '', page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

    const userFilter = { role: 'student' };
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      userFilter.$or = [
        { name: regex },
        { email: regex },
        { enrollmentNumber: regex },
      ];
    }

    const users = await User.find(userFilter).sort({ createdAt: -1 });
    const userIds = users.map((u) => u._id);

    const accounts = await WifiAccount.find({ userId: { $in: userIds } });
    const accountMap = new Map(accounts.map((a) => [a.userId.toString(), a]));

    const devices = await WifiDevice.find({ userId: { $in: userIds }, status: { $ne: 'revoked' } });
    const deviceMap = new Map();
    devices.forEach((d) => {
      const key = d.userId.toString();
      if (!deviceMap.has(key)) deviceMap.set(key, []);
      deviceMap.get(key).push(d);
    });

    let combined = users.map((u) => {
      const acc = accountMap.get(u._id.toString()) || null;
      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        enrollmentNumber: u.enrollmentNumber,
        picture: u.picture,
        isEmailVerified: u.isEmailVerified,
        createdAt: u.createdAt,
        wifiAccount: acc,
        devices: deviceMap.get(u._id.toString()) || [],
      };
    });

    if (status) {
      if (status === 'unprovisioned') {
        combined = combined.filter((item) => !item.wifiAccount);
      } else {
        combined = combined.filter((item) => item.wifiAccount?.wifiStatus === status);
      }
    }

    const total = combined.length;
    const paged = combined.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    return res.status(200).json({
      success: true,
      students: paged,
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    });
  } catch (error) {
    console.error('Admin Wi-Fi students fetch error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load Wi-Fi students.' });
  }
};

const updateStudentWifiStatus = async (req, res, targetStatus, eventType, reasonDefault) => {
  try {
    const userId = req.params.id;
    const reason = req.body?.reason || reasonDefault;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Student user not found.' });
    }

    let account = await WifiAccount.findOne({ userId });
    if (!account) {
      if (targetStatus === 'active') {
        const provisioned = await provisionStudentWifiCredentials(user, {
          resetIfExists: false,
          actorId: req.user.userId,
        });
        await recordAuthLog({
          userId: user._id,
          wifiUsername: provisioned.account.wifiUsername,
          email: user.email,
          eventType: 'account_activate',
          success: true,
          reason: 'Admin provisioned and activated Wi-Fi account',
          ipAddress: req.ip,
        });
        return res.status(200).json({
          success: true,
          message: 'Wi-Fi account provisioned and activated.',
          wifiAccount: provisioned.account,
          generatedPassword: provisioned.plainPassword,
        });
      }
      return res.status(404).json({ success: false, message: 'Student does not have a Wi-Fi account yet.' });
    }

    account.wifiStatus = targetStatus;
    account.statusReason = reason;
    account.updatedBy = req.user.userId;

    try {
      const syncResult = await syncAccountToRadiusSql(account);
      account.radiusSyncStatus = syncResult.synced ? 'synced' : 'pending';
      account.radiusSyncError = syncResult.skipped ? syncResult.reason : '';
      account.lastSyncedAt = syncResult.synced ? new Date() : account.lastSyncedAt;
    } catch (syncError) {
      account.radiusSyncStatus = 'failed';
      account.radiusSyncError = syncError.message;
      await account.save();
      return res.status(502).json({
        success: false,
        message: `Updated MongoDB status, but FreeRADIUS SQL sync failed: ${syncError.message}`,
      });
    }

    await account.save();

    if (targetStatus !== 'active') {
      await WifiSession.updateMany(
        { wifiAccountId: account._id, status: 'active' },
        { $set: { status: 'terminated', endedAt: new Date(), terminateCause: `Admin-${targetStatus}` } }
      );
      await WifiDevice.updateMany(
        { wifiAccountId: account._id, status: 'active' },
        { $set: { status: 'disconnected' } }
      );
      const gateway = await getGatewayAdapter();
      await gateway.revokeUser({ username: account.wifiUsername }).catch(() => null);
    }

    await recordAuthLog({
      userId: user._id,
      wifiUsername: account.wifiUsername,
      email: user.email,
      eventType,
      success: true,
      reason,
      ipAddress: req.ip,
    });

    return res.status(200).json({
      success: true,
      message: `Wi-Fi account ${targetStatus} successfully.`,
      wifiAccount: account,
    });
  } catch (error) {
    console.error(`Admin update status (${targetStatus}) error:`, error);
    return res.status(500).json({ success: false, message: 'Server error updating Wi-Fi status.' });
  }
};

export const activateStudentWifi = (req, res) =>
  updateStudentWifiStatus(req, res, 'active', 'account_activate', 'Activated by administrator');

export const suspendStudentWifi = (req, res) =>
  updateStudentWifiStatus(req, res, 'suspended', 'account_suspend', 'Suspended by administrator');

export const blockStudentWifi = (req, res) =>
  updateStudentWifiStatus(req, res, 'blocked', 'account_block', 'Blocked by administrator');

export const revokeStudentWifi = (req, res) =>
  updateStudentWifiStatus(req, res, 'revoked', 'account_revoke', 'Revoked by administrator');

export const resetStudentWifiCredentials = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const { account, plainPassword } = await provisionStudentWifiCredentials(user, {
      resetIfExists: true,
      actorId: req.user.userId,
    });

    await recordAuthLog({
      userId: user._id,
      wifiUsername: account.wifiUsername,
      email: user.email,
      eventType: 'credential_reset',
      success: true,
      reason: 'Credentials reset by administrator',
      ipAddress: req.ip,
    });

    return res.status(200).json({
      success: true,
      message: 'Wi-Fi credentials reset successfully.',
      credentials: {
        wifiUsername: account.wifiUsername,
        wifiPassword: plainPassword,
        wifiStatus: account.wifiStatus,
        radiusSyncStatus: account.radiusSyncStatus,
      },
    });
  } catch (error) {
    console.error('Admin reset credentials error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to reset credentials.' });
  }
};

export const getAdminSessions = async (req, res) => {
  try {
    const { status = 'active' } = req.query;
    const filter = status === 'all' ? {} : { status };
    const sessions = await WifiSession.find(filter)
      .populate('userId', 'name email enrollmentNumber picture')
      .sort({ startedAt: -1 })
      .limit(200);

    let radiusSessions = [];
    if (isRadiusSqlConfigured()) {
      try {
        const pool = getRadiusPool();
        const sqlQuery = status === 'all'
          ? `SELECT radacctid, acctsessionid, username, nasipaddress, callingstationid, framedipaddress, acctstarttime, acctstoptime, acctsessiontime, acctinputoctets, acctoutputoctets, acctterminatecause FROM radacct ORDER BY acctstarttime DESC LIMIT 100`
          : `SELECT radacctid, acctsessionid, username, nasipaddress, callingstationid, framedipaddress, acctstarttime, acctstoptime, acctsessiontime, acctinputoctets, acctoutputoctets, acctterminatecause FROM radacct WHERE acctstoptime IS NULL ORDER BY acctstarttime DESC LIMIT 100`;
        const sqlRes = await pool.query(sqlQuery);
        radiusSessions = sqlRes.rows;
      } catch {
        radiusSessions = [];
      }
    }

    return res.status(200).json({ success: true, sessions, radiusSessions });
  } catch (error) {
    console.error('Admin sessions error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load sessions.' });
  }
};

export const getAdminAuthLogs = async (req, res) => {
  try {
    const { success, eventType = '', search = '', limit = 150 } = req.query;
    const filter = {};
    if (success === 'true') filter.success = true;
    if (success === 'false') filter.success = false;
    if (eventType) filter.eventType = eventType;
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ wifiUsername: regex }, { email: regex }, { reason: regex }, { macAddress: regex }];
    }

    const logs = await AuthLog.find(filter)
      .populate('userId', 'name email enrollmentNumber')
      .sort({ timestamp: -1 })
      .limit(Math.min(500, parseInt(limit, 10) || 150));

    return res.status(200).json({ success: true, logs });
  } catch (error) {
    console.error('Admin auth logs error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load authentication logs.' });
  }
};

export const adminDisconnectOrRemoveDevice = async (req, res) => {
  try {
    const device = await WifiDevice.findById(req.params.id);
    if (!device) {
      return res.status(404).json({ success: false, message: 'Device not found.' });
    }

    device.status = 'revoked';
    await device.save();

    await WifiSession.updateMany(
      { wifiAccountId: device.wifiAccountId, deviceId: device.deviceId, status: 'active' },
      { $set: { status: 'terminated', endedAt: new Date(), terminateCause: 'Admin-Reset' } }
    );

    const account = await WifiAccount.findById(device.wifiAccountId);
    const gateway = await getGatewayAdapter();
    const gwRes = await gateway.disconnectDevice({
      macAddress: device.macAddress,
      gatewaySessionId: device.gatewaySessionId,
      username: account?.wifiUsername || '',
    }).catch((err) => ({ ok: false, error: err.message }));

    await recordAuthLog({
      userId: device.userId,
      wifiUsername: account?.wifiUsername || '',
      eventType: 'device_disconnect',
      success: true,
      reason: `Admin removed/disconnected device ${device.deviceName}`,
      macAddress: device.macAddress,
      ipAddress: req.ip,
    });

    return res.status(200).json({
      success: true,
      message: 'Device removed and session terminated.',
      gatewayDispatched: Boolean(gwRes?.ok),
    });
  } catch (error) {
    console.error('Admin remove device error:', error);
    return res.status(500).json({ success: false, message: 'Failed to remove device.' });
  }
};

export const getAdminSystemSettings = async (req, res) => {
  try {
    const settings = await SystemSettings.getSettings();
    const [radiusSqlHealth, gateway] = await Promise.all([
      checkRadiusDbHealth(),
      getGatewayAdapter(),
    ]);
    const gatewayHealth = await gateway.getHealthStatus();
    const radiusCfg = getRadiusServerConfig();

    return res.status(200).json({
      success: true,
      settings,
      infrastructure: {
        radiusSql: radiusSqlHealth,
        radiusServer: {
          configured: Boolean(radiusCfg.host && radiusCfg.secret),
          host: radiusCfg.host || 'Not configured',
          port: radiusCfg.port,
          nasIdentifier: radiusCfg.nasIdentifier,
        },
        gateway: gatewayHealth,
      },
    });
  } catch (error) {
    console.error('Admin settings fetch error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load system settings.' });
  }
};

export const updateAdminSystemSettings = async (req, res) => {
  try {
    const settings = await SystemSettings.getSettings();
    const allowedFields = [
      'maxDevicesPerStudent',
      'defaultExpirationDays',
      'sessionTimeoutSeconds',
      'idleTimeoutSeconds',
      'passwordLength',
      'requireInstituteDomain',
      'allowedStudentDomains',
      'gatewayType',
      'gatewayName',
      'allowedRedirectHosts',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
      }
    });
    settings.updatedBy = req.user.userId;
    await settings.save();

    return res.status(200).json({
      success: true,
      message: 'System Wi-Fi settings updated successfully.',
      settings,
    });
  } catch (error) {
    console.error('Admin settings update error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update system settings.' });
  }
};

export const syncStudentToRadius = async (req, res) => {
  try {
    const account = await WifiAccount.findOne({ userId: req.params.id });
    if (!account) {
      return res.status(404).json({ success: false, message: 'Wi-Fi account not found for this student.' });
    }

    const syncResult = await syncAccountToRadiusSql(account);
    account.radiusSyncStatus = syncResult.synced ? 'synced' : 'pending';
    account.radiusSyncError = syncResult.skipped ? syncResult.reason : '';
    account.lastSyncedAt = syncResult.synced ? new Date() : account.lastSyncedAt;
    await account.save();

    return res.status(200).json({
      success: true,
      message: syncResult.synced ? 'Synchronized with FreeRADIUS SQL store.' : syncResult.reason,
      wifiAccount: account,
    });
  } catch (error) {
    console.error('Admin manual RADIUS sync error:', error);
    return res.status(502).json({ success: false, message: `RADIUS sync failed: ${error.message}` });
  }
};

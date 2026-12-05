import AuthLog from '../models/AuthLog.js';

export const recordAuthLog = async ({
  userId = null,
  wifiUsername = '',
  email = '',
  eventType,
  success,
  reason = '',
  ipAddress = '',
  macAddress = '',
  nasId = '',
  userAgent = '',
}) => {
  try {
    await AuthLog.create({
      userId,
      wifiUsername,
      email,
      eventType,
      success: Boolean(success),
      reason: String(reason || '').slice(0, 500),
      ipAddress: String(ipAddress || '').slice(0, 100),
      macAddress: String(macAddress || '').toUpperCase().slice(0, 32),
      nasId: String(nasId || '').slice(0, 100),
      userAgent: String(userAgent || '').slice(0, 300),
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('Failed to write AuthLog:', err.message);
  }
};

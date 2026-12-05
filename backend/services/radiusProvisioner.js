import crypto from 'crypto';
import argon2 from 'argon2';
import WifiAccount from '../models/WifiAccount.js';
import SystemSettings from '../models/SystemSettings.js';
import { getRadiusPool, isRadiusSqlConfigured } from '../config/radiusDb.js';

// Unambiguous high-entropy alphabet (excludes 0/O, 1/I/l)
const PASSWORD_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%&*';

/**
 * Generates an unbiased cryptographically random Wi-Fi password.
 */
export const generateWifiPassword = (length = 12) => {
  const targetLen = Math.max(10, Math.min(32, Number(length) || 12));
  let password = '';
  for (let i = 0; i < targetLen; i += 1) {
    password += PASSWORD_CHARSET[crypto.randomInt(0, PASSWORD_CHARSET.length)];
  }
  return password;
};

/**
 * Generates a FreeRADIUS rlm_pap compatible {SSHA256} Password-With-Header value.
 * Format: {SSHA256}<base64(sha256(password + salt16) + salt16)>
 * Plaintext passwords are never written to radcheck.
 */
export const createRadiusSsha256Header = (plainPassword) => {
  const salt = crypto.randomBytes(16);
  const digest = crypto
    .createHash('sha256')
    .update(Buffer.concat([Buffer.from(plainPassword, 'utf8'), salt]))
    .digest();
  return `{SSHA256}${Buffer.concat([digest, salt]).toString('base64')}`;
};

/**
 * Formats a Date into FreeRADIUS Expiration check attribute format: "MMM DD YYYY HH:MM:SS"
 */
export const formatRadiusExpiration = (date) => {
  const d = new Date(date);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad = (n) => String(n).padStart(2, '0');
  return `${months[d.getUTCMonth()]} ${pad(d.getUTCDate())} ${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
};

/**
 * Derives a unique Wi-Fi username for a student (prefers enrollmentNumber, e.g. BTIT24O1058,
 * falling back to MITS<year><suffix>).
 */
export const allocateUniqueWifiUsername = async (user) => {
  const baseCandidate = (user.enrollmentNumber || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');

  if (baseCandidate) {
    const existing = await WifiAccount.findOne({ wifiUsername: baseCandidate });
    if (!existing || existing.userId.toString() === user._id.toString()) {
      return baseCandidate;
    }
  }

  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const suffix = crypto.randomInt(10000, 99999);
    const candidate = `MITS${year}${suffix}`;
    const exists = await WifiAccount.exists({ wifiUsername: candidate });
    if (!exists) {
      return candidate;
    }
  }

  return `MITS${year}${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
};

/**
 * Atomically provisions or updates a student's entry in the FreeRADIUS SQL tables (PostgreSQL).
 * Supports radcheck (Password-With-Header, Simultaneous-Use, Expiration, Auth-Type := Reject)
 * and radreply (Session-Timeout, Idle-Timeout).
 */
export const syncAccountToRadiusSql = async (wifiAccount, plainPassword = null, settings = null) => {
  if (!isRadiusSqlConfigured()) {
    if (process.env.REQUIRE_RADIUS_SQL === 'true') {
      throw new Error('RADIUS SQL database is required (REQUIRE_RADIUS_SQL=true) but not configured.');
    }
    return { synced: false, skipped: true, reason: 'RADIUS SQL store not configured in environment.' };
  }

  const pool = getRadiusPool();
  const activeSettings = settings || (await SystemSettings.getSettings());
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const username = wifiAccount.wifiUsername;

    // 1. Preserve existing password hash if only status/policy is changing
    let existingPasswordHeader = null;
    if (!plainPassword) {
      const pwRes = await client.query(
        `SELECT value FROM radcheck WHERE username = $1 AND attribute = 'Password-With-Header' LIMIT 1`,
        [username]
      );
      existingPasswordHeader = pwRes.rows[0]?.value || null;
    }

    const passwordHeader = plainPassword
      ? createRadiusSsha256Header(plainPassword)
      : existingPasswordHeader;

    if (!passwordHeader) {
      throw new Error('Cannot sync RADIUS account without an initial password hash.');
    }

    // Replace check attributes for this user cleanly
    await client.query(`DELETE FROM radcheck WHERE username = $1`, [username]);
    await client.query(`DELETE FROM radreply WHERE username = $1`, [username]);

    // Password-With-Header (rlm_pap verifies {SSHA256} without storing plaintext)
    await client.query(
      `INSERT INTO radcheck (username, attribute, op, value) VALUES ($1, 'Password-With-Header', ':=', $2)`,
      [username, passwordHeader]
    );

    // Concurrent device limit enforced by FreeRADIUS Simultaneous-Use
    await client.query(
      `INSERT INTO radcheck (username, attribute, op, value) VALUES ($1, 'Simultaneous-Use', ':=', $2)`,
      [username, String(wifiAccount.maxDevices || activeSettings.maxDevicesPerStudent || 2)]
    );

    // Explicit rejection if account is not active
    const isRejected = ['suspended', 'blocked', 'revoked', 'expired'].includes(wifiAccount.wifiStatus);
    if (isRejected) {
      await client.query(
        `INSERT INTO radcheck (username, attribute, op, value) VALUES ($1, 'Auth-Type', ':=', 'Reject')`,
        [username]
      );
      await client.query(
        `INSERT INTO radreply (username, attribute, op, value) VALUES ($1, 'Reply-Message', ':=', $2)`,
        [username, `Wi-Fi account is ${wifiAccount.wifiStatus}. Contact MITS Network Admin.`]
      );
    }

    if (wifiAccount.expiresAt) {
      await client.query(
        `INSERT INTO radcheck (username, attribute, op, value) VALUES ($1, 'Expiration', ':=', $2)`,
        [username, formatRadiusExpiration(wifiAccount.expiresAt)]
      );
    }

    // Session & Idle timeouts returned in Access-Accept
    await client.query(
      `INSERT INTO radreply (username, attribute, op, value) VALUES ($1, 'Session-Timeout', ':=', $2)`,
      [username, String(activeSettings.sessionTimeoutSeconds || 28800)]
    );
    await client.query(
      `INSERT INTO radreply (username, attribute, op, value) VALUES ($1, 'Idle-Timeout', ':=', $2)`,
      [username, String(activeSettings.idleTimeoutSeconds || 1800)]
    );

    await client.query('COMMIT');
    return { synced: true, skipped: false };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

/**
 * Generates (or resets) a student's Wi-Fi credentials with Argon2id + RADIUS SQL provisioning.
 * If RADIUS SQL provisioning fails when configured, MongoDB changes are rolled back so accounts
 * never end up active in MongoDB with broken RADIUS credentials.
 */
export const provisionStudentWifiCredentials = async (user, { resetIfExists = false, actorId = null } = {}) => {
  const settings = await SystemSettings.getSettings();
  let existing = await WifiAccount.findOne({ userId: user._id }).select('+wifiPasswordHash');

  if (existing && !resetIfExists) {
    return {
      account: existing,
      plainPassword: null,
      alreadyExists: true,
    };
  }

  const wifiUsername = existing?.wifiUsername || (await allocateUniqueWifiUsername(user));
  const plainPassword = generateWifiPassword(settings.passwordLength || 12);
  const wifiPasswordHash = await argon2.hash(plainPassword, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });

  const expiresAt =
    existing?.expiresAt !== undefined
      ? existing.expiresAt
      : settings.defaultExpirationDays > 0
        ? new Date(Date.now() + settings.defaultExpirationDays * 24 * 60 * 60 * 1000)
        : null;

  const previousSnapshot = existing ? existing.toObject() : null;

  let account;
  if (existing) {
    existing.wifiPasswordHash = wifiPasswordHash;
    existing.lastPasswordResetAt = new Date();
    if (existing.wifiStatus === 'revoked') {
      existing.wifiStatus = 'active';
      existing.statusReason = 'Credentials regenerated';
    }
    existing.updatedBy = actorId;
    account = await existing.save();
  } else {
    account = await WifiAccount.create({
      userId: user._id,
      studentId: user.enrollmentNumber || wifiUsername,
      wifiUsername,
      wifiPasswordHash,
      wifiStatus: 'active',
      maxDevices: settings.maxDevicesPerStudent || 2,
      expiresAt,
      updatedBy: actorId,
    });
  }

  try {
    const syncResult = await syncAccountToRadiusSql(account, plainPassword, settings);
    account.radiusSyncStatus = syncResult.synced ? 'synced' : 'pending';
    account.radiusSyncError = syncResult.skipped ? syncResult.reason : '';
    account.lastSyncedAt = syncResult.synced ? new Date() : null;
    await account.save();
  } catch (syncError) {
    // Rollback MongoDB state to maintain consistency between app store and RADIUS store
    if (previousSnapshot) {
      await WifiAccount.findByIdAndUpdate(account._id, {
        $set: {
          wifiPasswordHash: previousSnapshot.wifiPasswordHash,
          wifiStatus: previousSnapshot.wifiStatus,
          lastPasswordResetAt: previousSnapshot.lastPasswordResetAt,
          radiusSyncStatus: 'failed',
          radiusSyncError: syncError.message,
        },
      });
    } else {
      await WifiAccount.findByIdAndDelete(account._id);
    }
    throw new Error(`RADIUS provisioning failed; credential creation rolled back: ${syncError.message}`);
  }

  const sanitizedAccount = await WifiAccount.findById(account._id);
  return {
    account: sanitizedAccount,
    plainPassword,
    alreadyExists: false,
  };
};

export const verifyWifiPasswordArgon2 = async (wifiAccountWithHash, plainPassword) => {
  if (!wifiAccountWithHash?.wifiPasswordHash || !plainPassword) {
    return false;
  }
  return argon2.verify(wifiAccountWithHash.wifiPasswordHash, String(plainPassword));
};

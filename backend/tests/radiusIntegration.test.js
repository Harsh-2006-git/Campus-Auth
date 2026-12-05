import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

import User from '../models/User.js';
import WifiAccount from '../models/WifiAccount.js';
import SystemSettings from '../models/SystemSettings.js';
import {
  provisionStudentWifiCredentials,
  syncAccountToRadiusSql,
} from '../services/radiusProvisioner.js';
import { sendRadiusAccessRequest } from '../services/radiusClient.js';
import { getRadiusPool } from '../config/radiusDb.js';

const RUN_REAL_RADIUS = process.env.RUN_REAL_RADIUS_INTEGRATION === 'true';

test(
  'REAL Docker FreeRADIUS + PostgreSQL + MongoDB end-to-end credential lifecycle',
  { skip: !RUN_REAL_RADIUS && 'Set RUN_REAL_RADIUS_INTEGRATION=true with live MongoDB, PostgreSQL, and FreeRADIUS' },
  async () => {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campusauth_radius_test';
    await mongoose.connect(mongoUri);

    const pool = getRadiusPool();
    assert.ok(pool, 'RADIUS PostgreSQL pool must be configured');

    const testEmail = `btit24test_${Date.now()}@mitsgwl.ac.in`;
    const enrollment = `BTIT24T${String(Date.now()).slice(-4)}`;
    let user = null;
    let wifiUsername = enrollment;

    try {
      // 1. Create verified student user
      user = await User.create({
        email: testEmail,
        name: 'Integration Test Student',
        enrollmentNumber: enrollment,
        googleId: `test-google-${Date.now()}`,
        role: 'student',
        isProfileComplete: true,
        isEmailVerified: true,
      });

      // 2 & 3. Generate Wi-Fi credentials (Argon2id in MongoDB + {SSHA256} in PostgreSQL radcheck)
      const provisioned = await provisionStudentWifiCredentials(user, { resetIfExists: false });
      assert.ok(provisioned.plainPassword, 'Initial plainPassword must be returned once');
      wifiUsername = provisioned.account.wifiUsername;
      assert.equal(provisioned.account.radiusSyncStatus, 'synced');

      // 4 & 5. Real FreeRADIUS reads provisioned PostgreSQL radcheck & returns Access-Accept
      const acceptRes = await sendRadiusAccessRequest({
        username: wifiUsername,
        password: provisioned.plainPassword,
      });
      assert.equal(acceptRes.accepted, true, `Expected Access-Accept, got: ${acceptRes.reason}`);
      assert.equal(acceptRes.code, 2);

      // 6. Wrong password returns Access-Reject
      const wrongRes = await sendRadiusAccessRequest({
        username: wifiUsername,
        password: 'DefinitelyWrongPassword!99',
      });
      assert.equal(wrongRes.accepted, false);
      assert.equal(wrongRes.unavailable, false);
      assert.equal(wrongRes.code, 3);

      // 7. Suspending account syncs Auth-Type := Reject and blocks authentication
      const account = await WifiAccount.findById(provisioned.account._id);
      account.wifiStatus = 'suspended';
      await syncAccountToRadiusSql(account);
      await account.save();

      const suspendedRes = await sendRadiusAccessRequest({
        username: wifiUsername,
        password: provisioned.plainPassword,
      });
      assert.equal(suspendedRes.accepted, false);
      assert.equal(suspendedRes.code, 3);

      // Reactivate account -> Access-Accept works again
      account.wifiStatus = 'active';
      await syncAccountToRadiusSql(account);
      await account.save();

      const reactivatedRes = await sendRadiusAccessRequest({
        username: wifiUsername,
        password: provisioned.plainPassword,
      });
      assert.equal(reactivatedRes.accepted, true);

      // 8. Resetting password invalidates old password and accepts new password
      const reset = await provisionStudentWifiCredentials(user, { resetIfExists: true });
      assert.ok(reset.plainPassword);
      assert.notEqual(reset.plainPassword, provisioned.plainPassword);

      const oldPwRes = await sendRadiusAccessRequest({
        username: wifiUsername,
        password: provisioned.plainPassword,
      });
      assert.equal(oldPwRes.accepted, false);
      assert.equal(oldPwRes.code, 3);

      const newPwRes = await sendRadiusAccessRequest({
        username: wifiUsername,
        password: reset.plainPassword,
      });
      assert.equal(newPwRes.accepted, true);
      assert.equal(newPwRes.code, 2);

      // Verify radpostauth recorded auth events in PostgreSQL
      const postAuthRes = await pool.query(
        'SELECT reply FROM radpostauth WHERE username = $1 ORDER BY authdate DESC LIMIT 10',
        [wifiUsername]
      );
      assert.ok(postAuthRes.rows.some((r) => r.reply === 'Access-Accept'));
      assert.ok(postAuthRes.rows.some((r) => r.reply === 'Access-Reject'));
    } finally {
      // Cleanup test records
      if (user?._id) {
        await WifiAccount.deleteMany({ userId: user._id });
        await User.deleteOne({ _id: user._id });
      }
      await SystemSettings.deleteMany({ key: 'global' }).catch(() => null);
      await pool.query('DELETE FROM radcheck WHERE username = $1', [wifiUsername]).catch(() => null);
      await pool.query('DELETE FROM radreply WHERE username = $1', [wifiUsername]).catch(() => null);
      await pool.query('DELETE FROM radpostauth WHERE username = $1', [wifiUsername]).catch(() => null);
      await pool.end();
      await mongoose.disconnect();
    }
  }
);

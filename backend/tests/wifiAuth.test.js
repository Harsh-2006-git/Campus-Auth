import test from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import crypto from 'node:crypto';

import {
  parseInstituteIdentity,
  generateAuthorizedPasskey,
  hashPasskey,
} from '../controllers/authController.js';
import {
  generateWifiPassword,
  createRadiusSsha256Header,
  formatRadiusExpiration,
  verifyWifiPasswordArgon2,
} from '../services/radiusProvisioner.js';
import {
  encryptRadiusPassword,
  sendRadiusAccessRequest,
} from '../services/radiusClient.js';
import { validatePortalRedirectUrl } from '../controllers/portalController.js';
import { GenericHttpGatewayAdapter } from '../services/gateway/GenericHttpGatewayAdapter.js';
import { MikroTikAdapter } from '../services/gateway/MikroTikAdapter.js';
import { OpenWrtAdapter } from '../services/gateway/OpenWrtAdapter.js';
import { getGatewayAdapter } from '../services/gateway/index.js';
import gatewayAuth from '../middleware/gatewayAuth.js';
import argon2 from 'argon2';

test('parses two-part MITS institute username into enrollment number and full name', () => {
  const parsed = parseInstituteIdentity('BTIT24O1058 Harsh Manmode', 'btit24o1058@mitsgwl.ac.in');
  assert.equal(parsed.enrollmentNumber, 'BTIT24O1058');
  assert.equal(parsed.fullName, 'Harsh Manmode');
  assert.deepEqual(parsed.nameParts, {
    firstName: 'Harsh',
    middleName: '',
    lastName: 'Manmode',
  });
});

test('generates high-entropy authorized passkeys and verifies HMAC hash', () => {
  const p1 = generateAuthorizedPasskey();
  const p2 = generateAuthorizedPasskey();
  assert.notEqual(p1.rawPasskey, p2.rawPasskey);
  assert.ok(p1.rawPasskey.startsWith('ca_pk_'));
  assert.ok(p1.rawPasskey.length >= 48);
  assert.equal(hashPasskey(p1.rawPasskey), p1.passkeyHash);
});

test('generates strong random Wi-Fi passwords and {SSHA256} RADIUS headers without plaintext', () => {
  const pw1 = generateWifiPassword(12);
  const pw2 = generateWifiPassword(12);
  assert.equal(pw1.length, 12);
  assert.notEqual(pw1, pw2);

  const header = createRadiusSsha256Header(pw1);
  assert.ok(header.startsWith('{SSHA256}'));
  assert.ok(!header.includes(pw1));

  // Verify {SSHA256} digest mathematically matches sha256(pw + salt) + salt
  const raw = Buffer.from(header.replace('{SSHA256}', ''), 'base64');
  const digest = raw.subarray(0, 32);
  const salt = raw.subarray(32);
  const expected = crypto.createHash('sha256').update(Buffer.concat([Buffer.from(pw1, 'utf8'), salt])).digest();
  assert.ok(digest.equals(expected));

  const expStr = formatRadiusExpiration('2027-05-01T12:00:00Z');
  assert.equal(expStr, 'May 01 2027 12:00:00');
});

test('prevents open redirect attacks on captive portal redirectUrl', () => {
  assert.equal(validatePortalRedirectUrl('https://evil.example.com/phish', ['wifi.mitsgwl.ac.in']), null);
  assert.equal(validatePortalRedirectUrl('//evil.example.com', ['wifi.mitsgwl.ac.in']), null);
  assert.equal(validatePortalRedirectUrl('javascript:alert(1)', ['wifi.mitsgwl.ac.in']), null);
  assert.equal(validatePortalRedirectUrl('/status', ['wifi.mitsgwl.ac.in']), '/status');
  assert.equal(
    validatePortalRedirectUrl('https://wifi.mitsgwl.ac.in/welcome', ['wifi.mitsgwl.ac.in']),
    'https://wifi.mitsgwl.ac.in/welcome'
  );
});

test('Scenario 8: FreeRADIUS client fails closed when server is unconfigured or unreachable', async () => {
  delete process.env.RADIUS_HOST;
  delete process.env.RADIUS_SHARED_SECRET;
  const unconfiguredRes = await sendRadiusAccessRequest({ username: 'BTIT24O1058', password: 'secret' });
  assert.equal(unconfiguredRes.accepted, false);
  assert.equal(unconfiguredRes.unavailable, true);

  // Point to an unused local port and short timeout
  process.env.RADIUS_HOST = '127.0.0.1';
  process.env.RADIUS_AUTH_PORT = '19999';
  process.env.RADIUS_SHARED_SECRET = 'test-radius-secret';
  process.env.RADIUS_TIMEOUT_MS = '250';
  const timeoutRes = await sendRadiusAccessRequest({ username: 'BTIT24O1058', password: 'secret' });
  assert.equal(timeoutRes.accepted, false);
  assert.equal(timeoutRes.unavailable, true);
});

test('Scenarios 3 & 4: RADIUS UDP client validates Access-Accept and Access-Reject packets', async () => {
  const secret = 'test-shared-secret-123';
  const server = dgram.createSocket('udp4');

  await new Promise((resolve) => server.bind(0, '127.0.0.1', resolve));
  const { port } = server.address();

  server.on('message', (reqPacket, rinfo) => {
    const identifier = reqPacket[1];
    const reqAuth = reqPacket.subarray(4, 20);
    // Extract User-Name (attr 1) from packet body
    let username = '';
    let offset = 20;
    while (offset + 2 <= reqPacket.length) {
      const type = reqPacket[offset];
      const len = reqPacket[offset + 1];
      if (type === 1) {
        username = reqPacket.subarray(offset + 2, offset + len).toString('utf8');
        break;
      }
      offset += len;
    }

    const code = username === 'BTIT24O1058' ? 2 : 3; // 2 = Access-Accept, 3 = Access-Reject
    const resp = Buffer.alloc(20);
    resp[0] = code;
    resp[1] = identifier;
    resp.writeUInt16BE(20, 2);
    const respAuth = crypto
      .createHash('md5')
      .update(Buffer.concat([resp.subarray(0, 4), reqAuth, Buffer.from(secret, 'utf8')]))
      .digest();
    respAuth.copy(resp, 4);
    server.send(resp, rinfo.port, rinfo.address);
  });

  process.env.RADIUS_HOST = '127.0.0.1';
  process.env.RADIUS_AUTH_PORT = String(port);
  process.env.RADIUS_SHARED_SECRET = secret;
  process.env.RADIUS_TIMEOUT_MS = '1500';

  const accept = await sendRadiusAccessRequest({ username: 'BTIT24O1058', password: 'GoodPassword!9' });
  assert.equal(accept.accepted, true);
  assert.equal(accept.code, 2);

  const reject = await sendRadiusAccessRequest({ username: 'UNKNOWN_USER', password: 'WrongPassword' });
  assert.equal(reject.accepted, false);
  assert.equal(reject.unavailable, false);
  assert.equal(reject.code, 3);

  // Verify RFC 2865 password encryption produces 16-byte aligned ciphertext not equal to plaintext
  const encrypted = encryptRadiusPassword('GoodPassword!9', secret, crypto.randomBytes(16));
  assert.equal(encrypted.length % 16, 0);
  assert.notEqual(encrypted.toString('utf8'), 'GoodPassword!9');

  server.close();
});

test('Scenario 10: Gateway adapters fail closed when unconfigured or disconnected', async () => {
  delete process.env.GATEWAY_API_URL;
  delete process.env.GATEWAY_API_SECRET;
  const generic = new GenericHttpGatewayAdapter();
  const res = await generic.authorizeDevice({ username: 'BTIT24O1058', macAddress: 'AA:BB:CC:DD:EE:FF' });
  assert.equal(res.ok, false);
  assert.equal(res.unconfigured, true);

  delete process.env.MIKROTIK_HOST;
  process.env.GATEWAY_TYPE = 'mikrotik';
  const mikrotik = await getGatewayAdapter();
  assert.ok(mikrotik instanceof MikroTikAdapter);
  const mkRes = await mikrotik.authorizeDevice({ username: 'BTIT24O1058', macAddress: 'AA:BB:CC:DD:EE:FF' });
  assert.equal(mkRes.ok, false);
  assert.equal(mkRes.unconfigured, true);

  delete process.env.OPENWRT_HOST;
  process.env.GATEWAY_TYPE = 'openwrt';
  const openwrt = await getGatewayAdapter();
  assert.ok(openwrt instanceof OpenWrtAdapter);
  const owRes = await openwrt.authorizeDevice({ macAddress: 'AA:BB:CC:DD:EE:FF' });
  assert.equal(owRes.ok, false);
  assert.equal(owRes.unconfigured, true);

  delete process.env.GATEWAY_TYPE;
});

test('Argon2id Wi-Fi password verification accepts valid password and rejects invalid password', async () => {
  const pw = generateWifiPassword(12);
  const hash = await argon2.hash(pw, { type: argon2.argon2id });
  assert.equal(await verifyWifiPasswordArgon2({ wifiPasswordHash: hash }, pw), true);
  assert.equal(await verifyWifiPasswordArgon2({ wifiPasswordHash: hash }, 'WrongPass123!'), false);
});

test('gatewayAuth rejects unauthorized requests and accepts valid HMAC signatures', () => {
  process.env.GATEWAY_API_SECRET = 'gw-hmac-secret-test';

  const makeMockRes = () => {
    const out = { statusCode: 200, body: null };
    out.status = (code) => {
      out.statusCode = code;
      return out;
    };
    out.json = (payload) => {
      out.body = payload;
      return out;
    };
    return out;
  };

  // Missing auth headers -> 401
  let nextCalled = false;
  const res1 = makeMockRes();
  gatewayAuth({ headers: {}, method: 'POST', originalUrl: '/api/gateway/authorize', body: {} }, res1, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(res1.statusCode, 401);

  // Valid HMAC signature -> next() called
  const timestamp = String(Date.now());
  const body = { username: 'BTIT24O1058' };
  const sig = crypto
    .createHmac('sha256', process.env.GATEWAY_API_SECRET)
    .update(`${timestamp}.POST./api/gateway/authorize.${JSON.stringify(body)}`)
    .digest('hex');

  const req2 = {
    headers: {
      'x-gateway-timestamp': timestamp,
      'x-gateway-signature': sig,
    },
    method: 'POST',
    originalUrl: '/api/gateway/authorize',
    body,
  };
  const res2 = makeMockRes();
  let next2Called = false;
  gatewayAuth(req2, res2, () => {
    next2Called = true;
  });
  assert.equal(next2Called, true);
  assert.equal(req2.gatewayAuthType, 'hmac');
  delete process.env.GATEWAY_API_SECRET;
});

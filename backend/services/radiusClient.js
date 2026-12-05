import dgram from 'dgram';
import crypto from 'crypto';

/**
 * RFC 2865 RADIUS UDP Client for Access-Request / Access-Accept / Access-Reject.
 * Never simulates success: fails closed if FreeRADIUS is unconfigured, unreachable, or rejects.
 */

const RADIUS_CODE = {
  ACCESS_REQUEST: 1,
  ACCESS_ACCEPT: 2,
  ACCESS_REJECT: 3,
  ACCESS_CHALLENGE: 11,
};

const ATTR = {
  USER_NAME: 1,
  USER_PASSWORD: 2,
  NAS_IP_ADDRESS: 4,
  SERVICE_TYPE: 6,
  SESSION_TIMEOUT: 27,
  IDLE_TIMEOUT: 28,
  CALLING_STATION_ID: 31,
  NAS_IDENTIFIER: 32,
  REPLY_MESSAGE: 18,
  MESSAGE_AUTHENTICATOR: 80,
};

const ipv4ToBuffer = (ip) => {
  const parts = String(ip || '127.0.0.1').split('.').map((n) => parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return Buffer.from([127, 0, 0, 1]);
  }
  return Buffer.from(parts);
};

/**
 * Encrypts User-Password per RFC 2865 Section 5.2 using MD5(secret + RequestAuthenticator).
 */
export const encryptRadiusPassword = (password, secret, requestAuthenticator) => {
  const pwBytes = Buffer.from(String(password), 'utf8');
  const paddedLen = Math.max(16, Math.ceil(pwBytes.length / 16) * 16);
  const padded = Buffer.alloc(paddedLen, 0);
  pwBytes.copy(padded);

  const secretBuf = Buffer.from(secret, 'utf8');
  const encrypted = Buffer.alloc(paddedLen);
  let prevBlock = requestAuthenticator;

  for (let offset = 0; offset < paddedLen; offset += 16) {
    const hash = crypto
      .createHash('md5')
      .update(Buffer.concat([secretBuf, prevBlock]))
      .digest();

    const chunk = Buffer.alloc(16);
    for (let i = 0; i < 16; i += 1) {
      chunk[i] = padded[offset + i] ^ hash[i];
    }
    chunk.copy(encrypted, offset);
    prevBlock = chunk;
  }

  return encrypted;
};

const buildAttribute = (type, valueBuf) => {
  const header = Buffer.from([type, valueBuf.length + 2]);
  return Buffer.concat([header, valueBuf]);
};

const parseAttributes = (buf) => {
  const attrs = {};
  let offset = 20;
  while (offset + 2 <= buf.length) {
    const type = buf[offset];
    const len = buf[offset + 1];
    if (len < 2 || offset + len > buf.length) break;
    const val = buf.subarray(offset + 2, offset + len);
    if (type === ATTR.REPLY_MESSAGE) {
      attrs.replyMessage = val.toString('utf8');
    } else if (type === ATTR.SESSION_TIMEOUT && val.length === 4) {
      attrs.sessionTimeout = val.readUInt32BE(0);
    } else if (type === ATTR.IDLE_TIMEOUT && val.length === 4) {
      attrs.idleTimeout = val.readUInt32BE(0);
    } else if (type === ATTR.MESSAGE_AUTHENTICATOR) {
      attrs.messageAuthenticator = val;
    }
    offset += len;
  }
  return attrs;
};

export const getRadiusServerConfig = () => ({
  host: process.env.RADIUS_HOST || '',
  port: parseInt(process.env.RADIUS_AUTH_PORT || '1812', 10),
  secret: process.env.RADIUS_SHARED_SECRET || '',
  nasIdentifier: process.env.RADIUS_NAS_IDENTIFIER || 'campusauth-portal',
  nasIp: process.env.RADIUS_NAS_IP || '127.0.0.1',
  timeoutMs: parseInt(process.env.RADIUS_TIMEOUT_MS || '4000', 10),
});

export const sendRadiusAccessRequest = ({
  username,
  password,
  macAddress = '',
  ipAddress = '',
}) => {
  return new Promise((resolve) => {
    const cfg = getRadiusServerConfig();

    if (!cfg.host || !cfg.secret) {
      return resolve({
        accepted: false,
        unavailable: true,
        code: null,
        reason: 'FreeRADIUS server is not configured (RADIUS_HOST / RADIUS_SHARED_SECRET missing).',
      });
    }

    const identifier = crypto.randomBytes(1)[0];
    const requestAuthenticator = crypto.randomBytes(16);
    const encryptedPw = encryptRadiusPassword(password, cfg.secret, requestAuthenticator);

    const attrBuffers = [
      buildAttribute(ATTR.USER_NAME, Buffer.from(String(username), 'utf8')),
      buildAttribute(ATTR.USER_PASSWORD, encryptedPw),
      buildAttribute(ATTR.NAS_IP_ADDRESS, ipv4ToBuffer(cfg.nasIp)),
      buildAttribute(ATTR.NAS_IDENTIFIER, Buffer.from(cfg.nasIdentifier, 'utf8')),
    ];

    if (macAddress) {
      attrBuffers.push(buildAttribute(ATTR.CALLING_STATION_ID, Buffer.from(String(macAddress), 'utf8')));
    }
    if (ipAddress) {
      // Framed-IP-Address (type 8) for audit visibility
      attrBuffers.push(buildAttribute(8, ipv4ToBuffer(ipAddress)));
    }

    // Reserve zeroed Message-Authenticator (type 80, len 18) per RFC 3579 / BlastRADIUS mitigation
    const msgAuthOffset = 20 + attrBuffers.reduce((sum, b) => sum + b.length, 0);
    attrBuffers.push(buildAttribute(ATTR.MESSAGE_AUTHENTICATOR, Buffer.alloc(16, 0)));

    const body = Buffer.concat(attrBuffers);
    const totalLength = 20 + body.length;
    const packet = Buffer.alloc(totalLength);

    packet[0] = RADIUS_CODE.ACCESS_REQUEST;
    packet[1] = identifier;
    packet.writeUInt16BE(totalLength, 2);
    requestAuthenticator.copy(packet, 4);
    body.copy(packet, 20);

    const hmac = crypto
      .createHmac('md5', Buffer.from(cfg.secret, 'utf8'))
      .update(packet)
      .digest();
    hmac.copy(packet, msgAuthOffset + 2);

    const socket = dgram.createSocket('udp4');
    let settled = false;

    const cleanup = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        try {
          socket.close();
        } catch {
          // ignore close errors
        }
      }
    };

    const timer = setTimeout(() => {
      cleanup();
      resolve({
        accepted: false,
        unavailable: true,
        code: null,
        reason: `FreeRADIUS server timeout after ${cfg.timeoutMs}ms (${cfg.host}:${cfg.port})`,
      });
    }, cfg.timeoutMs);

    socket.on('error', (err) => {
      cleanup();
      resolve({
        accepted: false,
        unavailable: true,
        code: null,
        reason: `FreeRADIUS socket error: ${err.message}`,
      });
    });

    socket.on('message', (msg) => {
      if (msg.length < 20 || msg[1] !== identifier) {
        return;
      }

      const respCode = msg[0];
      const respLength = msg.readUInt16BE(2);
      if (respLength > msg.length) {
        cleanup();
        return resolve({
          accepted: false,
          unavailable: false,
          code: respCode,
          reason: 'Malformed RADIUS response length.',
        });
      }

      // Verify Response Authenticator: MD5(Code + Identifier + Length + RequestAuthenticator + Attributes + Secret)
      const receivedAuth = msg.subarray(4, 20);
      const checkBuf = Buffer.concat([
        msg.subarray(0, 4),
        requestAuthenticator,
        msg.subarray(20, respLength),
        Buffer.from(cfg.secret, 'utf8'),
      ]);
      const expectedAuth = crypto.createHash('md5').update(checkBuf).digest();

      if (!crypto.timingSafeEqual(receivedAuth, expectedAuth)) {
        cleanup();
        return resolve({
          accepted: false,
          unavailable: false,
          code: respCode,
          reason: 'Invalid RADIUS Response Authenticator (possible shared secret mismatch).',
        });
      }

      const attrs = parseAttributes(msg.subarray(0, respLength));
      cleanup();

      if (respCode === RADIUS_CODE.ACCESS_ACCEPT) {
        return resolve({
          accepted: true,
          unavailable: false,
          code: respCode,
          attributes: attrs,
          reason: attrs.replyMessage || 'Access-Accept',
        });
      }

      return resolve({
        accepted: false,
        unavailable: false,
        code: respCode,
        attributes: attrs,
        reason: attrs.replyMessage || 'Access-Reject',
      });
    });

    socket.send(packet, 0, packet.length, cfg.port, cfg.host, (err) => {
      if (err) {
        cleanup();
        resolve({
          accepted: false,
          unavailable: true,
          code: null,
          reason: `Failed to send RADIUS Access-Request: ${err.message}`,
        });
      }
    });
  });
};

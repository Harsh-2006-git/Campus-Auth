import crypto from 'crypto';
import jwt from 'jsonwebtoken';

/**
 * Protects /api/gateway/* endpoints.
 * Accepts either:
 * 1) Admin Bearer JWT (for administrative gateway operations), OR
 * 2) Gateway HMAC-SHA256 signature (`x-gateway-timestamp`, `x-gateway-signature`)
 *    verified against GATEWAY_API_SECRET within a 5-minute replay window.
 */
const gatewayAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretkey');
      if (decoded.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied. Admin only.' });
      }
      req.user = decoded;
      req.gatewayAuthType = 'admin-jwt';
      return next();
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid admin token.' });
    }
  }

  const timestamp = req.headers['x-gateway-timestamp'];
  const signature = req.headers['x-gateway-signature'];
  const secret = process.env.GATEWAY_API_SECRET || '';

  if (!secret || !timestamp || !signature) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized gateway access. Admin token or valid gateway HMAC signature required.',
    });
  }

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(Date.now() - tsNum) > 5 * 60 * 1000) {
    return res.status(401).json({ success: false, message: 'Expired gateway request timestamp.' });
  }

  const rawBody = req.body && Object.keys(req.body).length > 0 ? JSON.stringify(req.body) : '';
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${req.method.toUpperCase()}.${req.originalUrl}.${rawBody}`)
    .digest('hex');

  const sigBuf = Buffer.from(String(signature), 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return res.status(401).json({ success: false, message: 'Invalid gateway HMAC signature.' });
  }

  req.gatewayAuthType = 'hmac';
  return next();
};

export default gatewayAuth;

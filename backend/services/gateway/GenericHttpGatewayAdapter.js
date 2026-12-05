import crypto from 'crypto';
import { GatewayAdapter } from './GatewayAdapter.js';

/**
 * Generic HTTP/HTTPS Gateway Adapter for Approach B (External Captive Portal -> Gateway API).
 * Signs every gateway command using HMAC-SHA256 (`x-gateway-timestamp`, `x-gateway-signature`)
 * and fails closed whenever GATEWAY_API_URL / GATEWAY_API_SECRET is missing or unreachable.
 */
export class GenericHttpGatewayAdapter extends GatewayAdapter {
  constructor() {
    super('GenericHttpGatewayAdapter');
  }

  getConfig() {
    return {
      baseUrl: (process.env.GATEWAY_API_URL || '').replace(/\/+$/, ''),
      apiSecret: process.env.GATEWAY_API_SECRET || '',
      timeoutMs: parseInt(process.env.GATEWAY_TIMEOUT_MS || '5000', 10),
    };
  }

  isConfigured() {
    const { baseUrl, apiSecret } = this.getConfig();
    return Boolean(baseUrl && apiSecret);
  }

  async signedRequest(path, method = 'POST', body = null) {
    const { baseUrl, apiSecret, timeoutMs } = this.getConfig();
    if (!baseUrl || !apiSecret) {
      return {
        ok: false,
        unconfigured: true,
        error: 'Wi-Fi gateway API is not configured (GATEWAY_API_URL / GATEWAY_API_SECRET missing).',
      };
    }

    const timestamp = String(Date.now());
    const payload = body ? JSON.stringify(body) : '';
    const signature = crypto
      .createHmac('sha256', apiSecret)
      .update(`${timestamp}.${method}.${path}.${payload}`)
      .digest('hex');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-gateway-timestamp': timestamp,
          'x-gateway-signature': signature,
        },
        body: payload || undefined,
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          ok: false,
          status: response.status,
          error: data.message || `Gateway returned HTTP ${response.status}`,
          data,
        };
      }
      return { ok: true, status: response.status, data };
    } catch (error) {
      return {
        ok: false,
        unreachable: true,
        error: error.name === 'AbortError'
          ? `Gateway request timed out after ${timeoutMs}ms`
          : `Gateway unreachable: ${error.message}`,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async authenticateUser({ username, macAddress, ipAddress, gatewaySessionId }) {
    return this.signedRequest('/api/gateway/authenticate', 'POST', {
      username,
      macAddress,
      ipAddress,
      gatewaySessionId,
    });
  }

  async authorizeDevice({ username, macAddress, ipAddress, gatewaySessionId, sessionTimeoutSeconds }) {
    return this.signedRequest('/api/gateway/authorize', 'POST', {
      username,
      macAddress,
      ipAddress,
      gatewaySessionId,
      sessionTimeoutSeconds,
    });
  }

  async disconnectDevice({ macAddress, gatewaySessionId, username }) {
    return this.signedRequest('/api/gateway/disconnect', 'POST', {
      macAddress,
      gatewaySessionId,
      username,
    });
  }

  async revokeUser({ username }) {
    return this.signedRequest('/api/gateway/revoke', 'POST', { username });
  }

  async getActiveSessions() {
    return this.signedRequest('/api/gateway/sessions', 'GET');
  }

  async getDeviceStatus(macAddress) {
    return this.signedRequest(`/api/gateway/devices/${encodeURIComponent(macAddress)}`, 'GET');
  }

  async getUsageStatistics() {
    return this.signedRequest('/api/gateway/stats', 'GET');
  }

  async getHealthStatus() {
    if (!this.isConfigured()) {
      return {
        adapter: this.name,
        configured: false,
        reachable: false,
        message: 'GATEWAY_API_URL and GATEWAY_API_SECRET are not configured.',
      };
    }
    const res = await this.signedRequest('/api/gateway/health', 'GET');
    return {
      adapter: this.name,
      configured: true,
      reachable: res.ok,
      message: res.ok ? 'Gateway reachable' : res.error,
      details: res.data || null,
    };
  }
}

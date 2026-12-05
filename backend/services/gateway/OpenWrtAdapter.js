import crypto from 'crypto';
import { GatewayAdapter } from './GatewayAdapter.js';

/**
 * OpenWrt Captive Portal Adapter (CoovaChilli / openNDS via ubus JSON-RPC & FAS).
 *
 * OpenWrt integration notes:
 * - CoovaChilli natively speaks RADIUS (UDP 1812/1813) + supports `chilli_query` / CoA disconnect.
 * - openNDS uses Forwarding Authentication Service (FAS) with `fas` + `iv` + SHA-256 `hid` verification,
 *   or `ndsctl` via OpenWrt ubus JSON-RPC (`/ubus`).
 * - Required ENV vars: OPENWRT_HOST (e.g. https://192.168.1.1), OPENWRT_RPC_USER, OPENWRT_RPC_PASSWORD,
 *   and optional OPENNDS_FAS_KEY.
 */
export class OpenWrtAdapter extends GatewayAdapter {
  constructor() {
    super('OpenWrtAdapter');
  }

  getConfig() {
    return {
      host: (process.env.OPENWRT_HOST || '').replace(/\/+$/, ''),
      username: process.env.OPENWRT_RPC_USER || '',
      password: process.env.OPENWRT_RPC_PASSWORD || '',
      fasKey: process.env.OPENNDS_FAS_KEY || '',
      timeoutMs: parseInt(process.env.GATEWAY_TIMEOUT_MS || '5000', 10),
    };
  }

  isConfigured() {
    const { host, username, password } = this.getConfig();
    return Boolean(host && username && password);
  }

  async ubusCall(object, method, params = {}) {
    const { host, username, password, timeoutMs } = this.getConfig();
    if (!host || !username || !password) {
      return {
        ok: false,
        unconfigured: true,
        error: 'OpenWrt adapter is not configured (OPENWRT_HOST, OPENWRT_RPC_USER, OPENWRT_RPC_PASSWORD required).',
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      // 1. Authenticate ubus session
      const loginRes = await fetch(`${host}/ubus`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'call',
          params: ['00000000000000000000000000000000', 'session', 'login', { username, password }],
        }),
        signal: controller.signal,
      });

      const loginData = await loginRes.json().catch(() => ({}));
      const sessionId = loginData?.result?.[1]?.ubus_rpc_session;
      if (!sessionId) {
        return { ok: false, error: 'OpenWrt ubus authentication failed.' };
      }

      // 2. Invoke target ubus object/method
      const rpcRes = await fetch(`${host}/ubus`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 2,
          method: 'call',
          params: [sessionId, object, method, params],
        }),
        signal: controller.signal,
      });

      const rpcData = await rpcRes.json().catch(() => ({}));
      if (rpcData?.error) {
        return { ok: false, error: rpcData.error.message || 'OpenWrt ubus RPC error' };
      }
      const statusCode = rpcData?.result?.[0];
      if (statusCode !== 0) {
        return { ok: false, error: `OpenWrt ubus call returned non-zero status (${statusCode})` };
      }

      return { ok: true, data: rpcData?.result?.[1] || {} };
    } catch (error) {
      return {
        ok: false,
        unreachable: true,
        error: error.name === 'AbortError'
          ? `OpenWrt gateway timed out after ${timeoutMs}ms`
          : `OpenWrt gateway unreachable: ${error.message}`,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  computeOpenNdsToken(hid) {
    const { fasKey } = this.getConfig();
    if (!fasKey || !hid) return '';
    return crypto.createHash('sha256').update(`${hid}${fasKey}`).digest('hex');
  }

  async authenticateUser({ username }) {
    return {
      ok: true,
      mode: 'radius-or-fas',
      message: `OpenWrt gateway verifies ${username} via CoovaChilli RADIUS or openNDS FAS.`,
    };
  }

  async authorizeDevice({ macAddress, ipAddress, sessionTimeoutSeconds = 28800, username }) {
    if (!this.isConfigured()) {
      return this.ubusCall('system', 'board');
    }
    const target = macAddress || ipAddress;
    if (!target) {
      return { ok: false, error: 'macAddress or ipAddress is required for OpenWrt client authorization.' };
    }
    return this.ubusCall('opennds', 'auth', {
      client: target,
      session_timeout: Math.ceil(sessionTimeoutSeconds / 60),
      custom: username || '',
    });
  }

  async disconnectDevice({ macAddress, ipAddress }) {
    if (!this.isConfigured()) {
      return this.ubusCall('system', 'board');
    }
    const target = macAddress || ipAddress;
    if (!target) {
      return { ok: false, error: 'macAddress or ipAddress is required to deauth an OpenWrt client.' };
    }
    return this.ubusCall('opennds', 'deauth', { client: target });
  }

  async revokeUser({ macAddress, ipAddress }) {
    return this.disconnectDevice({ macAddress, ipAddress });
  }

  async getActiveSessions() {
    return this.ubusCall('opennds', 'status', {});
  }

  async getDeviceStatus(macAddress) {
    const res = await this.getActiveSessions();
    if (!res.ok) return res;
    const clients = res.data?.clients || {};
    const match = Object.values(clients).find(
      (c) => String(c.mac || '').toUpperCase() === String(macAddress || '').toUpperCase()
    );
    return { ok: true, connected: Boolean(match), session: match || null };
  }

  async getUsageStatistics() {
    const res = await this.getActiveSessions();
    if (!res.ok) return res;
    const clients = Object.values(res.data?.clients || {});
    return {
      ok: true,
      data: {
        activeSessions: clients.length,
      },
    };
  }

  async getHealthStatus() {
    if (!this.isConfigured()) {
      return {
        adapter: this.name,
        configured: false,
        reachable: false,
        message: 'Awaiting OpenWrt ubus RPC credentials (OPENWRT_HOST, OPENWRT_RPC_USER, OPENWRT_RPC_PASSWORD).',
      };
    }
    const res = await this.ubusCall('system', 'board', {});
    return {
      adapter: this.name,
      configured: true,
      reachable: res.ok,
      message: res.ok ? `Connected to OpenWrt ${res.data?.release?.description || ''}`.trim() : res.error,
      details: res.ok ? res.data : null,
    };
  }
}

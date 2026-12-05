import { GatewayAdapter } from './GatewayAdapter.js';

/**
 * MikroTik RouterOS (v7+ REST API) HotSpot Gateway Adapter.
 *
 * Production MikroTik setup uses:
 * - Approach A (recommended): MikroTik HotSpot configured with `use-radius=yes` pointing to FreeRADIUS
 *   on UDP 1812/1813, while CampusAuth backend uses RouterOS REST API (`/rest/ip/hotspot/*`) for
 *   active session inspection, device disconnection, and status monitoring.
 * - Required ENV vars: MIKROTIK_HOST (e.g. https://192.168.88.1), MIKROTIK_USER, MIKROTIK_PASSWORD.
 */
export class MikroTikAdapter extends GatewayAdapter {
  constructor() {
    super('MikroTikAdapter');
  }

  getConfig() {
    return {
      host: (process.env.MIKROTIK_HOST || '').replace(/\/+$/, ''),
      username: process.env.MIKROTIK_USER || '',
      password: process.env.MIKROTIK_PASSWORD || '',
      timeoutMs: parseInt(process.env.GATEWAY_TIMEOUT_MS || '5000', 10),
    };
  }

  isConfigured() {
    const { host, username, password } = this.getConfig();
    return Boolean(host && username && password);
  }

  async restRequest(path, method = 'GET', body = null) {
    const { host, username, password, timeoutMs } = this.getConfig();
    if (!host || !username || !password) {
      return {
        ok: false,
        unconfigured: true,
        error: 'MikroTik RouterOS adapter is not configured (MIKROTIK_HOST, MIKROTIK_USER, MIKROTIK_PASSWORD required).',
      };
    }

    const authHeader = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${host}/rest${path}`, {
        method,
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          ok: false,
          status: response.status,
          error: data.detail || data.message || `MikroTik REST returned HTTP ${response.status}`,
          data,
        };
      }
      return { ok: true, status: response.status, data };
    } catch (error) {
      return {
        ok: false,
        unreachable: true,
        error: error.name === 'AbortError'
          ? `MikroTik RouterOS timed out after ${timeoutMs}ms`
          : `MikroTik RouterOS unreachable: ${error.message}`,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async authenticateUser({ username }) {
    // MikroTik HotSpot validates user credentials directly against FreeRADIUS via RADIUS UDP 1812.
    return {
      ok: true,
      mode: 'radius-direct',
      message: `MikroTik HotS
      pot delegates RADIUS authentication for ${username} directly to FreeRADIUS.`,
    };
  }

  async authorizeDevice({ username, macAddress, ipAddress }) {

    if (!this.isConfigured()) {
      return this.restRequest('/system/identity', 'GET');
    }
    if (!macAddress && !ipAddress) {
      return { ok: false, error: 'macAddress or ipAddress is required to authorize on MikroTik HotSpot.' };
    }

    const commentTag = `campusauth:${String(username || '').toUpperCase()}`;
    const existingRes = await this.restRequest('/ip/hotspot/ip-binding', 'GET');
    if (existingRes.ok && Array.isArray(existingRes.data)) {
      const alreadyBound = existingRes.data.find((item) => {
        const sameMac = macAddress && String(item['mac-address'] || '').toUpperCase() === String(macAddress).toUpperCase();
        const sameIp = ipAddress && String(item.address || '') === String(ipAddress);
        return (sameMac || sameIp) && item.type === 'bypassed';
      });
      if (alreadyBound) {
        return { ok: true, data: alreadyBound };
      }
    }

    return this.restRequest('/ip/hotspot/ip-binding/add', 'POST', {
      type: 'bypassed',
      comment: commentTag,
      ...(macAddress ? { 'mac-address': String(macAddress).toUpperCase() } : {}),
      ...(ipAddress ? { address: ipAddress } : {}),
    });
  }

  async disconnectDevice({ macAddress, gatewaySessionId, username }) {
    let disconnected = 0;

    const sessionsRes = await this.getActiveSessions();
    if (!sessionsRes.ok) return sessionsRes;

    const active = Array.isArray(sessionsRes.data) ? sessionsRes.data : [];
    const activeMatches = active.filter((item) => {
      if (gatewaySessionId && item['.id'] === gatewaySessionId) return true;
      if (macAddress && String(item['mac-address'] || '').toUpperCase() === String(macAddress).toUpperCase()) return true;
      if (username && String(item.user || '').toUpperCase() === String(username).toUpperCase()) return true;
      return false;
    });

    for (const entry of activeMatches) {
      const delRes = await this.restRequest(`/ip/hotspot/active/${encodeURIComponent(entry['.id'])}`, 'DELETE');
      if (!delRes.ok) return delRes;
      disconnected += 1;
    }

    const bindingsRes = await this.restRequest('/ip/hotspot/ip-binding', 'GET');
    if (bindingsRes.ok && Array.isArray(bindingsRes.data)) {
      const commentTag = username ? `campusauth:${String(username).toUpperCase()}` : '';
      const bindingMatches = bindingsRes.data.filter((item) => {
        if (macAddress && String(item['mac-address'] || '').toUpperCase() === String(macAddress).toUpperCase()) return true;
        if (commentTag && String(item.comment || '').toUpperCase() === commentTag) return true;
        return false;
      });
      for (const b of bindingMatches) {
        const delRes = await this.restRequest(`/ip/hotspot/ip-binding/${encodeURIComponent(b['.id'])}`, 'DELETE');
        if (!delRes.ok) return delRes;
        disconnected += 1;
      }
    }

    return { ok: true, disconnected };
  }

  async revokeUser({ username }) {
    return this.disconnectDevice({ username });
  }

  async getActiveSessions() {
    return this.restRequest('/ip/hotspot/active', 'GET');
  }

  async getDeviceStatus(macAddress) {
    const res = await this.getActiveSessions();
    if (!res.ok) return res;
    const found = (Array.isArray(res.data) ? res.data : []).find(
      (s) => String(s['mac-address'] || '').toUpperCase() === String(macAddress || '').toUpperCase()
    );
    return { ok: true, connected: Boolean(found), session: found || null };
  }

  async getUsageStatistics() {
    const res = await this.getActiveSessions();
    if (!res.ok) return res;
    const sessions = Array.isArray(res.data) ? res.data : [];
    const totals = sessions.reduce(
      (acc, s) => {
        acc.activeSessions += 1;
        acc.bytesIn += Number(s['bytes-in'] || 0);
        acc.bytesOut += Number(s['bytes-out'] || 0);
        return acc;
      },
      { activeSessions: 0, bytesIn: 0, bytesOut: 0 }
    );
    return { ok: true, data: totals };
  }

  async getHealthStatus() {
    if (!this.isConfigured()) {
      return {
        adapter: this.name,
        configured: false,
        reachable: false,
        message: 'Awaiting MikroTik RouterOS credentials (MIKROTIK_HOST, MIKROTIK_USER, MIKROTIK_PASSWORD).',
      };
    }
    const res = await this.restRequest('/system/resource', 'GET');
    return {
      adapter: this.name,
      configured: true,
      reachable: res.ok,
      message: res.ok ? `Connected to RouterOS ${res.data?.version || ''}`.trim() : res.error,
      details: res.ok ? res.data : null,
    };
  }
}

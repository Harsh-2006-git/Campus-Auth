import { GatewayAdapter } from './GatewayAdapter.js';
import { GenericHttpGatewayAdapter } from './GenericHttpGatewayAdapter.js';
import { MikroTikAdapter } from './MikroTikAdapter.js';
import { OpenWrtAdapter } from './OpenWrtAdapter.js';
import SystemSettings from '../../models/SystemSettings.js';

/**
 * Hardware-specific adapter stubs fail closed until vendor API credentials
 * and controller endpoints are configured for the deployed MITS Wi-Fi hardware.
 */
class UnconfiguredVendorAdapter extends GatewayAdapter {
  constructor(vendorName, requiredEnvVars) {
    super(vendorName);
    this.requiredEnvVars = requiredEnvVars;
  }

  failClosed() {
    return {
      ok: false,
      unconfigured: true,
      error: `${this.name} requires hardware controller configuration (${this.requiredEnvVars.join(', ')}).`,
    };
  }

  async authenticateUser() { return this.failClosed(); }
  async authorizeDevice() { return this.failClosed(); }
  async disconnectDevice() { return this.failClosed(); }
  async revokeUser() { return this.failClosed(); }
  async getActiveSessions() { return this.failClosed(); }
  async getDeviceStatus() { return this.failClosed(); }
  async getUsageStatistics() { return this.failClosed(); }

  async getHealthStatus() {
    return {
      adapter: this.name,
      configured: false,
      reachable: false,
      message: `Awaiting hardware integration settings: ${this.requiredEnvVars.join(', ')}`,
    };
  }
}

export const getGatewayAdapter = async () => {
  let gatewayType = process.env.GATEWAY_TYPE || '';
  if (!gatewayType) {
    const settings = await SystemSettings.getSettings().catch(() => null);
    gatewayType = settings?.gatewayType || 'generic-http';
  }

  switch (gatewayType) {
    case 'mikrotik':
      return new MikroTikAdapter();
    case 'openwrt':
      return new OpenWrtAdapter();
    case 'unifi':
      return new UnconfiguredVendorAdapter('UniFiAdapter', ['UNIFI_CONTROLLER_URL', 'UNIFI_USERNAME', 'UNIFI_PASSWORD', 'UNIFI_SITE']);
    case 'omada':
      return new UnconfiguredVendorAdapter('OmadaAdapter', ['OMADA_CONTROLLER_URL', 'OMADA_CLIENT_ID', 'OMADA_CLIENT_SECRET']);
    case 'none':
      return new UnconfiguredVendorAdapter('NoGatewayConfigured', ['GATEWAY_TYPE', 'GATEWAY_API_URL']);
    case 'generic-http':
    default:
      return new GenericHttpGatewayAdapter();
  }
};

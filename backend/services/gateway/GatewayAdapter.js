/**
 * Abstract Wi-Fi Gateway Adapter interface.
 * Concrete hardware adapters (MikroTik, UniFi, TP-Link Omada, OpenWrt, Generic HTTP)
 * must implement these methods and fail closed when unconfigured or unreachable.
 */
export class GatewayAdapter {
  constructor(name) {
    this.name = name;
  }

  async authenticateUser(_credentials) {
    throw new Error(`${this.name}: authenticateUser() is not implemented.`);
  }

  async authorizeDevice(_params) {
    throw new Error(`${this.name}: authorizeDevice() is not implemented.`);
  }

  async disconnectDevice(_params) {
    throw new Error(`${this.name}: disconnectDevice() is not implemented.`);
  }

  async revokeUser(_params) {
    throw new Error(`${this.name}: revokeUser() is not implemented.`);
  }

  async getActiveSessions() {
    throw new Error(`${this.name}: getActiveSessions() is not implemented.`);
  }

  async getDeviceStatus(_macAddress) {
    throw new Error(`${this.name}: getDeviceStatus() is not implemented.`);
  }

  async getUsageStatistics() {
    throw new Error(`${this.name}: getUsageStatistics() is not implemented.`);
  }

  async getHealthStatus() {
    return {
      adapter: this.name,
      configured: false,
      reachable: false,
      message: `${this.name} health check not implemented.`,
    };
  }
}

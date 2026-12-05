import * as SecureStore from 'expo-secure-store';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:3031/api';

const getToken = async () => SecureStore.getItemAsync('campusauth_token');

async function request(path, options = {}) {
  const token = await getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

export const mobileApi = {
  loginWithGoogleIdToken: (credential) =>
    request('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }),
  getProfile: () => request('/auth/profile'),
  getWifiStatus: () => request('/wifi/status'),
  generateWifiCredentials: () =>
    request('/wifi/credentials/generate', { method: 'POST' }),
  resetWifiCredentials: () =>
    request('/wifi/credentials/reset', { method: 'POST' }),
  revokeWifiCredentials: () =>
    request('/wifi/credentials/revoke', { method: 'POST' }),
  removeDevice: (deviceId) =>
    request(`/wifi/devices/${deviceId}`, { method: 'DELETE' }),
  revokePasskey: () =>
    request('/auth/passkey/revoke', { method: 'POST' }),
};

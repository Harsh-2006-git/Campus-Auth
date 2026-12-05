import React, { useState, useEffect } from 'react';
import {
  SafeAreaView, ScrollView, View, Text, TouchableOpacity,
  Image, ActivityIndicator, Alert, StyleSheet, RefreshControl
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import * as SecureStore from 'expo-secure-store';
import * as Clipboard from 'expo-clipboard';
import { mobileApi } from './src/services/api';

WebBrowser.maybeCompleteAuthSession();

export default function App() {
  const [user, setUser] = useState(null);
  const [passkey, setPasskey] = useState('');
  const [wifiAccount, setWifiAccount] = useState(null);
  const [wifiPasswordOnce, setWifiPasswordOnce] = useState('');
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  });

  useEffect(() => {
    restoreSession();
  }, []);

  useEffect(() => {
    if (response?.type === 'success' && response.params?.id_token) {
      handleGoogleIdToken(response.params.id_token);
    }
  }, [response]);

  const restoreSession = async () => {
    try {
      const token = await SecureStore.getItemAsync('campusauth_token');
      const savedPasskey = await SecureStore.getItemAsync('campusauth_passkey');
      if (token) {
        const profile = await mobileApi.getProfile();
        setUser(profile.user);
        setPasskey(savedPasskey || '');
        await loadWifi();
      }
    } catch {
      await SecureStore.deleteItemAsync('campusauth_token');
    } finally {
      setLoading(false);
    }
  };

  const loadWifi = async () => {
    try {
      const status = await mobileApi.getWifiStatus();
      setWifiAccount(status.account);
      setDevices(status.devices || []);
    } catch {
      setWifiAccount(null);
    }
  };

  const handleGoogleIdToken = async (idToken) => {
    setBusy(true);
    try {
      const data = await mobileApi.loginWithGoogleIdToken(idToken);
      await SecureStore.setItemAsync('campusauth_token', data.token);
      if (data.passkey) {
        await SecureStore.setItemAsync('campusauth_passkey', data.passkey);
        setPasskey(data.passkey);
      }
      setUser(data.result);
      if (data.wifiCredentials?.wifiPassword) {
        setWifiPasswordOnce(data.wifiCredentials.wifiPassword);
      }
      await loadWifi();
    } catch (err) {
      Alert.alert('Login Failed', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResetWifiPassword = async () => {
    setBusy(true);
    try {
      const data = await mobileApi.resetWifiCredentials();
      if (data.credentials?.wifiPassword) {
        setWifiPasswordOnce(data.credentials.wifiPassword);
      }
      await loadWifi();
      Alert.alert('Password Reset', 'A new Wi-Fi password has been generated. Copy it before leaving this screen.');
    } catch (err) {
      Alert.alert('Reset Error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveDevice = async (deviceId) => {
    try {
      await mobileApi.removeDevice(deviceId);
      setDevices((prev) => prev.filter((d) => d._id !== deviceId));
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const handleLogout = async () => {
    try {
      await mobileApi.revokePasskey();
    } catch {
      // ignore network error during logout
    }
    await SecureStore.deleteItemAsync('campusauth_token');
    await SecureStore.deleteItemAsync('campusauth_passkey');
    setUser(null);
    setWifiAccount(null);
    setWifiPasswordOnce('');
    setPasskey('');
    setDevices([]);
  };

  const copy = async (label, value) => {
    await Clipboard.setStringAsync(value);
    Alert.alert('Copied', `${label} copied to clipboard.`);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={busy} onRefresh={loadWifi} />}
      >
        <View style={styles.banner}>
          <Text style={styles.brand}>CampusAuth MITS</Text>
          <Text style={styles.subtitle}>Institute Wi-Fi & Identity Portal</Text>
        </View>

        {!user ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Student Sign In</Text>
            <Text style={styles.muted}>
              Authenticate using your official @mitsgwl.ac.in Google account to fetch your enrollment details, authorized passkey, and Wi-Fi credentials.
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, (!request || busy) && styles.disabledBtn]}
              disabled={!request || busy}
              onPress={() => promptAsync()}
            >
              <Text style={styles.primaryBtnText}>
                {busy ? 'Signing In...' : 'Sign in with MITS Google Account'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <View style={styles.profileRow}>
                {user.picture ? (
                  <Image source={{ uri: user.picture }} style={styles.avatar} />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{user.name}</Text>
                  <Text style={styles.enrollment}>{user.enrollmentNumber || 'Verified Student'}</Text>
                  <Text style={styles.muted}>{user.email}</Text>
                </View>
              </View>
              {passkey ? (
                <TouchableOpacity style={styles.infoBox} onPress={() => copy('Authorized Passkey', passkey)}>
                  <Text style={styles.label}>AUTHORIZED PASSKEY (TAP TO COPY)</Text>
                  <Text style={styles.mono} numberOfLines={1}>{passkey}</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Institute Wi-Fi Credentials</Text>
              {wifiAccount ? (
                <>
                  <TouchableOpacity style={styles.infoBox} onPress={() => copy('Wi-Fi Username', wifiAccount.wifiUsername)}>
                    <Text style={styles.label}>WI-FI USERNAME (TAP TO COPY)</Text>
                    <Text style={styles.mono}>{wifiAccount.wifiUsername}</Text>
                  </TouchableOpacity>

                  <View style={styles.infoBox}>
                    <Text style={styles.label}>WI-FI PASSWORD</Text>
                    {wifiPasswordOnce ? (
                      <TouchableOpacity onPress={() => copy('Wi-Fi Password', wifiPasswordOnce)}>
                        <Text style={styles.mono}>{wifiPasswordOnce} (Tap to copy)</Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.muted}>Hidden for security. Tap Reset below to issue a new password.</Text>
                    )}
                  </View>

                  <Text style={styles.muted}>
                    Status: {wifiAccount.wifiStatus.toUpperCase()} • Max Devices: {wifiAccount.maxDevices}
                  </Text>

                  <TouchableOpacity style={styles.primaryBtn} onPress={handleResetWifiPassword} disabled={busy}>
                    <Text style={styles.primaryBtnText}>Reset Wi-Fi Password</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={async () => {
                    const res = await mobileApi.generateWifiCredentials();
                    if (res.credentials?.wifiPassword) setWifiPasswordOnce(res.credentials.wifiPassword);
                    await loadWifi();
                  }}
                >
                  <Text style={styles.primaryBtnText}>Generate Wi-Fi Credentials</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Registered Devices ({devices.length})</Text>
              {devices.length === 0 ? (
                <Text style={styles.muted}>No devices connected yet.</Text>
              ) : (
                devices.map((dev) => (
                  <View key={dev._id} style={styles.deviceRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.deviceName}>{dev.deviceName}</Text>
                      <Text style={styles.muted}>{dev.macAddress || dev.deviceId} • {dev.status}</Text>
                    </View>
                    <TouchableOpacity onPress={() => handleRemoveDevice(dev._id)}>
                      <Text style={styles.dangerText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>

            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.dangerText}>Sign Out</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 16, gap: 16 },
  banner: { backgroundColor: '#1e1b4b', borderRadius: 20, padding: 20 },
  brand: { color: '#ffffff', fontSize: 22, fontWeight: '900' },
  subtitle: { color: '#c7d2fe', fontSize: 12, marginTop: 4 },
  card: { backgroundColor: '#ffffff', borderRadius: 20, padding: 18, gap: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a' },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  name: { fontSize: 17, fontWeight: '800', color: '#0f172a' },
  enrollment: { fontSize: 12, fontWeight: '700', color: '#4f46e5', marginTop: 2 },
  muted: { fontSize: 12, color: '#64748b' },
  infoBox: { backgroundColor: '#f1f5f9', borderRadius: 12, padding: 12 },
  label: { fontSize: 10, fontWeight: '800', color: '#64748b', marginBottom: 4 },
  mono: { fontFamily: 'monospace', fontSize: 14, fontWeight: '700', color: '#0f172a' },
  primaryBtn: { backgroundColor: '#4f46e5', padding: 14, borderRadius: 12, alignItems: 'center' },
  disabledBtn: { opacity: 0.6 },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  deviceRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  deviceName: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  logoutBtn: { padding: 14, borderRadius: 12, alignItems: 'center', backgroundColor: '#fff1f2', borderWidth: 1, borderColor: '#fecdd3' },
  dangerText: { color: '#e11d48', fontWeight: '800', fontSize: 13 },
});

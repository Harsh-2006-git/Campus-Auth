import React, { useState, useEffect } from 'react';
import {
  Wifi, Lock, User, Eye, EyeOff, ShieldCheck,
  AlertCircle, CheckCircle2, HelpCircle, FileText,
  Loader2, LogOut, ExternalLink
} from 'lucide-react';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  `${window.location.protocol}//${window.location.hostname}:3031/api`;
const CAMPUSAUTH_URL =
  import.meta.env.VITE_CAMPUSAUTH_URL ||
  `${window.location.protocol}//${window.location.hostname}:3030`;

/**
 * Extracts gateway-supplied captive portal parameters from the redirect query string.
 * Supports standard MikroTik, UniFi, Omada, and OpenWrt parameter conventions.
 */
function parseGatewayParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    gatewaySessionId:
      params.get('session_id') ||
      params.get('gatewaySessionId') ||
      params.get('hid') ||
      params.get('id') ||
      '',
    macAddress:
      params.get('mac') ||
      params.get('client_mac') ||
      params.get('clientMac') ||
      '',
    ipAddress:
      params.get('ip') ||
      params.get('clientip') ||
      params.get('client_ip') ||
      params.get('clientIp') ||
      '',
    nasId:
      params.get('nas_id') ||
      params.get('nasid') ||
      params.get('ap') ||
      params.get('gatewayname') ||
      '',
    redirectUrl:
      params.get('link_orig') ||
      params.get('link-orig') ||
      params.get('redir') ||
      params.get('redirect_url') ||
      params.get('url') ||
      params.get('continue') ||
      '',
    loginUrl:
      params.get('link_login_only') ||
      params.get('link-login-only') ||
      params.get('login_url') ||
      params.get('fas') ||
      '',
  };
}

export default function App() {
  const [gatewayParams] = useState(() => parseGatewayParams());
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [connectedSession, setConnectedSession] = useState(null);
  const [validatedRedirect, setValidatedRedirect] = useState('');
  const [showTerms, setShowTerms] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const savedSessionId = sessionStorage.getItem('wifi_portal_session_id');
    if (savedSessionId || gatewayParams.gatewaySessionId) {
      const qs = new URLSearchParams();
      if (savedSessionId) qs.set('sessionId', savedSessionId);
      if (gatewayParams.gatewaySessionId) qs.set('gatewaySessionId', gatewayParams.gatewaySessionId);
      fetch(`${API_BASE}/portal/status?${qs.toString()}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.connected && data.session) {
            setConnectedSession(data.session);
          }
        })
        .catch(() => null);
    }
  }, [gatewayParams.gatewaySessionId]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!acceptedTerms) {
      setError('Please accept the MITS Gwalior Acceptable Use Policy to continue.');
      return;
    }

    if (!username.trim() || !password) {
      setError('Enter both your Wi-Fi username and password.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/portal/authenticate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim().toUpperCase(),
          password,
          gatewaySessionId: gatewayParams.gatewaySessionId,
          macAddress: gatewayParams.macAddress,
          ipAddress: gatewayParams.ipAddress,
          nasId: gatewayParams.nasId,
          redirectUrl: gatewayParams.redirectUrl,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.message || 'Authentication failed. Check your Wi-Fi credentials.');
        return;
      }

      // Clear password from state immediately after successful exchange
      setPassword('');
      setConnectedSession(data.session);
      if (data.session?.sessionId) {
        sessionStorage.setItem('wifi_portal_session_id', data.session.sessionId);
      }
      if (data.redirectUrl && data.redirectUrl !== '/') {
        setValidatedRedirect(data.redirectUrl);
      }
    } catch {
      setError('Unable to reach the Wi-Fi authentication server. Ensure you are connected to the institute network.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!connectedSession?.sessionId && !gatewayParams.gatewaySessionId) return;
    setLoading(true);
    try {
      await fetch(`${API_BASE}/portal/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: connectedSession?.sessionId || '',
          gatewaySessionId: gatewayParams.gatewaySessionId,
        }),
      });
      sessionStorage.removeItem('wifi_portal_session_id');
      setConnectedSession(null);
      setValidatedRedirect('');
    } catch {
      setError('Failed to disconnect cleanly.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/10">
        {/* Header Branding */}
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 px-6 py-6 text-white flex items-center gap-4">
          <div className="w-14 h-14 bg-white rounded-2xl p-1.5 flex items-center justify-center shrink-0 shadow-md">
            <img src="/mits-logo.png" alt="MITS Gwalior" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/30 text-[10px] font-bold uppercase tracking-widest text-indigo-200 mb-1">
              <Wifi size={11} /> Institute Wi-Fi
            </div>
            <h1 className="text-lg font-black leading-tight">Welcome to MITS Gwalior</h1>
            <p className="text-xs text-indigo-200">Connect securely to the campus network</p>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-7 space-y-5">
          {connectedSession ? (
            <div className="space-y-5 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
                <CheckCircle2 size={36} />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900">Wi-Fi Access Granted</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Your device is authenticated via FreeRADIUS and authorized on the MITS network.
                </p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 text-left text-xs space-y-2 border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-bold uppercase">Username</span>
                  <span className="font-mono font-bold text-slate-900">{connectedSession.wifiUsername}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-bold uppercase">Device</span>
                  <span className="font-semibold text-slate-800">{connectedSession.deviceName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-bold uppercase">Connected At</span>
                  <span className="font-semibold text-slate-800">
                    {new Date(connectedSession.startedAt).toLocaleTimeString()}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                {validatedRedirect && (
                  <a
                    href={validatedRedirect}
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    Continue to Destination <ExternalLink size={15} />
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-sm flex items-center justify-center gap-2 border border-rose-200 transition-colors"
                >
                  <LogOut size={16} /> Disconnect Wi-Fi
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2.5">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="wifi-username" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Wi-Fi Username
                </label>
                <div className="relative">
                  <User size={16} className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="wifi-username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="characters"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. BTIT24O1058"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="wifi-password" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Wi-Fi Password
                </label>
                <div className="relative">
                  <Lock size={16} className="text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="wifi-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your generated Wi-Fi password"
                    className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-indigo-600 border-slate-300"
                />
                <span>
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setShowTerms((v) => !v)}
                    className="text-indigo-600 font-bold underline"
                  >
                    Institute Network Acceptable Use Policy
                  </button>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm tracking-wide shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Authenticating...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} /> LOGIN TO WIFI
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <a
                  href={`${CAMPUSAUTH_URL}/profile`}
                  className="text-indigo-600 font-bold hover:underline"
                >
                  Forgot / Reset credentials?
                </a>
                <button
                  type="button"
                  onClick={() => setShowHelp((v) => !v)}
                  className="inline-flex items-center gap-1 text-slate-500 font-semibold hover:text-slate-800"
                >
                  <HelpCircle size={14} /> Help & Support
                </button>
              </div>
            </form>
          )}

          {showTerms && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1.5">
              <p className="font-bold text-slate-800 flex items-center gap-1.5">
                <FileText size={13} /> MITS Gwalior Network Terms
              </p>
              <p>
                Campus Wi-Fi access is strictly for academic and authorized institutional use. Sharing credentials,
                bypassing device limits, or unauthorized scanning is prohibited and logged against your student ID.
              </p>
            </div>
          )}

          {showHelp && (
            <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-[11px] text-slate-700 space-y-1">
              <p className="font-bold text-indigo-900">Need Wi-Fi Credentials?</p>
              <p>
                1. Sign in to the CampusAuth Portal or Student Mobile App using your{' '}
                <span className="font-mono font-semibold">@mitsgwl.ac.in</span> Google account.
              </p>
              <p>2. Copy your Wi-Fi Username and Password (or click Reset Password if forgotten).</p>
              <p>3. For blocked accounts or hardware issues, contact the MITS Computer Center / Network Cell.</p>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 text-center text-[11px] text-slate-400 font-semibold">
            Secure Student Wi-Fi Authentication • FreeRADIUS Protected
          </div>
        </div>
      </div>
    </div>
  );
}

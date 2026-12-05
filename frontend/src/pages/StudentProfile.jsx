import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, Mail, Phone, MapPin, Calendar, CreditCard, 
  GraduationCap, BookOpen, School, Edit3, Save, X,
  ShieldCheck, ArrowLeft, Camera, FileText, Briefcase,
  KeyRound, Copy, Check, Eye, EyeOff, RefreshCw,
  Wifi, Smartphone, Trash2, ShieldAlert
} from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function StudentProfile() {
  const [profile, setProfile] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [passkey, setPasskey] = useState(() => localStorage.getItem('passkey') || '');
  const [showPasskey, setShowPasskey] = useState(false);
  const [copiedPasskey, setCopiedPasskey] = useState(false);
  const [regeneratingPasskey, setRegeneratingPasskey] = useState(false);
  const [wifiAccount, setWifiAccount] = useState(null);
  const [wifiDevices, setWifiDevices] = useState([]);
  const [wifiSessions, setWifiSessions] = useState([]);
  const [wifiLogs, setWifiLogs] = useState([]);
  const [wifiPasswordOnce, setWifiPasswordOnce] = useState(() => sessionStorage.getItem('wifi_initial_password') || '');
  const [showWifiPassword, setShowWifiPassword] = useState(false);
  const [wifiBusy, setWifiBusy] = useState(false);
  const [copiedWifiField, setCopiedWifiField] = useState('');
  const navigate = useNavigate();

  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user')));
  const isAdmin = user?.role === 'admin' || user?.role === 'faculty';

  useEffect(() => {
    if (isAdmin) {
      setProfile({
        fullName: { firstName: user.name, lastName: '' },
        email: user.email,
        role: user.role,
        photoUrl: user.picture
      });
      setLoading(false);
    } else {
      fetchProfile();
      fetchWifiStatus();
    }
  }, []);

  const fetchWifiStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [statusRes, sessRes, logRes] = await Promise.all([
        axios.get('http://localhost:3031/api/wifi/status', { headers }),
        axios.get('http://localhost:3031/api/wifi/sessions', { headers }).catch(() => ({ data: { sessions: [] } })),
        axios.get('http://localhost:3031/api/wifi/logs', { headers }).catch(() => ({ data: { logs: [] } })),
      ]);
      if (statusRes.data.success) {
        setWifiAccount(statusRes.data.account);
        setWifiDevices(statusRes.data.devices || []);
      }
      setWifiSessions(sessRes.data?.sessions || []);
      setWifiLogs(logRes.data?.logs || []);
    } catch {
      // Non-blocking if Wi-Fi account is not yet generated
    }
  };

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:3031/api/student/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setProfile(response.data.profile);
      }
    } catch (err) {
      if (err.response?.status === 404) {
         setError('Profile details not found. Please complete onboarding.');
      } else {
         setError('Failed to load profile.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (isAdmin) return; // Admins can't update via this student-specific form
    setSaving(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put('http://localhost:3031/api/student/update-profile', profile, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setSuccess('Profile updated successfully!');
        setEditMode(false);
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyPasskey = async () => {
    if (!passkey) return;
    try {
      await navigator.clipboard.writeText(passkey);
      setCopiedPasskey(true);
      setTimeout(() => setCopiedPasskey(false), 2000);
    } catch {
      setError('Unable to copy passkey to clipboard.');
    }
  };

  const handleRegeneratePasskey = async () => {
    setRegeneratingPasskey(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        'http://localhost:3031/api/auth/passkey/regenerate',
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.success && response.data.passkey) {
        localStorage.setItem('passkey', response.data.passkey);
        setPasskey(response.data.passkey);
        setShowPasskey(true);
        if (response.data.result) {
          localStorage.setItem('user', JSON.stringify(response.data.result));
          setUser(response.data.result);
        }
        setSuccess('New authorized passkey generated!');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch {
      setError('Failed to regenerate authorized passkey.');
    } finally {
      setRegeneratingPasskey(false);
    }
  };

  const handleGenerateOrResetWifi = async (isReset = false) => {
    setWifiBusy(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const endpoint = isReset
        ? 'http://localhost:3031/api/wifi/credentials/reset'
        : 'http://localhost:3031/api/wifi/credentials/generate';
      const response = await axios.post(
        endpoint,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.success) {
        if (response.data.credentials?.wifiPassword) {
          setWifiPasswordOnce(response.data.credentials.wifiPassword);
          setShowWifiPassword(true);
          sessionStorage.removeItem('wifi_initial_password');
        }
        await fetchWifiStatus();
        setSuccess(isReset ? 'New Wi-Fi password generated! Old password invalidated.' : 'Wi-Fi credentials generated!');
        setTimeout(() => setSuccess(''), 3500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update Wi-Fi credentials.');
    } finally {
      setWifiBusy(false);
    }
  };

  const handleRemoveWifiDevice = async (deviceId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.delete(`http://localhost:3031/api/wifi/devices/${deviceId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setWifiDevices((prev) => prev.filter((d) => d._id !== deviceId));
        setSuccess('Device removed and disconnected.');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove device.');
    }
  };

  const handleRevokeOwnWifi = async () => {
    setWifiBusy(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        'http://localhost:3031/api/wifi/credentials/revoke',
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setWifiPasswordOnce('');
        await fetchWifiStatus();
        setSuccess('Wi-Fi access revoked and active sessions terminated.');
        setTimeout(() => setSuccess(''), 3500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to revoke Wi-Fi access.');
    } finally {
      setWifiBusy(false);
    }
  };

  const handleCopyText = async (value, fieldKey) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedWifiField(fieldKey);
      setTimeout(() => setCopiedWifiField(''), 2000);
    } catch {
      setError('Unable to copy to clipboard.');
    }
  };

  const handleChange = (section, field, value, subfield = null) => {
    setProfile(prev => {
      const newProfile = { ...prev };
      if (subfield) {
        newProfile[section][field][subfield] = value;
      } else if (section) {
        newProfile[section][field] = value;
      } else {
        newProfile[field] = value;
      }
      return newProfile;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-24 pb-12 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8 bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="relative group">
              <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-indigo-50 shadow-lg">
                <img 
                  src={profile?.photoUrl || user?.picture || "https://cdn-icons-png.flaticon.com/512/3135/3135715.png"} 
                  alt="Profile" 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="text-center md:text-left">
              <h1 className="text-3xl font-bold text-gray-900">
                {isAdmin
                  ? user?.name
                  : ([profile?.fullName?.firstName, profile?.fullName?.middleName, profile?.fullName?.lastName]
                      .filter(Boolean)
                      .join(' ') || user?.name)}
              </h1>
              <p className="text-indigo-600 font-bold uppercase tracking-wider text-sm">
                {isAdmin ? `${user?.role} Account` : (
                  profile?.education?.[0]
                    ? `${profile.education[0].programme} - ${profile.education[0].stream}`
                    : ([profile?.admissionDetails?.courseName, profile?.admissionDetails?.branch].filter(Boolean).join(' - ') ||
                      (profile?.admissionDetails?.enrollmentNumber || user?.enrollmentNumber
                        ? `Enrollment: ${profile?.admissionDetails?.enrollmentNumber || user?.enrollmentNumber}`
                        : 'Student Account'))
                )}
              </p>
              <div className="flex items-center gap-2 mt-2 text-gray-500 text-sm">
                <ShieldCheck size={16} className="text-emerald-500" />
                <span>Verified {isAdmin ? 'Administrative' : 'Student'} Profile</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            {!isAdmin && (
              editMode ? (
                <>
                  <button 
                    onClick={() => setEditMode(false)}
                    className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-all"
                  >
                    <X size={18} /> Cancel
                  </button>
                  <button 
                    onClick={handleUpdate}
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                  >
                    {saving ? 'Saving...' : <><Save size={18} /> Save Changes</>}
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => setEditMode(true)}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                >
                  <Edit3 size={18} /> Edit Profile
                </button>
              )
            )}
          </div>
        </div>

        {/* Success/Error Toasts */}
        <AnimatePresence>
          {(success || error) && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }} 
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`mb-6 p-4 rounded-2xl border flex items-center gap-3 ${success ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'}`}
            >
              {success ? <ShieldCheck size={20} /> : <X size={20} />}
              <span className="font-semibold text-sm">{success || error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Info Grid */}
        <div className="mb-8 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 md:p-8 rounded-[32px] text-white shadow-xl border border-indigo-500/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
                <KeyRound size={13} />
                Authorized Campus Passkey • 256-Bit Encrypted
              </div>
              <h2 className="text-xl font-bold text-white">
                {passkey ? 'Active Session Passkey' : 'Passkey Active (Masked)'}
              </h2>
              <p className="text-xs text-slate-300 max-w-xl">
                Cryptographically generated after login using 256-bit randomness and stored only as an HMAC-SHA256 hash on the server.
                {user?.passkeyIssuedAt && ` Issued: ${new Date(user.passkeyIssuedAt).toLocaleString()}`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-black/30 border border-white/10 font-mono text-xs sm:text-sm min-w-[260px]">
                <span className="truncate text-indigo-200 select-all">
                  {passkey
                    ? (showPasskey ? passkey : `${passkey.slice(0, 10)}••••••••••••••••••••${passkey.slice(-4)}`)
                    : (user?.passkeyPrefix || 'Not available in this browser — click Rotate')}
                </span>
                {passkey && (
                  <button
                    type="button"
                    onClick={() => setShowPasskey(prev => !prev)}
                    className="text-slate-300 hover:text-white transition-colors shrink-0"
                    title={showPasskey ? 'Hide passkey' : 'Reveal passkey'}
                  >
                    {showPasskey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                )}
              </div>

              {passkey && (
                <button
                  type="button"
                  onClick={handleCopyPasskey}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs bg-white/10 hover:bg-white/20 border border-white/10 transition-all shrink-0"
                >
                  {copiedPasskey ? <><Check size={15} className="text-emerald-400" /> Copied</> : <><Copy size={15} /> Copy</>}
                </button>
              )}

              <button
                type="button"
                onClick={handleRegeneratePasskey}
                disabled={regeneratingPasskey}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs bg-indigo-500 hover:bg-indigo-400 text-white transition-all shadow-lg shadow-indigo-950/50 shrink-0 disabled:opacity-60"
              >
                <RefreshCw size={15} className={regeneratingPasskey ? 'animate-spin' : ''} />
                {regeneratingPasskey ? 'Rotating...' : (passkey ? 'Rotate' : 'Generate')}
              </button>
            </div>
          </div>
        </div>

        {/* Institute Wi-Fi Credentials & Devices (Students) */}
        {!isAdmin && (
          <div className="mb-8 bg-white p-6 md:p-8 rounded-[32px] shadow-sm border border-gray-100">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-gray-100">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Wifi size={24} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-gray-900">Institute Wi-Fi Access</h2>
                    {wifiAccount && (
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        wifiAccount.wifiStatus === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {wifiAccount.wifiStatus}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Use these credentials on the MITS Wi-Fi Captive Portal. Passwords are Argon2id-hashed and only shown when generated or reset.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {wifiAccount ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleGenerateOrResetWifi(true)}
                      disabled={wifiBusy || ['blocked', 'suspended'].includes(wifiAccount.wifiStatus)}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs bg-indigo-600 hover:bg-indigo-700 text-white transition-all disabled:opacity-50"
                    >
                      <RefreshCw size={14} className={wifiBusy ? 'animate-spin' : ''} />
                      {wifiBusy ? 'Resetting...' : 'Reset Wi-Fi Password'}
                    </button>
                    {wifiAccount.wifiStatus === 'active' && (
                      <button
                        type="button"
                        onClick={handleRevokeOwnWifi}
                        disabled={wifiBusy}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-all disabled:opacity-50"
                      >
                        <ShieldAlert size={14} /> Revoke Access
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleGenerateOrResetWifi(false)}
                    disabled={wifiBusy}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs bg-indigo-600 hover:bg-indigo-700 text-white transition-all disabled:opacity-50"
                  >
                    <Wifi size={14} />
                    {wifiBusy ? 'Generating...' : 'Generate Wi-Fi Credentials'}
                  </button>
                )}
              </div>
            </div>

            {wifiAccount && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6">
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Wi-Fi Username</p>
                      <p className="font-mono font-bold text-base text-slate-900 mt-0.5">{wifiAccount.wifiUsername}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyText(wifiAccount.wifiUsername, 'username')}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-200 hover:bg-slate-100 flex items-center gap-1.5"
                    >
                      {copiedWifiField === 'username' ? <><Check size={14} className="text-emerald-600" /> Copied</> : <><Copy size={14} /> Copy</>}
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Wi-Fi Password</p>
                      {wifiPasswordOnce ? (
                        <p className="font-mono font-bold text-base text-indigo-700 mt-0.5 truncate">
                          {showWifiPassword ? wifiPasswordOnce : '••••••••••••'}
                        </p>
                      ) : (
                        <p className="text-xs font-semibold text-slate-500 mt-0.5">
                          Hidden for security (click Reset Wi-Fi Password to issue a new password)
                        </p>
                      )}
                    </div>
                    {wifiPasswordOnce && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowWifiPassword((prev) => !prev)}
                          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
                        >
                          {showWifiPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyText(wifiPasswordOnce, 'password')}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-200 hover:bg-slate-100 flex items-center gap-1.5"
                        >
                          {copiedWifiField === 'password' ? <><Check size={14} className="text-emerald-600" /> Copied</> : <><Copy size={14} /> Copy</>}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                    <span className="px-3 py-1 rounded-xl bg-slate-50 border border-slate-100 font-semibold">
                      Max Devices: {wifiAccount.maxDevices}
                    </span>
                    <span className="px-3 py-1 rounded-xl bg-slate-50 border border-slate-100 font-semibold">
                      RADIUS Sync: {wifiAccount.radiusSyncStatus}
                    </span>
                    {wifiAccount.expiresAt && (
                      <span className="px-3 py-1 rounded-xl bg-slate-50 border border-slate-100 font-semibold">
                        Expires: {new Date(wifiAccount.expiresAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>

                {/* Registered Devices */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Smartphone size={16} className="text-indigo-600" />
                      Registered Devices ({wifiDevices.filter((d) => d.status === 'active').length}/{wifiAccount.maxDevices})
                    </h3>
                  </div>
                  {wifiDevices.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      No devices connected yet. Connect to the MITS Wi-Fi network and sign in via the Captive Portal.
                    </p>
                  ) : (
                    <div className="space-y-2.5 max-h-48 overflow-y-auto">
                      {wifiDevices.map((dev) => (
                        <div key={dev._id} className="p-3 bg-white rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{dev.deviceName}</p>
                            <p className="text-[10px] font-mono text-slate-500 truncate">
                              {dev.macAddress || dev.deviceId} • {dev.status}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveWifiDevice(dev._id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                            title="Remove & disconnect device"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {wifiAccount && (wifiSessions.length > 0 || wifiLogs.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6 mt-6 border-t border-gray-100">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-3">
                    Recent Wi-Fi Sessions ({wifiSessions.length})
                  </h3>
                  {wifiSessions.length === 0 ? (
                    <p className="text-xs text-slate-400">No sessions recorded yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {wifiSessions.slice(0, 5).map((s) => (
                        <div key={s._id} className="p-2.5 bg-white rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-bold text-slate-800">{s.deviceName}</p>
                            <p className="text-[10px] text-slate-500">{new Date(s.startedAt).toLocaleString()}</p>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            s.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {s.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-3">
                    Authentication History ({wifiLogs.length})
                  </h3>
                  {wifiLogs.length === 0 ? (
                    <p className="text-xs text-slate-400">No authentication events recorded yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {wifiLogs.slice(0, 5).map((l) => (
                        <div key={l._id} className="p-2.5 bg-white rounded-xl border border-slate-100 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 truncate">{l.eventType}</p>
                            <p className="text-[10px] text-slate-500 truncate">{l.reason}</p>
                          </div>
                          <span className={`text-[10px] font-bold uppercase shrink-0 ${l.success ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {l.success ? 'OK' : 'DENIED'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {isAdmin ? (
            /* Admin Simplified View */
            <div className="md:col-span-3">
              <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-12">
                 <div className="space-y-6">
                    <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                       <User className="text-indigo-600" size={20} /> Account Details
                    </h3>
                    <div className="space-y-4">
                       <InfoField label="Display Name" value={user?.name} />
                       <InfoField label="Email Address" value={user?.email} />
                       <InfoField label="System Role" value={user?.role?.toUpperCase()} />
                    </div>
                 </div>
                 <div className="bg-indigo-50/50 p-8 rounded-3xl border border-indigo-100 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm mb-4">
                       <ShieldCheck size={32} />
                    </div>
                    <h4 className="text-lg font-bold text-indigo-900 mb-2">Administrative Access</h4>
                    <p className="text-sm text-indigo-600/80 leading-relaxed max-w-[280px]">
                       You are currently logged in with administrative privileges. You have access to the system dashboard and management tools.
                    </p>
                    <button 
                       onClick={() => navigate('/admin')}
                       className="mt-6 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all"
                    >
                       Go to Dashboard
                    </button>
                 </div>
              </div>
            </div>
          ) : (
            <>
              {/* Left Column - Contact & Personal */}
              <div className="md:col-span-1 space-y-8">
                <Section 
                  title="Personal Details" 
                  icon={User} 
                  items={[
                    {
                      label: 'Full Name',
                      value: [profile?.fullName?.firstName, profile?.fullName?.middleName, profile?.fullName?.lastName]
                        .filter(Boolean)
                        .join(' ') || user?.name,
                      editable: false
                    },
                    { label: 'Gender', value: profile?.gender, field: 'gender', type: 'select', options: ['Male', 'Female', 'Other'] },
                    { label: 'Date of Birth', value: profile?.dob?.split('T')[0], field: 'dob', type: 'date' },
                    { label: 'Blood Group', value: profile?.bloodGroup, field: 'bloodGroup' },
                    { label: 'Aadhaar No', value: profile?.aadhaarNumber, field: 'aadhaarNumber' },
                    { label: 'Nationality', value: profile?.nationality, field: 'nationality' },
                    { label: 'Category', value: profile?.category, field: 'category' },
                    { label: 'Religion', value: profile?.religion, field: 'religion' },
                  ]}
                  editMode={editMode}
                  onChange={(f, v) => handleChange(null, f, v)}
                />

                <Section 
                  title="Contact Info" 
                  icon={Phone} 
                  items={[
                    { label: 'Mobile', value: profile?.contactInfo?.mobileNumber, section: 'contactInfo', field: 'mobileNumber' },
                    { label: 'College Email', value: profile?.contactInfo?.collegeEmail || user?.email, section: 'contactInfo', field: 'collegeEmail', editable: false },
                    { label: 'Personal Email', value: profile?.contactInfo?.personalEmail, section: 'contactInfo', field: 'personalEmail' },
                    { label: 'Address', value: profile?.contactInfo?.permanentAddress, section: 'contactInfo', field: 'permanentAddress' },
                    { label: 'City', value: profile?.contactInfo?.city, section: 'contactInfo', field: 'city' },
                    { label: 'State', value: profile?.contactInfo?.state, section: 'contactInfo', field: 'state' },
                    { label: 'Pincode', value: profile?.contactInfo?.pinCode, section: 'contactInfo', field: 'pinCode' },
                  ]}
                  editMode={editMode}
                  onChange={(f, v, s) => handleChange(s, f, v)}
                />

                <Section 
                  title="Bank Details" 
                  icon={CreditCard} 
                  items={[
                    { label: 'Account Holder Name', value: profile?.bankDetails?.accountHolderName, section: 'bankDetails', field: 'accountHolderName' },
                    { label: 'Bank Name', value: profile?.bankDetails?.bankName, section: 'bankDetails', field: 'bankName' },
                    { label: 'Account Number', value: profile?.bankDetails?.accountNumber, section: 'bankDetails', field: 'accountNumber' },
                    { label: 'IFSC Code', value: profile?.bankDetails?.ifscCode, section: 'bankDetails', field: 'ifscCode' },
                    { label: 'Branch', value: profile?.bankDetails?.branch, section: 'bankDetails', field: 'branch' },
                  ]}
                  editMode={editMode}
                  onChange={(f, v, s) => handleChange(s, f, v)}
                />
              </div>

              {/* Right Column - Academic & Family */}
              <div className="md:col-span-2 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <Section 
                    title="Academic Details" 
                    icon={GraduationCap} 
                    items={[
                      { label: 'Enrollment', value: profile?.admissionDetails?.enrollmentNumber || user?.enrollmentNumber, section: 'admissionDetails', field: 'enrollmentNumber', editable: false },
                      { label: 'Admission No', value: profile?.admissionDetails?.admissionNumber, section: 'admissionDetails', field: 'admissionNumber' },
                      { label: 'Course', value: profile?.admissionDetails?.courseName, section: 'admissionDetails', field: 'courseName', editable: false },
                      { label: 'Branch', value: profile?.admissionDetails?.branch, section: 'admissionDetails', field: 'branch', editable: false },
                      { label: 'Batch', value: profile?.admissionDetails?.academicYear, section: 'admissionDetails', field: 'academicYear', editable: false },
                      { label: 'Semester', value: profile?.admissionDetails?.semester, section: 'admissionDetails', field: 'semester' },
                    ]}
                    editMode={editMode}
                    onChange={(f, v, s) => handleChange(s, f, v)}
                  />

                  <Section 
                    title="Family Details" 
                    icon={Briefcase} 
                    items={[
                      { label: "Father's Name", value: profile?.familyDetails?.fatherName, section: 'familyDetails', field: 'fatherName' },
                      { label: "Father's Occupation", value: profile?.familyDetails?.fatherOccupation, section: 'familyDetails', field: 'fatherOccupation' },
                      { label: "Father's Contact", value: profile?.familyDetails?.fatherContact, section: 'familyDetails', field: 'fatherContact' },
                      { label: "Mother's Name", value: profile?.familyDetails?.motherName, section: 'familyDetails', field: 'motherName' },
                      { label: "Mother's Occupation", value: profile?.familyDetails?.motherOccupation, section: 'familyDetails', field: 'motherOccupation' },
                      { label: "Mother's Contact", value: profile?.familyDetails?.motherContact, section: 'familyDetails', field: 'motherContact' },
                    ]}
                    editMode={editMode}
                    onChange={(f, v, s) => handleChange(s, f, v)}
                  />
                </div>

                {/* Intelligent Education View */}
                {profile?.education?.[0] && (
                  <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-8 rounded-[32px] text-white shadow-xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-10">
                      <GraduationCap size={120} />
                    </div>
                    <div className="relative z-10">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-white/10 rounded-xl">
                          <School size={20} className="text-indigo-300" />
                        </div>
                        <h3 className="text-lg font-bold">University Program Details</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-indigo-300/60 mb-1">Degree & Stream</p>
                          <p className="text-sm font-bold">{profile.education[0].degreeType}</p>
                          <p className="text-[11px] text-white/60">{profile.education[0].stream}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-indigo-300/60 mb-1">Timeline</p>
                          <p className="text-sm font-bold">{profile.education[0].from.split('-')[0]} — {profile.education[0].to.split('-')[0]}</p>
                          <p className="text-[11px] text-white/60">{profile.education[0].duration}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-indigo-300/60 mb-1">Current Semesters</p>
                          <p className="text-sm font-bold">Total Capacity: {profile.education[0].semesters}</p>
                          <p className="text-[11px] text-white/60">Current: Sem {profile?.admissionDetails?.semester || 'N/A'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Academic History */}
                {(editMode ||
                  profile?.academicHistory?.tenth?.schoolName ||
                  profile?.academicHistory?.tenth?.percentage ||
                  profile?.academicHistory?.twelfth?.schoolName ||
                  profile?.academicHistory?.twelfth?.percentage) && (
                  <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
                    <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                      <BookOpen className="text-indigo-600" size={20} /> Academic History
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
                        <h4 className="font-bold text-gray-700 mb-4">10th Standard</h4>
                        <div className="space-y-3">
                          <InfoField label="School" value={profile?.academicHistory?.tenth?.schoolName} editMode={editMode} onChange={(v) => handleChange('academicHistory', 'tenth', v, 'schoolName')} />
                          <InfoField label="Percentage" value={profile?.academicHistory?.tenth?.percentage} editMode={editMode} onChange={(v) => handleChange('academicHistory', 'tenth', v, 'percentage')} />
                        </div>
                      </div>
                      <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
                        <h4 className="font-bold text-gray-700 mb-4">12th Standard</h4>
                        <div className="space-y-3">
                          <InfoField label="School" value={profile?.academicHistory?.twelfth?.schoolName} editMode={editMode} onChange={(v) => handleChange('academicHistory', 'twelfth', v, 'schoolName')} />
                          <InfoField label="Percentage" value={profile?.academicHistory?.twelfth?.percentage} editMode={editMode} onChange={(v) => handleChange('academicHistory', 'twelfth', v, 'percentage')} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Documents Grid */}
                {Object.values(profile?.documents || {}).some(Boolean) && (
                  <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
                    <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                      <FileText className="text-indigo-600" size={20} /> Verified Documents
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {['AadhaarCard', 'TenthMarksheet', 'TwelfthMarksheet', 'IncomeCertificate'].map((doc, i) => (
                        <div key={i} className="flex flex-col items-center gap-2 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 hover:bg-indigo-50 transition-all cursor-pointer group">
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-sm group-hover:scale-110 transition-all">
                            <FileText size={20} />
                          </div>
                          <span className="text-[10px] font-bold text-indigo-600 uppercase text-center">{doc.replace(/([A-Z])/g, ' $1')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, items, editMode, onChange }) {
  // Filter out items that have no value and are not in edit mode
  const visibleItems = items.filter(item => editMode || (item.value && item.value !== 'N/A' && item.value !== 'undefined'));

  if (visibleItems.length === 0 && !editMode) return null;

  return (
    <div className="bg-white p-8 rounded-[32px] shadow-sm border border-gray-100">
      <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Icon className="text-indigo-600" size={20} /> {title}
      </h3>
      <div className="space-y-5">
        {visibleItems.map((item, i) => (
          <InfoField 
            key={i} 
            label={item.label} 
            value={item.value} 
            editMode={editMode && item.editable !== false}
            type={item.type}
            options={item.options}
            onChange={(v) => onChange(item.field, v, item.section)}
          />
        ))}
      </div>
    </div>
  );
}

function InfoField({ label, value, editMode, onChange, type = 'text', options }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{label}</span>
      {editMode ? (
        type === 'select' ? (
          <select 
            value={value} 
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:border-indigo-600 outline-none text-sm font-medium"
          >
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        ) : (
          <input 
            type={type} 
            value={value || ''} 
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:border-indigo-600 outline-none text-sm font-medium"
          />
        )
      ) : (
        <span className="text-gray-900 font-semibold">{value || 'N/A'}</span>
      )}
    </div>
  );
}

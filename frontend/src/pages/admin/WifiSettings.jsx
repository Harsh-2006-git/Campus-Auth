import React, { useState, useEffect } from 'react';
import { Save, Loader, Server, Router, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const BASE_URL = 'http://localhost:3031/api';

export default function WifiSettings() {
  const { isDarkMode } = useTheme();
  const [settings, setSettings] = useState(null);
  const [infra, setInfra] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${BASE_URL}/admin/settings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
        setInfra(data.infrastructure);
      }
    } catch (err) {
      console.error('Failed to load Wi-Fi settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${BASE_URL}/admin/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
        setMessage('Settings saved successfully.');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch {
      setMessage('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="flex items-center justify-center min-h-[360px]">
        <Loader className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
          Wi-Fi System Settings & Infrastructure
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Configure device limits, session timeouts, password policies, gateway adapter, and monitor FreeRADIUS health.
        </p>
      </div>

      {/* Infrastructure Health Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatusCard
          icon={Server}
          title="FreeRADIUS SQL Store"
          ok={infra?.radiusSql?.connected}
          detail={infra?.radiusSql?.connected ? `PostgreSQL connected (${infra.radiusSql.latencyMs}ms)` : (infra?.radiusSql?.reason || 'Not configured')}
        />
        <StatusCard
          icon={ShieldCheck}
          title="FreeRADIUS Server (UDP)"
          ok={infra?.radiusServer?.configured}
          detail={infra?.radiusServer?.configured ? `${infra.radiusServer.host}:${infra.radiusServer.port} (${infra.radiusServer.nasIdentifier})` : 'RADIUS_HOST / RADIUS_SHARED_SECRET not set'}
        />
        <StatusCard
          icon={Router}
          title={`Gateway (${infra?.gateway?.adapter || settings.gatewayType})`}
          ok={infra?.gateway?.reachable}
          detail={infra?.gateway?.message || 'Not configured'}
        />
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
          {message}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Field
            label="Maximum Devices per Student"
            type="number"
            value={settings.maxDevicesPerStudent}
            onChange={(v) => setSettings({ ...settings, maxDevicesPerStudent: Number(v) })}
          />
          <Field
            label="Account Expiration (Days, 0 = Never)"
            type="number"
            value={settings.defaultExpirationDays}
            onChange={(v) => setSettings({ ...settings, defaultExpirationDays: Number(v) })}
          />
          <Field
            label="Session Timeout (Seconds)"
            type="number"
            value={settings.sessionTimeoutSeconds}
            onChange={(v) => setSettings({ ...settings, sessionTimeoutSeconds: Number(v) })}
          />
          <Field
            label="Idle Timeout (Seconds)"
            type="number"
            value={settings.idleTimeoutSeconds}
            onChange={(v) => setSettings({ ...settings, idleTimeoutSeconds: Number(v) })}
          />
          <Field
            label="Generated Password Length (10-32)"
            type="number"
            value={settings.passwordLength}
            onChange={(v) => setSettings({ ...settings, passwordLength: Number(v) })}
          />
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Wi-Fi Gateway Platform
            </label>
            <select
              value={settings.gatewayType}
              onChange={(e) => setSettings({ ...settings, gatewayType: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold"
            >
              <option value="generic-http">Generic HTTP/HMAC Gateway</option>
              <option value="mikrotik">MikroTik RouterOS</option>
              <option value="unifi">Ubiquiti UniFi</option>
              <option value="omada">TP-Link Omada</option>
              <option value="openwrt">OpenWrt</option>
              <option value="none">None / RADIUS Direct Only</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Field
            label="Gateway Display Name"
            type="text"
            value={settings.gatewayName}
            onChange={(v) => setSettings({ ...settings, gatewayName: v })}
          />
          <Field
            label="Allowed Redirect Hosts (comma-separated)"
            type="text"
            value={(settings.allowedRedirectHosts || []).join(', ')}
            onChange={(v) =>
              setSettings({
                ...settings,
                allowedRedirectHosts: v.split(',').map((h) => h.trim()).filter(Boolean),
              })
            }
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <input
            id="requireInstituteDomain"
            type="checkbox"
            checked={Boolean(settings.requireInstituteDomain)}
            onChange={(e) => setSettings({ ...settings, requireInstituteDomain: e.target.checked })}
            className="w-4 h-4 rounded text-indigo-600"
          />
          <label htmlFor="requireInstituteDomain" className="text-sm font-semibold text-slate-700">
            Strictly enforce official institute domain (@mitsgwl.ac.in) on student Google login
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-colors"
        >
          <Save size={16} />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}

function StatusCard({ icon: Icon, title, ok, detail }) {
  return (
    <div className="p-5 rounded-2xl bg-white border border-slate-100 shadow-sm space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Icon className="w-5 h-5 text-indigo-600" />
          <h4 className="font-bold text-sm text-slate-900">{title}</h4>
        </div>
        {ok ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
        ) : (
          <AlertCircle className="w-5 h-5 text-amber-500" />
        )}
      </div>
      <p className="text-xs text-slate-500 break-words">{detail}</p>
    </div>
  );
}

function Field({ label, type, value, onChange }) {
  return (
    <div>
      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">{label}</label>
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </div>
  );
}

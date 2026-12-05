import React, { useState, useEffect } from 'react';
import {
  Wifi, Users, ShieldAlert, Activity, KeyRound,
  AlertTriangle, CheckCircle2, XCircle, Loader, ArrowRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';

const BASE_URL = 'http://localhost:3031/api';

export default function WifiDashboard() {
  const { isDarkMode } = useTheme();
  const [stats, setStats] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchOverview();
  }, []);

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${BASE_URL}/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setRecentLogs(data.recentLogs || []);
      }
    } catch (err) {
      console.error('Wi-Fi overview error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[360px] gap-4">
        <Loader className="w-10 h-10 animate-spin text-indigo-600" />
        <p className="text-sm text-slate-500 font-medium">Loading Wi-Fi Network Overview...</p>
      </div>
    );
  }

  const cards = [
    { label: 'Registered Students', value: stats?.totalStudents ?? 0, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50', path: '/admin/wifi-students' },
    { label: 'Active Wi-Fi Accounts', value: stats?.activeWifiAccounts ?? 0, icon: Wifi, color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/admin/wifi-students' },
    { label: 'Blocked / Suspended', value: stats?.blockedAccounts ?? 0, icon: ShieldAlert, color: 'text-rose-600', bg: 'bg-rose-50', path: '/admin/wifi-students' },
    { label: 'Connected Users', value: stats?.currentlyConnectedUsers ?? 0, icon: Activity, color: 'text-blue-600', bg: 'bg-blue-50', path: '/admin/wifi-sessions' },
    { label: 'Active Sessions', value: stats?.activeSessions ?? 0, icon: KeyRound, color: 'text-purple-600', bg: 'bg-purple-50', path: '/admin/wifi-sessions' },
    { label: 'Auth Failures', value: stats?.authenticationFailures ?? 0, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50', path: '/admin/wifi-logs' },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 pb-5">
        <div>
          <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            Institute Wi-Fi Overview
          </h2>
          <p className={`text-sm mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            Real-time FreeRADIUS & Captive Portal status across MITS Gwalior.
          </p>
        </div>
        <button
          onClick={fetchOverview}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors self-start"
        >
          Refresh Metrics
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((card) => (
          <button
            key={card.label}
            onClick={() => navigate(card.path)}
            className={`p-5 rounded-2xl border text-left transition-all flex items-center justify-between gap-4 group ${
              isDarkMode
                ? 'bg-slate-900 border-slate-800 hover:border-indigo-500/40'
                : 'bg-white border-slate-100 hover:shadow-lg hover:border-indigo-100'
            }`}
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.bg} ${card.color}`}>
                <card.icon className="w-6 h-6" />
              </div>
              <div>
                <p className={`text-2xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{card.value}</p>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{card.label}</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors" />
          </button>
        ))}
      </div>

      {stats?.radiusAccounting?.available && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">RADIUS Accounting Sessions</p>
            <p className="text-xl font-black text-slate-900 mt-1">{stats.radiusAccounting.activeSessions}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Upload (Acct-Input)</p>
            <p className="text-xl font-black text-indigo-600 mt-1">
              {(stats.radiusAccounting.totalBytesIn / (1024 * 1024)).toFixed(2)} MB
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Download (Acct-Output)</p>
            <p className="text-xl font-black text-emerald-600 mt-1">
              {(stats.radiusAccounting.totalBytesOut / (1024 * 1024)).toFixed(2)} MB
            </p>
          </div>
        </div>
      )}

      <div className={`rounded-2xl border overflow-hidden ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100 shadow-sm'}`}>
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className={`font-bold text-base ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            Recent Authentication Activity
          </h3>
          <button
            onClick={() => navigate('/admin/wifi-logs')}
            className="text-xs font-bold text-indigo-600 hover:underline"
          >
            View All Logs
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {recentLogs.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-slate-400">No authentication events recorded yet.</p>
          ) : (
            recentLogs.map((log) => (
              <div key={log._id} className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  {log.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className={`font-semibold truncate ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                      {log.wifiUsername || log.email || 'Unknown'} — <span className="font-mono text-xs">{log.eventType}</span>
                    </p>
                    <p className="text-xs text-slate-500 truncate">{log.reason}</p>
                  </div>
                </div>
                <span className="text-xs text-slate-400 shrink-0">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

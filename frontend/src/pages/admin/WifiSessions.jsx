import React, { useState, useEffect } from 'react';
import { Loader, Smartphone, WifiOff, RefreshCw } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const BASE_URL = 'http://localhost:3031/api';

const formatDuration = (startedAt, endedAt) => {
  const start = new Date(startedAt).getTime();
  const end = endedAt ? new Date(endedAt).getTime() : Date.now();
  const secs = Math.max(0, Math.floor((end - start) / 1000));
  const hrs = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const rem = secs % 60;
  return `${hrs}h ${mins}m ${rem}s`;
};

export default function WifiSessions() {
  const { isDarkMode } = useTheme();
  const [sessions, setSessions] = useState([]);
  const [statusFilter, setStatusFilter] = useState('active');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSessions();
  }, [statusFilter]);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${BASE_URL}/admin/sessions?status=${statusFilter}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setSessions(data.sessions || []);
      }
    } catch (err) {
      console.error('Error loading sessions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async (session) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${BASE_URL}/gateway/disconnect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          macAddress: session.macAddress,
          gatewaySessionId: session.gatewaySessionId,
          username: session.wifiUsername,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        alert(data.message || 'Gateway disconnect returned an error (session may still be closed locally).');
      }
      fetchSessions();
    } catch {
      alert('Failed to disconnect device.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            Wi-Fi Session Management
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Monitor connected devices, connection duration, and disconnect active sessions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
          >
            <option value="active">Active Sessions</option>
            <option value="all">All Sessions</option>
          </select>
          <button
            onClick={fetchSessions}
            className="p-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-xs font-bold uppercase tracking-wider bg-slate-50 text-slate-500 border-b border-slate-100">
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Device</th>
                <th className="px-6 py-4">Connection Time</th>
                <th className="px-6 py-4">Duration</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center">
                    <Loader className="w-7 h-7 animate-spin text-indigo-500 mx-auto" />
                  </td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center text-sm text-slate-500">
                    No {statusFilter === 'active' ? 'active ' : ''}Wi-Fi sessions found.
                  </td>
                </tr>
              ) : (
                sessions.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-bold text-sm text-slate-900">{s.userId?.name || s.wifiUsername}</p>
                      <p className="text-xs font-mono text-indigo-600">{s.wifiUsername}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Smartphone size={15} className="text-slate-400" />
                        <div>
                          <p className="text-xs font-bold text-slate-800">{s.deviceName}</p>
                          <p className="text-[10px] font-mono text-slate-500">
                            {s.macAddress || s.deviceId} • {s.ipAddress || 'N/A'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {new Date(s.startedAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-xs font-mono font-semibold text-slate-700">
                      {formatDuration(s.startedAt, s.endedAt)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        s.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {s.status === 'active' && (
                        <button
                          onClick={() => handleDisconnect(s)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <WifiOff size={14} /> Disconnect
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

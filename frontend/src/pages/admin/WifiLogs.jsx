import React, { useState, useEffect } from 'react';
import { Search, Loader, CheckCircle2, XCircle } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const BASE_URL = 'http://localhost:3031/api';

export default function WifiLogs() {
  const { isDarkMode } = useTheme();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [outcome, setOutcome] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => fetchLogs(), 300);
    return () => clearTimeout(timer);
  }, [search, outcome]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (outcome) params.set('success', outcome);
      const res = await fetch(`${BASE_URL}/admin/logs?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error('Error loading logs:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
          Authentication Logs
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Audit trail of portal logins, RADIUS decisions, credential resets, and gateway events.
        </p>
      </div>

      <div className="p-4 rounded-2xl border border-slate-100 bg-white shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by username, email, MAC, or reason..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={outcome}
          onChange={(e) => setOutcome(e.target.value)}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Outcomes</option>
          <option value="true">Successful Only</option>
          <option value="false">Failures Only</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-xs font-bold uppercase tracking-wider bg-slate-50 text-slate-500 border-b border-slate-100">
                <th className="px-6 py-4">Outcome</th>
                <th className="px-6 py-4">Event</th>
                <th className="px-6 py-4">Student / Account</th>
                <th className="px-6 py-4">Reason</th>
                <th className="px-6 py-4">Network Context</th>
                <th className="px-6 py-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center">
                    <Loader className="w-7 h-7 animate-spin text-indigo-500 mx-auto" />
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-16 text-center text-slate-500">
                    No authentication logs found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      {log.success ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-bold text-xs">
                          <CheckCircle2 size={15} /> Success
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600 font-bold text-xs">
                          <XCircle size={15} /> Failed
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-700">{log.eventType}</td>
                    <td className="px-6 py-3.5">
                      <p className="font-bold text-xs text-slate-900">{log.wifiUsername || log.userId?.name || '—'}</p>
                      <p className="text-[11px] text-slate-500">{log.email || log.userId?.email || ''}</p>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-700 max-w-xs truncate" title={log.reason}>
                      {log.reason}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] text-slate-500">
                      {log.macAddress || log.ipAddress || '—'}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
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

import React, { useState, useEffect } from 'react';
import {
  Search, Loader, CheckCircle, PauseCircle, Ban,
  RotateCcw, ShieldOff, Eye, Copy, Check, Wifi
} from 'lucide-react';
import AdminModal from '../../components/AdminModal';
import { useTheme } from '../../context/ThemeContext';

const BASE_URL = 'http://localhost:3031/api';

export default function WifiStudents() {
  const { isDarkMode } = useTheme();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [resetModal, setResetModal] = useState(null);
  const [copied, setCopied] = useState(false);
  const [actionBusy, setActionBusy] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => fetchStudents(), 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams({ search, status: statusFilter });
      const res = await fetch(`${BASE_URL}/admin/students?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setStudents(data.students || []);
      }
    } catch (err) {
      console.error('Error loading Wi-Fi students:', err);
    } finally {
      setLoading(false);
    }
  };

  const runAction = async (userId, action, method = 'PATCH') => {
    setActionBusy(`${userId}:${action}`);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${BASE_URL}/admin/students/${userId}/${action}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (data.success) {
        if (data.credentials?.wifiPassword || data.generatedPassword) {
          setResetModal({
            username: data.credentials?.wifiUsername || data.wifiAccount?.wifiUsername,
            password: data.credentials?.wifiPassword || data.generatedPassword,
          });
        }
        await fetchStudents();
      } else {
        alert(data.message || 'Operation failed');
      }
    } catch (err) {
      alert('Failed to contact server');
    } finally {
      setActionBusy('');
    }
  };

  const statusBadge = (status) => {
    const map = {
      active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      suspended: 'bg-amber-50 text-amber-700 border-amber-200',
      blocked: 'bg-rose-50 text-rose-700 border-rose-200',
      revoked: 'bg-slate-100 text-slate-600 border-slate-200',
      expired: 'bg-orange-50 text-orange-700 border-orange-200',
    };
    return map[status] || 'bg-slate-50 text-slate-500 border-slate-200';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            Wi-Fi Student & Credential Management
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Activate, suspend, block, reset credentials, or revoke Wi-Fi access per student.
          </p>
        </div>
      </div>

      <div className={`p-4 rounded-2xl border flex flex-col md:flex-row gap-4 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100 shadow-sm'}`}>
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, enrollment number, or institute email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="blocked">Blocked</option>
          <option value="revoked">Revoked</option>
          <option value="unprovisioned">Not Provisioned</option>
        </select>
      </div>

      <div className={`rounded-2xl border overflow-hidden ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100 shadow-sm'}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-xs font-bold uppercase tracking-wider bg-slate-50 text-slate-500 border-b border-slate-100">
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Wi-Fi Username</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Devices</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-16 text-center">
                    <Loader className="w-7 h-7 animate-spin text-indigo-500 mx-auto" />
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-16 text-center text-sm text-slate-500">
                    No matching student accounts found.
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr key={st._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-sm text-slate-900">{st.name}</p>
                      <p className="text-xs text-slate-500">{st.email}</p>
                      {st.enrollmentNumber && (
                        <p className="text-[10px] font-mono text-indigo-600 uppercase">{st.enrollmentNumber}</p>
                      )}
                    </td>
                    <td className="px-6 py-4 font-mono text-sm font-bold text-slate-800">
                      {st.wifiAccount?.wifiUsername || '—'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${statusBadge(st.wifiAccount?.wifiStatus)}`}>
                        {st.wifiAccount?.wifiStatus || 'Not Provisioned'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-600">
                      {st.devices?.filter((d) => d.status === 'active').length || 0} / {st.wifiAccount?.maxDevices || 2}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedStudent(st)}
                          className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
                          title="Inspect Wi-Fi Account"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => runAction(st._id, 'activate', 'PATCH')}
                          disabled={Boolean(actionBusy)}
                          className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          title="Activate / Provision Wi-Fi"
                        >
                          <CheckCircle size={15} />
                        </button>
                        <button
                          onClick={() => runAction(st._id, 'suspend', 'PATCH')}
                          disabled={Boolean(actionBusy) || !st.wifiAccount}
                          className="p-2 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 disabled:opacity-40"
                          title="Suspend Wi-Fi"
                        >
                          <PauseCircle size={15} />
                        </button>
                        <button
                          onClick={() => runAction(st._id, 'block', 'PATCH')}
                          disabled={Boolean(actionBusy) || !st.wifiAccount}
                          className="p-2 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                          title="Block Student"
                        >
                          <Ban size={15} />
                        </button>
                        <button
                          onClick={() => runAction(st._id, 'reset-credentials', 'POST')}
                          disabled={Boolean(actionBusy)}
                          className="p-2 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                          title="Reset Wi-Fi Credentials"
                        >
                          <RotateCcw size={15} />
                        </button>
                        <button
                          onClick={() => runAction(st._id, 'revoke', 'POST')}
                          disabled={Boolean(actionBusy) || !st.wifiAccount}
                          className="p-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-rose-100 hover:text-rose-700 disabled:opacity-40"
                          title="Revoke Access"
                        >
                          <ShieldOff size={15} />
                        </button>
                        <button
                          onClick={() => runAction(st._id, 'sync-radius', 'POST')}
                          disabled={Boolean(actionBusy) || !st.wifiAccount}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-[10px] font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40"
                          title="Re-sync status to FreeRADIUS SQL"
                        >
                          Sync
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect Student Wi-Fi Modal */}
      <AdminModal
        isOpen={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title="Student Wi-Fi Account Details"
        isDarkMode={isDarkMode}
      >
        {selectedStudent && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Wifi size={24} />
              </div>
              <div>
                <h4 className="font-bold text-lg text-slate-900">{selectedStudent.name}</h4>
                <p className="text-xs text-slate-500">{selectedStudent.email}</p>
              </div>
            </div>
            {selectedStudent.wifiAccount ? (
              <div className="grid grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-2xl">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Username</p>
                  <p className="font-mono font-bold">{selectedStudent.wifiAccount.wifiUsername}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Status</p>
                  <p className="font-bold uppercase">{selectedStudent.wifiAccount.wifiStatus}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">RADIUS Sync</p>
                  <p className="font-semibold">{selectedStudent.wifiAccount.radiusSyncStatus}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Max Devices</p>
                  <p className="font-semibold">{selectedStudent.wifiAccount.maxDevices}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No Wi-Fi credentials provisioned yet.</p>
            )}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Registered Devices ({selectedStudent.devices?.length || 0})
              </h5>
              {selectedStudent.devices?.length ? (
                <div className="space-y-2">
                  {selectedStudent.devices.map((dev) => (
                    <div key={dev._id} className="p-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{dev.deviceName}</p>
                        <p className="font-mono text-slate-500">{dev.macAddress || dev.deviceId} • {dev.ipAddress || 'N/A'}</p>
                      </div>
                      <span className="uppercase font-bold text-indigo-600">{dev.status}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No devices registered.</p>
              )}
            </div>
          </div>
        )}
      </AdminModal>

      {/* One-time Reset Password Modal */}
      <AdminModal
        isOpen={Boolean(resetModal)}
        onClose={() => { setResetModal(null); setCopied(false); }}
        title="New Wi-Fi Credentials Issued"
        isDarkMode={isDarkMode}
      >
        {resetModal && (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              Share these one-time credentials securely with the student. The plaintext password is not stored and cannot be viewed again.
            </p>
            <div className="p-4 rounded-2xl bg-slate-900 text-white font-mono space-y-2 text-sm">
              <p><span className="text-slate-400">Username:</span> {resetModal.username}</p>
              <p><span className="text-slate-400">Password:</span> {resetModal.password}</p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`Username: ${resetModal.username}\nPassword: ${resetModal.password}`);
                setCopied(true);
              }}
              className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs flex items-center justify-center gap-2"
            >
              {copied ? <><Check size={15} /> Copied</> : <><Copy size={15} /> Copy Credentials</>}
            </button>
          </div>
        )}
      </AdminModal>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle, XCircle, Clock, Search, 
  ExternalLink, Shield, ShieldCheck, ShieldAlert,
  Info, ChevronDown, User, Globe, Layers
} from 'lucide-react';
import axios from 'axios';

const API_URL = 'http://localhost:3031/api';

export default function AdminAppManagement() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchPendingApps();
  }, []);

  const fetchPendingApps = async () => {
    try {
      const token = localStorage.getItem('token');
      // Using the specialized admin endpoint for all apps (including pending)
      const response = await axios.get(`${API_URL}/apps/admin/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setApps(response.data.apps);
      }
    } catch (err) {
      console.error('Failed to fetch apps');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (appId, status) => {
    if (!window.confirm(`Are you sure you want to ${status} this application?`)) return;
    
    try {
      const token = localStorage.getItem('token');
      // Include current fields in the approval request in case they were modified
      const app = apps.find(a => a._id === appId);
      const response = await axios.put(`${API_URL}/apps/admin/approve/${appId}`, { 
        status,
        requestedFields: app.requestedFields 
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        alert(`Application ${status} successfully!`);
        fetchPendingApps();
      }
    } catch (err) {
      alert('Failed to update application status');
    }
  };

  const removeField = (appId, fieldToRemove) => {
    setApps(prev => prev.map(app => {
      if (app._id === appId) {
        return {
          ...app,
          requestedFields: app.requestedFields.filter(f => f !== fieldToRemove)
        };
      }
      return app;
    }));
  };

  const filteredApps = apps.filter(app => {
    const matchesSearch = app.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         app.developerId?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-2 flex items-center gap-3">
            <ShieldCheck className="text-indigo-600" size={32} />
            App Access Requests
          </h1>
          <p className="text-slate-500 font-medium">
            Review and approve third-party application requests for student data access.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-slate-50 p-2 rounded-2xl border border-slate-100">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search apps or devs..."
              className="pl-12 pr-6 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 transition-all font-bold text-sm w-64"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Apps List */}
      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          <div className="bg-white p-20 rounded-[40px] flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="bg-white p-20 rounded-[40px] text-center border border-slate-100 shadow-sm">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <CheckCircle size={40} />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Queue is Clear!</h3>
            <p className="text-slate-500 max-w-sm mx-auto font-medium">
              There are no pending application requests to review at the moment.
            </p>
          </div>
        ) : (
          filteredApps.map(app => (
            <motion.div 
              key={app._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden hover:shadow-xl hover:shadow-indigo-500/5 transition-all group"
            >
              <div className="p-8">
                <div className="flex flex-col lg:flex-row gap-8">
                  {/* Left: App Identity */}
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 bg-slate-50 rounded-[24px] flex items-center justify-center text-indigo-600 border border-slate-100 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                        <Globe size={32} />
                      </div>
                      <div>
                        <h3 className="text-2xl font-black text-slate-900 leading-tight">{app.name}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="flex items-center gap-1 text-xs font-bold text-slate-400">
                            <User size={12} /> {app.developerId?.name || 'Unknown Dev'}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                            Developer Request
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-slate-500 font-medium leading-relaxed italic">
                      "{app.description || 'No description provided.'}"
                    </p>
                    <div className="flex items-center gap-4 text-xs font-bold text-slate-400">
                      <span className="flex items-center gap-1.5"><Clock size={14} /> Submitted: {new Date(app.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Middle: Data Scopes Requested */}
                  <div className="flex-[1.5] bg-slate-50/50 p-6 rounded-[32px] border border-slate-100">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Layers size={14} /> Requested Data Scopes ({app.requestedFields.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {app.requestedFields.map(field => {
                        const [section, name] = field.split('.');
                        return (
                          <div key={field} className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl flex items-center gap-3 shadow-sm group/field">
                            <div className="flex flex-col">
                              <span className="text-[8px] font-black uppercase tracking-tighter text-indigo-500">{section}</span>
                              <span className="text-xs font-bold text-slate-700">{name}</span>
                            </div>
                            <button 
                              onClick={() => removeField(app._id, field)}
                              className="p-1 hover:bg-red-50 text-slate-300 hover:text-red-600 rounded-md transition-all"
                              title="Remove access to this field"
                            >
                              <XCircle size={14} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-col justify-center gap-3 w-full lg:w-48">
                    <button 
                      onClick={() => handleAction(app._id, 'approved')}
                      className="w-full py-4 bg-emerald-600 text-white rounded-[20px] font-black shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
                    >
                      <CheckCircle size={18} /> Approve
                    </button>
                    <button 
                      onClick={() => handleAction(app._id, 'rejected')}
                      className="w-full py-4 bg-white border-2 border-red-100 text-red-600 rounded-[20px] font-black hover:bg-red-50 transition-all flex items-center justify-center gap-2"
                    >
                      <XCircle size={18} /> Reject
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

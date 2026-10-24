import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, Shield, Code, Settings, CheckCircle, Clock, 
  XCircle, Copy, Eye, EyeOff, Book, Terminal, 
  Key, Globe, Layers, AlertTriangle, ChevronRight, Info
} from 'lucide-react';
import axios from 'axios';

const API_URL = 'http://localhost:3031/api';

export default function DeveloperPortal() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);
  const [formConfig, setFormConfig] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    requestedFields: [],
    redirectUris: ['']
  });
  const [showSecret, setShowSecret] = useState({});
  const [activeDoc, setActiveDoc] = useState(null);

  useEffect(() => {
    fetchApps();
    fetchFormConfig();
  }, []);

  const fetchApps = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/apps/my-apps`, {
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

  const fetchFormConfig = async () => {
    try {
      const response = await axios.get(`${API_URL}/config/onboarding`);
      if (response.data.success) {
        setFormConfig(response.data.config);
      }
    } catch (err) {
      console.error('Failed to fetch config');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_URL}/apps/register`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setIsRegistering(false);
        setFormData({ name: '', description: '', requestedFields: [], redirectUris: [''] });
        fetchApps();
      }
    } catch (err) {
      alert('Failed to register application');
    }
  };

  const toggleField = (fieldId) => {
    setFormData(prev => ({
      ...prev,
      requestedFields: prev.requestedFields.includes(fieldId)
        ? prev.requestedFields.filter(id => id !== fieldId)
        : [...prev.requestedFields, fieldId]
    }));
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-24 pb-12 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2 flex items-center gap-3">
              <Terminal className="text-indigo-600" size={36} />
              Developer Portal
            </h1>
            <p className="text-slate-500 font-medium max-w-lg">
              Manage your application integrations, request student data access, and access secure API credentials.
            </p>
          </div>
          <button 
            onClick={() => setIsRegistering(true)}
            className="flex items-center justify-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-[24px] font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all transform hover:-translate-y-1 active:scale-95"
          >
            <Plus size={20} /> Create New App
          </button>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Apps List */}
          <div className="lg:col-span-2 space-y-6">
            {loading ? (
              <div className="bg-white p-12 rounded-[40px] shadow-sm border border-slate-100 flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : apps.length === 0 ? (
              <div className="bg-white p-16 rounded-[40px] shadow-sm border border-slate-100 text-center">
                <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <Globe size={40} />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-2">No Applications Yet</h3>
                <p className="text-slate-500 mb-8 max-w-sm mx-auto">
                  Start by registering your first application to gain access to student data via our secure API.
                </p>
                <button 
                  onClick={() => setIsRegistering(true)}
                  className="px-8 py-3 border-2 border-indigo-600 text-indigo-600 rounded-[20px] font-bold hover:bg-indigo-50 transition-all"
                >
                  Register Application
                </button>
              </div>
            ) : (
              apps.map(app => (
                <AppCard 
                  key={app._id} 
                  app={app} 
                  showSecret={showSecret[app._id]} 
                  onToggleSecret={() => setShowSecret(prev => ({...prev, [app._id]: !prev[app._id]}))}
                  onCopy={copyToClipboard}
                />
              ))
            )}
          </div>

          {/* Documentation Sidebar */}
          <div className="space-y-8">
            <div className="bg-slate-900 p-8 rounded-[40px] text-white shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                <Code size={120} />
              </div>
              <div className="relative z-10">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Book className="text-indigo-400" size={24} /> API Documentation
                </h3>
                <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                  Learn how to authenticate requests and integrate CampusAuth into your institutional sub-apps.
                </p>
                <div className="space-y-4">
                  <DocLink title="Authentication Flow" onClick={() => setActiveDoc('auth')} />
                  <DocLink title="Student Lookup API" onClick={() => setActiveDoc('lookup')} />
                  <DocLink title="Data Scopes" onClick={() => setActiveDoc('scopes')} />
                </div>
              </div>
            </div>

        {/* Documentation Section */}
        <AnimatePresence>
          {activeDoc && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setActiveDoc(null)}
                className="absolute inset-0 bg-slate-900/80 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative bg-white w-full max-w-4xl rounded-[48px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
                      <Terminal size={24} />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black text-slate-900 leading-none mb-1 uppercase tracking-tight">API Reference</h2>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Version 1.0.0 (Latest)</p>
                    </div>
                  </div>
                  <button onClick={() => setActiveDoc(null)} className="p-3 hover:bg-white rounded-2xl border border-transparent hover:border-slate-200 transition-all shadow-sm">
                    <Plus size={24} className="rotate-45 text-slate-400" />
                  </button>
                </div>

                <div className="p-8 overflow-y-auto custom-scrollbar space-y-10">
                  {/* Overview */}
                  <section>
                    <h3 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">
                      <Globe size={20} className="text-indigo-600" /> Student Identity Lookup
                    </h3>
                    <p className="text-slate-500 font-medium leading-relaxed">
                      The Student Identity Lookup API allows authorized institutional sub-apps to securely fetch student profile data using a unique identifier (Email or Enrollment Number). Access is strictly restricted to the data scopes approved by the MITS CampusAuth administrator.
                    </p>
                  </section>

                  {/* Endpoint Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Base URL</h4>
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 font-mono text-sm text-indigo-600">
                          http://localhost:3031/api/v1
                        </div>
                      </div>
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Endpoint</h4>
                        <div className="p-4 bg-slate-900 rounded-2xl text-white font-mono text-sm">
                          <span className="text-emerald-400 font-bold">GET</span> /student-lookup
                        </div>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Security (HMAC Signing)</h4>
                      <div className="p-6 bg-indigo-50/50 rounded-[32px] border border-indigo-100/50">
                        <p className="text-xs text-indigo-900 font-bold leading-relaxed mb-4">
                          We use HMAC-SHA256 signing for all requests. Never share your <code className="bg-indigo-100 px-1 rounded">clientSecret</code>.
                        </p>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-indigo-400 font-black uppercase tracking-tighter">Required Header</span>
                            <span className="text-indigo-400 font-black uppercase tracking-tighter">Value Source</span>
                          </div>
                          <div className="flex justify-between items-center text-xs font-mono font-bold text-indigo-600">
                            <span>x-api-key</span>
                            <span>clientId</span>
                          </div>
                          <div className="flex justify-between items-center text-xs font-mono font-bold text-indigo-600">
                            <span>x-signature</span>
                            <span>HMAC(payload, secret)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* HMAC Implementation Example */}
                  <section className="space-y-4">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">How to Sign Requests (Node.js)</h4>
                    <div className="p-6 bg-slate-900 rounded-[32px] font-mono text-sm overflow-x-auto">
                      <pre className="text-indigo-300">{`// 1. Sort your query parameters alphabetically
const payload = "email=student@mitsgwl.ac.in"; 

// 2. Generate HMAC-SHA256 signature
const signature = crypto
  .createHmac('sha256', process.env.CLIENT_SECRET)
  .update(payload)
  .digest('hex');

// 3. Send request
const response = await fetch('/api/v1/student-lookup?email=...', {
  headers: {
    'x-api-key': process.env.CLIENT_ID,
    'x-signature': signature
  }
});`}</pre>
                    </div>
                  </section>

                  {/* Dynamic Scoping Note */}
                  <div className="bg-indigo-600 p-8 rounded-[40px] text-white shadow-xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-10">
                      <Layers size={80} />
                    </div>
                    <div className="relative z-10">
                      <h4 className="text-lg font-bold mb-2 flex items-center gap-2">
                        <Info size={20} /> Dynamic Scoping & Response
                      </h4>
                      <p className="text-indigo-100 text-sm leading-relaxed max-w-2xl">
                        The API response is <strong>dynamically scoped</strong>. This means the <code className="bg-white/10 px-1 rounded">data</code> object will ONLY contain the specific fields your application has been approved for. If a field was requested but removed by the Admin during approval, it will be omitted from the JSON response.
                      </p>
                    </div>
                  </div>

                  {/* Query Parameters */}
                  <section className="space-y-4">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Query Parameters</h4>
                    <div className="overflow-hidden rounded-3xl border border-slate-100">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100">
                          <tr>
                            <th className="px-6 py-4">Parameter</th>
                            <th className="px-6 py-4">Type</th>
                            <th className="px-6 py-4">Description</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 font-medium">
                          <tr>
                            <td className="px-6 py-4 font-mono text-indigo-600">email</td>
                            <td className="px-6 py-4 text-slate-400">string</td>
                            <td className="px-6 py-4 text-slate-600">Institutional or personal email address of the student.</td>
                          </tr>
                          <tr>
                            <td className="px-6 py-4 font-mono text-indigo-600">enrollment</td>
                            <td className="px-6 py-4 text-slate-400">string</td>
                            <td className="px-6 py-4 text-slate-600">Full enrollment number (e.g., BTIT24O1058).</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {/* Response Format */}
                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Sample JSON Response</h4>
                      <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">200 OK</span>
                    </div>
                    <div className="p-8 bg-slate-900 rounded-[32px] font-mono text-sm leading-relaxed overflow-x-auto text-indigo-300">
                      <pre>{`{
  "success": true,
  "data": {
    "personal": {
      "fullName": "Harsh Manmode",
      "gender": "Male",
      "dob": "2006-12-10"
    },
    "admissionDetails": {
      "enrollmentNumber": "BTIT24O1058",
      "branch": "Information Technology"
    },
    "contactInfo": {
      "collegeEmail": "24it10ha60@mitsgwl.ac.in"
    }
  }
}`}</pre>
                    </div>
                  </section>

                  {/* Error Handling */}
                  <section className="bg-red-50 p-6 rounded-[32px] border border-red-100">
                    <h4 className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-2 px-1">Common Error Codes</h4>
                    <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <li className="text-xs font-bold text-red-600"><span className="text-red-400">401:</span> Missing Credentials</li>
                      <li className="text-xs font-bold text-red-600"><span className="text-red-400">403:</span> App Not Approved</li>
                      <li className="text-xs font-bold text-red-600"><span className="text-red-400">404:</span> Student Not Found</li>
                    </ul>
                  </section>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

            <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <AlertTriangle size={20} className="text-amber-500" /> API Quotas
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-2">
                    <span className="text-slate-500 uppercase tracking-wider">Rate Limit</span>
                    <span className="text-indigo-600">500 / hr</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 w-1/4 rounded-full"></div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed italic">
                  * Basic quota applies to all sub-apps. Contact admin for high-traffic access.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Registration Modal */}
        <AnimatePresence>
          {isRegistering && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsRegistering(false)}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative bg-white w-full max-w-2xl rounded-[48px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="p-8 pb-4 border-b border-slate-50 flex items-center justify-between">
                  <h2 className="text-2xl font-black text-slate-900">Register Sub-App</h2>
                  <button onClick={() => setIsRegistering(false)} className="p-2 hover:bg-slate-100 rounded-full transition-all">
                    <Plus size={24} className="rotate-45 text-slate-400" />
                  </button>
                </div>

                <form onSubmit={handleRegister} className="p-8 space-y-6 overflow-y-auto custom-scrollbar">
                  <div className="space-y-4">
                    <label className="block">
                      <span className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2 px-1">App Identity</span>
                      <input 
                        type="text" 
                        placeholder="e.g., MITS Library System"
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-[20px] focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 outline-none transition-all font-bold"
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        required
                      />
                    </label>
                    <label className="block">
                      <input 
                        type="text" 
                        placeholder="Short description of what this app does"
                        className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-[20px] focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 outline-none transition-all font-medium text-sm"
                        value={formData.description}
                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                      />
                    </label>
                  </div>

                  <div>
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-4 px-1 flex items-center gap-2">
                      <Layers size={14} /> Data Scopes (Select Fields)
                    </span>
                    <div className="grid grid-cols-1 gap-3 max-h-64 overflow-y-auto p-4 border border-slate-100 rounded-[24px] bg-slate-50/50">
                      {!formConfig ? (
                        <div className="py-8 text-center text-slate-400">
                          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                          <p className="text-[10px] font-bold uppercase tracking-widest">Fetching Available Fields...</p>
                        </div>
                      ) : (
                        formConfig.sections.map(section => (
                          <div key={section.id} className="mb-4 last:mb-0">
                            <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-3 flex items-center gap-2 sticky top-0 bg-[#fefefe] py-1 px-2 rounded-lg shadow-sm border border-slate-100">
                              <ChevronRight size={10} /> {section.title}
                            </p>
                            <div className="grid grid-cols-2 gap-2 mt-2">
                              {section.fields.map(field => (
                                <button
                                  key={field.id}
                                  type="button"
                                  onClick={() => toggleField(`${section.id}.${field.id}`)}
                                  className={`px-4 py-3 rounded-xl text-left text-xs font-bold transition-all border ${
                                    formData.requestedFields.includes(`${section.id}.${field.id}`)
                                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100 scale-[1.02]'
                                      : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/30'
                                  }`}
                                >
                                  {field.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-5 bg-indigo-600 text-white rounded-[24px] font-black shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all"
                  >
                    Submit Access Request
                  </button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function AppCard({ app, showSecret, onToggleSecret, onCopy }) {
  const statusColors = {
    pending: 'bg-amber-100 text-amber-700 border-amber-200',
    approved: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    rejected: 'bg-red-100 text-red-700 border-red-200',
    revoked: 'bg-slate-200 text-slate-600 border-slate-300'
  };

  const StatusIcon = {
    pending: Clock,
    approved: CheckCircle,
    rejected: XCircle,
    revoked: AlertTriangle
  }[app.status];

  return (
    <div className="bg-white rounded-[40px] shadow-sm border border-slate-100 overflow-hidden hover:shadow-xl hover:shadow-slate-200/50 transition-all group">
      <div className="p-8">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm border border-slate-100 group-hover:bg-indigo-600 group-hover:text-white transition-all">
              <Settings size={28} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 leading-none mb-2">{app.name}</h3>
              <p className="text-sm text-slate-500 font-medium">{app.description}</p>
            </div>
          </div>
          <div className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full border text-[10px] font-black uppercase tracking-widest ${statusColors[app.status]}`}>
            <StatusIcon size={12} />
            {app.status}
          </div>
        </div>

        {app.status === 'approved' && (
          <div className="mt-8 space-y-6">
            {/* Credentials Block */}
            <div className="space-y-4 bg-slate-900 p-6 rounded-[28px] shadow-xl shadow-slate-200">
              <div>
                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block mb-2">Client ID</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-white/5 px-4 py-2.5 rounded-xl border border-white/10 font-mono text-xs text-white overflow-hidden text-ellipsis">{app.clientId}</code>
                  <button onClick={() => onCopy(app.clientId)} className="p-2.5 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-all"><Copy size={18} /></button>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block mb-2">Client Secret</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-white/5 px-4 py-2.5 rounded-xl border border-white/10 font-mono text-xs text-white overflow-hidden">
                    {showSecret ? app.clientSecret : '••••••••••••••••••••••••••••••••'}
                  </code>
                  <button onClick={onToggleSecret} className="p-2.5 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-all">
                    {showSecret ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                  <button onClick={() => onCopy(app.clientSecret)} className="p-2.5 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-all"><Copy size={18} /></button>
                </div>
              </div>
            </div>

            {/* Field Mapping Block */}
            <div className="bg-white border border-slate-100 rounded-[32px] p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Layers size={14} className="text-indigo-600" /> Authorized Data Mapping
                </h4>
                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">Live Schema</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {app.requestedFields.map(field => {
                  const [section, name] = field.split('.');
                  return (
                    <div key={field} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100 group/field hover:border-indigo-200 transition-all">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-tighter">{name}</span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Section: {section}</span>
                      </div>
                      <div className="text-right">
                        <code className="text-[10px] font-mono text-slate-500 bg-white px-2 py-1 rounded-lg border border-slate-200 group-hover/field:text-indigo-600 transition-colors">
                          res.data.{section}.{name}
                        </code>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 pt-8 border-t border-slate-50 flex items-center justify-between">
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
            Application Status History
          </div>
          <div className="text-[10px] text-slate-400 font-bold">
            Registered: {new Date(app.createdAt).toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>
  );
}

function DocLink({ title, onClick }) {
  return (
    <button 
      onClick={onClick}
      className="w-full flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 hover:border-indigo-500/30 transition-all group"
    >
      <span className="text-sm font-bold text-slate-200">{title}</span>
      <ChevronRight size={16} className="text-slate-500 group-hover:text-indigo-400 transition-all" />
    </button>
  );
}

import React, { useState, useEffect } from 'react';
import { 
  Plus, Trash2, ChevronDown, ChevronUp, Save, 
  Settings, Layout, Type, CheckSquare, 
  Eye, EyeOff, GripVertical, AlertCircle, CheckCircle2,
  List, Calendar, Hash, Mail, FileText, X, Settings2,
  CreditCard, MapPin, GraduationCap, RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { useTheme } from '../../context/ThemeContext';

const BASE_URL = "http://localhost:3031/api/config";

const MASTER_DATA_CONFIG = {
  sections: [
    {
      id: 'personal',
      title: 'Basic Personal Information',
      icon: 'User',
      enabled: true,
      fields: [
        { id: 'fullName', label: 'Full Name', type: 'text', required: true, sectionId: 'personal' },
        { id: 'email', label: 'Email Address', type: 'email', required: true, sectionId: 'personal' },
        { id: 'enrollmentNumber', label: 'Enrollment Number', type: 'text', required: true, sectionId: 'personal' },
        { id: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other'], required: true, sectionId: 'personal' },
        { id: 'dob', label: 'Date of Birth', type: 'date', required: true, sectionId: 'personal' },
        { id: 'bloodGroup', label: 'Blood Group', type: 'select', options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], required: false, sectionId: 'personal' },
        { id: 'category', label: 'Category', type: 'select', options: ['GEN', 'OBC', 'SC', 'ST', 'EWS'], required: true, sectionId: 'personal' },
        { id: 'personalEmail', label: 'Personal Email', type: 'email', required: true, sectionId: 'personal' },
        { id: 'phone', label: 'Phone Number', type: 'text', required: true, sectionId: 'personal' }
      ]
    },
    {
      id: 'family',
      title: 'Family Details',
      icon: 'Users',
      enabled: true,
      fields: [
        { id: 'fatherName', label: 'Father Name', type: 'text', required: true, sectionId: 'family' },
        { id: 'fatherOccupation', label: 'Father Occupation', type: 'text', required: true, sectionId: 'family' },
        { id: 'fatherContact', label: 'Father Contact Number', type: 'text', required: true, sectionId: 'family' },
        { id: 'motherName', label: 'Mother Name', type: 'text', required: true, sectionId: 'family' },
        { id: 'motherOccupation', label: 'Mother Occupation', type: 'text', required: true, sectionId: 'family' },
        { id: 'motherContact', label: 'Mother Contact Number', type: 'text', required: true, sectionId: 'family' }
      ]
    },

    {
      id: 'academic',
      title: 'Academic Information',
      icon: 'GraduationCap',
      enabled: true,
      fields: [
        { id: 'course', label: 'Course', type: 'text', required: true, sectionId: 'academic' },
        { id: 'department', label: 'Department', type: 'text', required: true, sectionId: 'academic' },
        { id: 'branch', label: 'Branch', type: 'text', required: true, sectionId: 'academic' },
        { id: 'specialization', label: 'Specialization', type: 'text', required: false, sectionId: 'academic' },
        { id: 'semester', label: 'Semester', type: 'select', options: ['1', '2', '3', '4', '5', '6', '7', '8'], required: true, sectionId: 'academic' },
        { id: 'section', label: 'Section', type: 'text', required: false, sectionId: 'academic' },
        { id: 'batch', label: 'Batch', type: 'text', required: true, sectionId: 'academic' },
        { id: 'academicYear', label: 'Academic Year', type: 'text', required: true, sectionId: 'academic' },
        { id: 'session', label: 'Session', type: 'text', required: false, sectionId: 'academic' },
        { id: 'admissionYear', label: 'Admission Year', type: 'text', required: true, sectionId: 'academic' },
        { id: 'expectedGraduation', label: 'Expected Graduation Year', type: 'text', required: false, sectionId: 'academic' },
        { id: 'cgpa', label: 'Current CGPA', type: 'number', required: false, sectionId: 'academic' },
        { id: 'backlogs', label: 'Backlogs', type: 'number', required: false, sectionId: 'academic' }
      ]
    },

    {
      id: 'address',
      title: 'Address Information',
      icon: 'MapPin',
      enabled: true,
      fields: [
        { id: 'pAddress1', label: 'Permanent Address Line 1', type: 'text', required: true, sectionId: 'address' },
        { id: 'pAddress2', label: 'Permanent Address Line 2', type: 'text', required: false, sectionId: 'address' },
        { id: 'pCity', label: 'Permanent City', type: 'text', required: true, sectionId: 'address' },
        { id: 'pDistrict', label: 'Permanent District', type: 'text', required: true, sectionId: 'address' },
        { id: 'pState', label: 'Permanent State', type: 'text', required: true, sectionId: 'address' },
        { id: 'pCountry', label: 'Permanent Country', type: 'text', required: true, sectionId: 'address' },
        { id: 'pPincode', label: 'Permanent Pincode', type: 'text', required: true, sectionId: 'address' },
        { id: 'cAddress1', label: 'Current Address Line 1', type: 'text', required: true, sectionId: 'address' },
        { id: 'cAddress2', label: 'Current Address Line 2', type: 'text', required: false, sectionId: 'address' },
        { id: 'cCity', label: 'Current City', type: 'text', required: true, sectionId: 'address' },
        { id: 'cDistrict', label: 'Current District', type: 'text', required: true, sectionId: 'address' },
        { id: 'cState', label: 'Current State', type: 'text', required: true, sectionId: 'address' },
        { id: 'cCountry', label: 'Current Country', type: 'text', required: true, sectionId: 'address' },
        { id: 'cPincode', label: 'Current Pincode', type: 'text', required: true, sectionId: 'address' }
      ]
    },
    {
      id: 'bank',
      title: 'Bank Account Details',
      icon: 'CreditCard',
      enabled: true,
      fields: [
        { id: 'accountHolderName', label: 'Account Holder Name', type: 'text', required: true, sectionId: 'bank' },
        { id: 'bankName', label: 'Bank Name', type: 'text', required: true, sectionId: 'bank' },
        { id: 'accountNumber', label: 'Account Number', type: 'text', required: true, sectionId: 'bank' },
        { id: 'ifscCode', label: 'IFSC Code', type: 'text', required: true, sectionId: 'bank' },
        { id: 'branch', label: 'Branch Name', type: 'text', required: true, sectionId: 'bank' }
      ]
    },
    {
      id: 'uploads',
      title: 'Documents & Uploads',
      icon: 'Upload',
      enabled: true,
      fields: [
        { id: 'profilePhoto', label: 'Profile Photo', type: 'file', required: true, sectionId: 'uploads' },
        { id: 'signaturePhoto', label: 'Signature Photo', type: 'file', required: true, sectionId: 'uploads' }
      ]
    }
  ]
};

const FormManagement = () => {
  const { isDarkMode } = useTheme();
  const [config, setConfig] = useState({ sections: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [expandedSection, setExpandedSection] = useState(null);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/onboarding`);
      if (response.data.success) {
        setConfig(response.data.config);
      }
    } catch (error) {
      console.error("Error fetching config:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(`${BASE_URL}/onboarding`, { sections: config.sections }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setMessage({ type: 'success', text: 'Onboarding form structure saved successfully!' });
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save configuration.' });
    } finally {
      setSaving(false);
    }
  };

  const addSection = () => {
    const newSection = {
      id: `section_${Date.now()}`,
      title: 'New Section',
      icon: 'User',
      enabled: true,
      fields: []
    };
    setConfig(prev => ({ ...prev, sections: [...prev.sections, newSection] }));
    setExpandedSection(newSection.id);
  };

  const removeSection = (id) => {
    if (window.confirm("Are you sure you want to delete this entire section?")) {
      setConfig(prev => ({ ...prev, sections: prev.sections.filter(s => s.id !== id) }));
    }
  };

  const updateSection = (id, updates) => {
    setConfig(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.id === id ? { ...s, ...updates } : s)
    }));
  };

  const addField = (sectionId) => {
    const newField = {
      id: `field_${Date.now()}`,
      label: 'New Field',
      type: 'text',
      required: false,
      enabled: true,
      sectionId,
      options: []
    };
    setConfig(prev => ({
      ...prev,
      sections: prev.sections.map(s => 
        s.id === sectionId ? { ...s, fields: [...s.fields, newField] } : s
      )
    }));
  };

  const removeField = (sectionId, fieldId) => {
    setConfig(prev => ({
      ...prev,
      sections: prev.sections.map(s => 
        s.id === sectionId ? { ...s, fields: s.fields.filter(f => f.id !== fieldId) } : s
      )
    }));
  };

  const updateField = (sectionId, fieldId, updates) => {
    setConfig(prev => ({
      ...prev,
      sections: prev.sections.map(s => 
        s.id === sectionId ? { 
          ...s, 
          fields: s.fields.map(f => f.id === fieldId ? { ...f, ...updates } : f) 
        } : s
      )
    }));
  };

  const addOption = (sectionId, fieldId) => {
    setConfig(prev => ({
      ...prev,
      sections: prev.sections.map(s => 
        s.id === sectionId ? {
          ...s,
          fields: s.fields.map(f => f.id === fieldId ? { ...f, options: [...(f.options || []), "New Option"] } : f)
        } : s
      )
    }));
  };

  const updateOption = (sectionId, fieldId, optionIdx, value) => {
    setConfig(prev => ({
      ...prev,
      sections: prev.sections.map(s => 
        s.id === sectionId ? {
          ...s,
          fields: s.fields.map(f => f.id === fieldId ? {
            ...f,
            options: f.options.map((opt, i) => i === optionIdx ? value : opt)
          } : f)
        } : s
      )
    }));
  };

  const removeOption = (sectionId, fieldId, optionIdx) => {
    setConfig(prev => ({
      ...prev,
      sections: prev.sections.map(s => 
        s.id === sectionId ? {
          ...s,
          fields: s.fields.map(f => f.id === fieldId ? {
            ...f,
            options: f.options.filter((_, i) => i !== optionIdx)
          } : f)
        } : s
      )
    }));
  };

  const resetToMasterData = () => {
    if (window.confirm("This will overwrite your current form structure with the Student Master Data template. Continue?")) {
      setConfig(MASTER_DATA_CONFIG);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10 px-4">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className={`text-[9px] font-black tracking-[0.2em] uppercase ${isDarkMode ? "text-indigo-400" : "text-indigo-600"}`}>System Configuration</span>
          <h2 className={`text-2xl font-black ${isDarkMode ? "text-white" : "text-slate-900"} leading-tight tracking-tight mt-0.5`}>
            Form <span className="text-indigo-500">Architect</span>
          </h2>
          <p className={`text-sm mt-1 font-medium ${isDarkMode ? "text-slate-400" : "text-slate-500"} max-w-lg`}>
            Manage dynamic onboarding fields and dropdown logic.
          </p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={resetToMasterData}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-all duration-300 ${
              isDarkMode 
                ? "text-slate-400 hover:text-white bg-slate-800" 
                : "text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200"
            }`}
          >
            <RotateCcw size={16} /> Reset
          </button>
          <button 
            onClick={addSection}
            className={`group flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-all duration-300 ${
              isDarkMode 
                ? "bg-slate-800 text-white hover:bg-slate-700 shadow-md" 
                : "bg-white text-slate-900 border border-slate-200 hover:bg-indigo-50/30 shadow-sm"
            }`}
          >
            <Plus size={16} className="group-hover:rotate-90 transition-transform duration-300" />
            New Section
          </button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="group flex items-center gap-2 px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all duration-300 shadow-md disabled:opacity-50"
          >
            {saving ? (
              <span className="flex items-center gap-2"><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Syncing...</span>
            ) : (
              <><Save size={16} /> Save Changes</>
            )}
          </button>
        </div>
      </div>

      {/* Notifications */}
      <AnimatePresence>
        {message.text && (
          <motion.div 
            initial={{ opacity: 0, y: -5 }} 
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className={`p-3 rounded-xl border flex items-center gap-3 ${
              message.type === 'success' 
                ? "bg-emerald-50/50 border-emerald-100 text-emerald-700 dark:bg-emerald-500/5 dark:border-emerald-500/20 dark:text-emerald-400" 
                : "bg-rose-50/50 border-rose-100 text-rose-700 dark:bg-rose-500/5 dark:border-rose-500/20 dark:text-rose-400"
            }`}
          >
            {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span className="font-bold text-xs">{message.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sections List */}
      <div className="grid gap-4">
        {config.sections.map((section, idx) => (
          <motion.div 
            key={section.id}
            layout
            className={`rounded-2xl border transition-all duration-300 group/section ${
              expandedSection === section.id 
                ? (isDarkMode ? "bg-slate-900 border-slate-700" : "bg-white border-indigo-100 shadow-sm")
                : (isDarkMode ? "bg-slate-900/50 border-slate-800 hover:border-slate-700" : "bg-white border-slate-100 hover:border-slate-200 shadow-sm")
            }`}
          >
            {/* Section Header */}
            <div 
              className={`p-4 md:px-6 flex items-center justify-between cursor-pointer group ${expandedSection === section.id ? "border-b border-slate-50 dark:border-slate-800" : ""}`}
              onClick={() => setExpandedSection(expandedSection === section.id ? null : section.id)}
            >
              <div className="flex items-center gap-4">
                <div className={`p-2.5 rounded-xl transition-all duration-300 ${
                  expandedSection === section.id 
                    ? "bg-indigo-600 text-white shadow-md" 
                    : (isDarkMode ? "bg-slate-800 text-slate-400" : "bg-slate-50 text-slate-500")
                }`}>
                  <Layout size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <input 
                      className={`bg-transparent font-black uppercase tracking-wider outline-none text-base md:text-lg ${isDarkMode ? "text-white" : "text-slate-900"}`}
                      value={section.title}
                      onChange={(e) => updateSection(section.id, { title: e.target.value })}
                      onClick={(e) => e.stopPropagation()}
                      placeholder="Section Title"
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                      {section.fields.length} {section.fields.length === 1 ? 'Field' : 'Fields'} • Section {idx + 1}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden md:flex items-center gap-2">
                  <button 
                    onClick={(e) => { e.stopPropagation(); updateSection(section.id, { enabled: !section.enabled }); }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                      section.enabled 
                        ? "text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10" 
                        : "text-rose-500 bg-rose-50 dark:bg-rose-500/10"
                    }`}
                  >
                    {section.enabled ? <Eye size={12} /> : <EyeOff size={12} />}
                    {section.enabled ? "Active" : "Hidden"}
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); removeSection(section.id); }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all opacity-0 group-hover/section:opacity-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <ChevronDown size={20} className={`transition-transform duration-300 ${expandedSection === section.id ? "rotate-180 text-indigo-500" : "text-slate-300"}`} />
              </div>
            </div>

            {/* Section Fields */}
            <AnimatePresence>
              {expandedSection === section.id && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className={`p-4 md:p-6 space-y-3 ${isDarkMode ? "bg-slate-800/10" : "bg-slate-50/20"}`}
                >
                  <div className="space-y-3">
                    {section.fields.map((field) => (
                      <motion.div 
                        key={field.id}
                        layout
                        className={`group/field p-4 rounded-xl border transition-all duration-300 ${
                          isDarkMode 
                            ? "bg-slate-900 border-slate-800 hover:border-slate-700" 
                            : "bg-white border-slate-100 hover:border-indigo-100"
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                          <div className="flex items-center gap-3 flex-1">
                            <GripVertical size={16} className="text-slate-300 dark:text-slate-700 cursor-grab active:cursor-grabbing" />
                            <div className="flex-1">
                              <label className="text-[8px] font-black uppercase tracking-widest text-slate-400 block ml-0.5">Field Label</label>
                              <input 
                                className={`w-full bg-transparent font-bold text-sm outline-none ${isDarkMode ? "text-white" : "text-slate-900"}`}
                                value={field.label}
                                onChange={(e) => updateField(section.id, field.id, { label: e.target.value })}
                                placeholder="Field Label"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {/* Type Selector */}
                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                              <Type size={12} className="text-slate-400" />
                              <select 
                                className="bg-transparent text-[10px] font-black uppercase tracking-widest outline-none dark:text-white cursor-pointer"
                                value={field.type}
                                onChange={(e) => updateField(section.id, field.id, { type: e.target.value })}
                              >
                                <option value="text">Text</option>
                                <option value="number">Number</option>
                                <option value="email">Email</option>
                                <option value="date">Date</option>
                                <option value="select">Dropdown</option>
                                <option value="file">File</option>
                              </select>
                            </div>

                            {/* Required Toggle */}
                            <button 
                              onClick={() => updateField(section.id, field.id, { required: !field.required })}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border transition-all ${
                                field.required 
                                  ? "bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-600/10 dark:border-amber-600/20" 
                                  : "bg-transparent text-slate-400 border-slate-100 dark:border-slate-700"
                              }`}
                            >
                              <CheckSquare size={12} /> Req
                            </button>

                            {/* Enable Toggle */}
                            <button 
                              onClick={() => updateField(section.id, field.id, { enabled: !field.enabled })}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border transition-all ${
                                field.enabled 
                                  ? "text-emerald-500 bg-emerald-50 border-emerald-100 dark:bg-emerald-500/10 dark:border-emerald-500/20" 
                                  : "text-rose-400 bg-rose-50 border-rose-100 dark:bg-rose-500/10 dark:border-rose-500/20"
                              }`}
                            >
                              {field.enabled ? <><Eye size={12} /> Active</> : <><EyeOff size={12} /> Hidden</>}
                            </button>

                            {/* Delete */}
                            <button 
                              onClick={() => { if (window.confirm("Delete field?")) removeField(section.id, field.id); }}
                              className="p-1.5 rounded-lg text-slate-300 hover:text-rose-50 hover:bg-rose-50 transition-all"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>

                        {/* Dropdown Options */}
                        {field.type === 'select' && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="mt-3 p-3 rounded-lg border-2 border-dashed border-slate-100 dark:border-slate-800"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                                <List size={12} /> Options
                              </h4>
                              <button 
                                onClick={() => addOption(section.id, field.id)}
                                className="text-[9px] font-black uppercase text-indigo-500 hover:text-indigo-600"
                              >
                                + Add
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {field.options?.map((opt, optIdx) => (
                                <div key={optIdx} className="group/opt relative flex items-center">
                                  <input 
                                    className="pl-2 pr-6 py-1 rounded-md text-[11px] font-bold outline-none border border-slate-200 dark:bg-slate-800 dark:border-slate-700 w-24 focus:border-indigo-400"
                                    value={opt}
                                    onChange={(e) => updateOption(section.id, field.id, optIdx, e.target.value)}
                                  />
                                  <button 
                                    onClick={() => removeOption(section.id, field.id, optIdx)}
                                    className="absolute right-1 text-slate-300 hover:text-rose-500"
                                  >
                                    <X size={10} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </motion.div>
                    ))}
                  </div>

                  <button 
                    onClick={() => addField(section.id)}
                    className={`w-full py-3 border-2 border-dashed rounded-xl flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all ${
                      isDarkMode 
                        ? "border-slate-800 text-slate-600 hover:border-slate-700 hover:text-slate-400" 
                        : "border-slate-100 text-slate-400 hover:border-indigo-100 hover:text-indigo-500 hover:bg-indigo-50/30"
                    }`}
                  >
                    <Plus size={14} /> Add Field
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>

      {config.sections.length === 0 && (
        <div className="py-20 text-center rounded-3xl border-2 border-dashed border-slate-100 dark:border-slate-800">
           <h3 className="text-lg font-black uppercase tracking-tight text-slate-300">Empty Form</h3>
           <button 
            onClick={addSection}
            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-md"
           >
            Create First Section
           </button>
        </div>
      )}
    </div>

  );
};

export default FormManagement;

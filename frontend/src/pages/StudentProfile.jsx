import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, Mail, Phone, MapPin, Calendar, CreditCard, 
  GraduationCap, BookOpen, School, Edit3, Save, X,
  ShieldCheck, ArrowLeft, Camera, FileText, Briefcase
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
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem('user'));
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
    }
  }, []);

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
                {isAdmin ? user?.name : `${profile?.fullName?.firstName} ${profile?.fullName?.lastName}`}
              </h1>
              <p className="text-indigo-600 font-bold uppercase tracking-wider text-sm">
                {isAdmin ? `${user?.role} Account` : (
                  profile?.education?.[0] 
                    ? `${profile.education[0].programme} - ${profile.education[0].stream}`
                    : `${profile?.admissionDetails?.courseName} - ${profile?.admissionDetails?.branch}`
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
                    { label: 'Full Name', value: `${profile?.fullName?.firstName} ${profile?.fullName?.lastName}`, editable: false },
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
                    { label: 'College Email', value: profile?.contactInfo?.collegeEmail, section: 'contactInfo', field: 'collegeEmail', editable: false },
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
                      { label: 'Enrollment', value: profile?.admissionDetails?.enrollmentNumber, section: 'admissionDetails', field: 'enrollmentNumber', editable: false },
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

                {/* Documents Grid */}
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

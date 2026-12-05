import React, { useState, useEffect } from 'react';
import { 
    Search, Loader, Eye, Trash2, Edit2, X, 
    GraduationCap, Mail, Phone, MapPin, 
    Calendar, Users, UserCheck, Shield,
    User, Briefcase, Award, Building
} from 'lucide-react';
import { branches, departments, getBranchesForDept } from '../../data/branches';
import AdminModal from '../../components/AdminModal';
import { useTheme } from '../../context/ThemeContext';

const BASE_URL = "http://localhost:3031/api";

const StudentManagement = () => {
    const { isDarkMode } = useTheme();
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedDept, setSelectedDept] = useState("");
    const [selectedBranch, setSelectedBranch] = useState("");
    const [selectedBatch, setSelectedBatch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalStudents, setTotalStudents] = useState(0);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [studentToDelete, setStudentToDelete] = useState(null);

    const getAuthToken = () => localStorage.getItem("token");

    const fetchStudents = async () => {
        setLoading(true);
        try {
            const token = getAuthToken();
            const queryParams = new URLSearchParams({
                page: currentPage,
                search: searchTerm,
                branch: selectedBranch,
                batch: selectedBatch
            });

            const response = await fetch(`${BASE_URL}/student/admin/all?${queryParams}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();

            if (data.success) {
                setStudents(data.students);
                setTotalPages(data.totalPages);
                setTotalStudents(data.totalStudents);
            }
        } catch (error) {
            console.error("Error fetching students:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setCurrentPage(1);
            fetchStudents();
        }, 500);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, selectedBranch, selectedBatch]);

    useEffect(() => {
        fetchStudents();
    }, [currentPage]);

    const handleDelete = async () => {
        if (!studentToDelete) return;
        try {
            const token = getAuthToken();
            const response = await fetch(`${BASE_URL}/student/admin/${studentToDelete._id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await response.json();
            if (data.success) {
                setIsDeleteModalOpen(false);
                setStudentToDelete(null);
                fetchStudents();
            }
        } catch (error) {
            console.error("Error deleting student:", error);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className={`text-2xl font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>Student Management</h2>
                    <p className={`text-sm mt-1 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                        Manage and review all registered student profiles.
                    </p>
                </div>
                <div className={`px-4 py-2 rounded-xl border flex items-center gap-2 ${isDarkMode ? "bg-slate-900 border-slate-800 text-indigo-400" : "bg-white border-slate-200 text-indigo-600 shadow-sm"}`}>
                    <Users className="w-5 h-5" />
                    <span className="font-bold text-lg">{totalStudents}</span>
                    <span className="text-xs font-medium uppercase tracking-wider opacity-60">Total Registered</span>
                </div>
            </div>

            {/* Filters Bar */}
            <div className={`p-4 rounded-2xl border flex flex-col md:flex-row gap-4 items-center ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100 shadow-sm"}`}>
                <div className="relative flex-1 w-full">
                    <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? "text-slate-500" : "text-slate-400"}`} />
                    <input 
                        type="text"
                        placeholder="Search student..."
                        className={`w-full pl-10 pr-4 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${isDarkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-50 border-slate-200"}`}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                
                <select 
                    className={`px-4 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-indigo-500 min-w-[180px] ${isDarkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-50 border-slate-200"}`}
                    value={selectedDept}
                    onChange={(e) => {
                        setSelectedDept(e.target.value);
                        setSelectedBranch(""); // Reset branch when dept changes
                    }}
                >
                    <option value="">All Departments</option>
                    {departments.map(d => <option key={d} value={d}>{d}</option>)}
                </select>

                <select 
                    className={`px-4 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-indigo-500 min-w-[180px] ${isDarkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-50 border-slate-200"}`}
                    value={selectedBranch}
                    onChange={(e) => setSelectedBranch(e.target.value)}
                    disabled={!selectedDept}
                >
                    <option value="">{selectedDept ? "All Dept Branches" : "Select Dept First"}</option>
                    {selectedDept && getBranchesForDept(selectedDept).map(b => (
                        <option key={b.name} value={b.name}>{b.name}</option>
                    ))}
                </select>

                <select 
                    className={`px-4 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-indigo-500 min-w-[120px] ${isDarkMode ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-50 border-slate-200"}`}
                    value={selectedBatch}
                    onChange={(e) => setSelectedBatch(e.target.value)}
                >
                    <option value="">All Batches</option>
                    {['2021', '2022', '2023', '2024', '2025'].map(year => (
                        <option key={year} value={year}>{year}</option>
                    ))}
                </select>
            </div>

            {/* Table Section */}
            <div className={`border rounded-2xl overflow-hidden ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100 shadow-sm"}`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className={`text-xs font-bold uppercase tracking-wider border-b ${isDarkMode ? "bg-slate-800/50 text-slate-400 border-slate-800" : "bg-slate-50 text-slate-500 border-slate-100"}`}>
                                <th className="px-6 py-4">Student Info</th>
                                <th className="px-6 py-4">Academic Details</th>
                                <th className="px-6 py-4">Contact</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDarkMode ? "divide-slate-800" : "divide-slate-50"}`}>
                            {loading ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-20 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <Loader className="w-8 h-8 animate-spin text-indigo-500" />
                                            <p className="text-sm font-medium text-slate-500">Loading students...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : students.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-20 text-center text-slate-500">
                                        No students found matching your criteria.
                                    </td>
                                </tr>
                            ) : (
                                students.map((student) => (
                                    <tr key={student._id} className={`transition-colors ${isDarkMode ? "hover:bg-slate-800/50" : "hover:bg-slate-50"}`}>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center overflow-hidden border ${isDarkMode ? "bg-slate-800 border-slate-700" : "bg-indigo-50 border-indigo-100"}`}>
                                                    {student.photoUrl ? (
                                                        <img src={student.photoUrl} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <User className="w-5 h-5 text-indigo-500" />
                                                    )}
                                                </div>
                                                <div>
                                                    <p className={`font-bold text-sm ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                                                        {[student.fullName?.firstName, student.fullName?.middleName, student.fullName?.lastName].filter(Boolean).join(" ")}
                                                    </p>
                                                    <p className="text-[10px] font-mono text-slate-500 uppercase">
                                                        {student.admissionDetails?.enrollmentNumber || "No Enrollment"}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className={`text-xs font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                                                {student.admissionDetails?.branch || "N/A"}
                                            </div>
                                            <div className={`mt-1 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full inline-block ${isDarkMode ? "bg-indigo-500/10 text-indigo-400" : "bg-indigo-50 text-indigo-600"}`}>
                                                Year {student.admissionDetails?.academicYear || "N/A"}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                                    <Mail size={12} className="text-indigo-400" />
                                                    {student.contactInfo?.collegeEmail}
                                                </div>
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                                    <Phone size={12} className="text-emerald-400" />
                                                    {student.contactInfo?.mobileNumber}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button 
                                                    onClick={() => setSelectedStudent(student)}
                                                    className={`p-2 rounded-lg transition-colors ${isDarkMode ? "bg-slate-800 text-indigo-400 hover:bg-slate-700" : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"}`}
                                                    title="View Full Profile"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                                <button 
                                                    onClick={() => {
                                                        setStudentToDelete(student);
                                                        setIsDeleteModalOpen(true);
                                                    }}
                                                    className={`p-2 rounded-lg transition-colors ${isDarkMode ? "bg-slate-800 text-rose-400 hover:bg-rose-500/10" : "bg-rose-50 text-rose-600 hover:bg-rose-100"}`}
                                                    title="Delete Student"
                                                >
                                                    <Trash2 size={16} />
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

            {/* Profile Modal */}
            <AdminModal 
                isOpen={!!selectedStudent} 
                onClose={() => setSelectedStudent(null)} 
                title="Detailed Student Profile"
                isDarkMode={isDarkMode}
            >
                {selectedStudent && (
                    <div className="space-y-8">
                        {/* Hero Info */}
                        <div className="flex flex-col md:flex-row items-center gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
                            <div className="w-32 h-32 rounded-3xl overflow-hidden border-4 border-indigo-50 dark:border-slate-800 shadow-xl">
                                {selectedStudent.photoUrl ? (
                                    <img src={selectedStudent.photoUrl} alt="" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                        <User size={48} className="text-slate-300" />
                                    </div>
                                )}
                            </div>
                            <div className="text-center md:text-left flex-1">
                                <h4 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
                                    {selectedStudent.fullName?.firstName} {selectedStudent.fullName?.middleName} {selectedStudent.fullName?.lastName}
                                </h4>
                                <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-2">
                                    <span className="px-3 py-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-widest">
                                        {selectedStudent.admissionDetails?.branch}
                                    </span>
                                    <span className="px-3 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-widest">
                                        Enrollment: {selectedStudent.admissionDetails?.enrollmentNumber}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Details Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Personal Information */}
                            <section className="space-y-4">
                                <h5 className="flex items-center gap-2 text-sm font-black text-indigo-600 uppercase tracking-widest mb-4">
                                    <User size={16} /> Personal Details
                                </h5>
                                <div className="grid grid-cols-2 gap-4">
                                    <DetailItem label="Gender" value={selectedStudent.gender} />
                                    <DetailItem label="DOB" value={selectedStudent.dob ? new Date(selectedStudent.dob).toLocaleDateString() : "N/A"} />
                                    <DetailItem label="Blood Group" value={selectedStudent.bloodGroup} />
                                    <DetailItem label="Nationality" value={selectedStudent.nationality} />
                                    <DetailItem label="Category" value={selectedStudent.category} />
                                    <DetailItem label="Aadhaar" value={selectedStudent.aadhaarNumber} />
                                </div>
                            </section>

                            {/* Contact Information */}
                            <section className="space-y-4">
                                <h5 className="flex items-center gap-2 text-sm font-black text-emerald-600 uppercase tracking-widest mb-4">
                                    <Mail size={16} /> Contact Info
                                </h5>
                                <div className="space-y-3">
                                    <DetailItem label="Personal Email" value={selectedStudent.contactInfo?.personalEmail} full />
                                    <DetailItem label="Mobile" value={selectedStudent.contactInfo?.mobileNumber} full />
                                    <DetailItem label="Permanent Address" value={selectedStudent.contactInfo?.permanentAddress} full />
                                    <div className="grid grid-cols-3 gap-2">
                                        <DetailItem label="City" value={selectedStudent.contactInfo?.city} />
                                        <DetailItem label="State" value={selectedStudent.contactInfo?.state} />
                                        <DetailItem label="Pincode" value={selectedStudent.contactInfo?.pinCode} />
                                    </div>
                                </div>
                            </section>

                            {/* Family Details */}
                            <section className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800 md:border-t-0">
                                <h5 className="flex items-center gap-2 text-sm font-black text-blue-600 uppercase tracking-widest mb-4">
                                    <Users size={16} /> Family Details
                                </h5>
                                <div className="grid grid-cols-2 gap-4">
                                    <DetailItem label="Father's Name" value={selectedStudent.familyDetails?.fatherName} />
                                    <DetailItem label="Father's Occupation" value={selectedStudent.familyDetails?.fatherOccupation} />
                                    <div className="col-span-2">
                                        <DetailItem label="Father's Contact" value={selectedStudent.familyDetails?.fatherContact} full />
                                    </div>
                                    
                                    <DetailItem label="Mother's Name" value={selectedStudent.familyDetails?.motherName} />
                                    <DetailItem label="Mother's Occupation" value={selectedStudent.familyDetails?.motherOccupation} />
                                    <div className="col-span-2">
                                        <DetailItem label="Mother's Contact" value={selectedStudent.familyDetails?.motherContact} full />
                                    </div>
                                </div>
                            </section>

                            {/* Bank Details */}
                            <section className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800 md:border-t-0">
                                <h5 className="flex items-center gap-2 text-sm font-black text-amber-600 uppercase tracking-widest mb-4">
                                    <CreditCard size={16} /> Bank Details
                                </h5>
                                <div className="space-y-3">
                                    <DetailItem label="Account Holder" value={selectedStudent.bankDetails?.accountHolderName} full />
                                    <DetailItem label="Bank Name" value={selectedStudent.bankDetails?.bankName} full />
                                    <DetailItem label="Account Number" value={selectedStudent.bankDetails?.accountNumber} full />
                                    <div className="grid grid-cols-2 gap-3">
                                        <DetailItem label="IFSC Code" value={selectedStudent.bankDetails?.ifscCode} />
                                        <DetailItem label="Branch" value={selectedStudent.bankDetails?.branch} />
                                    </div>
                                </div>
                            </section>
                        </div>

                        {/* Full Width Section: Documents */}
                        {selectedStudent.documents && (
                            <section className="pt-6 border-t border-slate-100 dark:border-slate-800">
                                <h5 className="flex items-center gap-2 text-sm font-black text-purple-600 uppercase tracking-widest mb-4">
                                    <Award size={16} /> Submitted Documents
                                </h5>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {Object.entries(selectedStudent.documents).map(([key, value]) => (
                                        value && (
                                            <a key={key} href={value} target="_blank" rel="noreferrer" className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-indigo-200 transition-colors">
                                                <Award className="text-indigo-500 mb-1" size={20} />
                                                <span className="text-[9px] font-bold uppercase text-slate-500 text-center">{key.replace(/([A-Z])/g, ' $1')}</span>
                                            </a>
                                        )
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>
                )}
            </AdminModal>

            {/* Delete Confirmation Modal */}
            <AdminModal 
                isOpen={isDeleteModalOpen} 
                onClose={() => setIsDeleteModalOpen(false)} 
                title="Confirm Deletion"
                isDarkMode={isDarkMode}
            >
                <div className="text-center space-y-4 py-4">
                    <div className="w-16 h-16 bg-rose-50 dark:bg-rose-500/10 rounded-full flex items-center justify-center mx-auto text-rose-500">
                        <Trash2 size={32} />
                    </div>
                    <div className="space-y-1">
                        <h3 className="text-lg font-bold dark:text-white">Delete Student Account?</h3>
                        <p className="text-sm text-slate-500">
                            This action will permanently delete <span className="font-bold text-slate-900 dark:text-white">{studentToDelete?.fullName?.firstName}'s</span> profile and login credentials. This cannot be undone.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 pt-4">
                        <button 
                            onClick={() => setIsDeleteModalOpen(false)}
                            className="flex-1 px-4 py-2 rounded-xl font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleDelete}
                            className="flex-1 px-4 py-2 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-700 transition-shadow shadow-lg shadow-rose-600/20"
                        >
                            Delete Forever
                        </button>
                    </div>
                </div>
            </AdminModal>
        </div>
    );
};

const DetailItem = ({ label, value, full = false }) => (
    <div className={full ? "w-full" : ""}>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{label}</p>
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate" title={value}>
            {value || "Not provided"}
        </p>
    </div>
);

export default StudentManagement;

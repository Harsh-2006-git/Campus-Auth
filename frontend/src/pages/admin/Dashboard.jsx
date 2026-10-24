import React, { useState, useEffect } from 'react';
import { Users, UserCheck, GraduationCap, Calendar, TrendingUp, Loader, ArrowRight, Activity, ShieldCheck, Briefcase, MessageSquare, UserCog, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';

const Dashboard = () => {
    const { isDarkMode } = useTheme();
    const [stats, setStats] = useState({
        totalStudents: 0,
        pendingApps: 0,
        approvedApps: 0,
        totalApps: 0
    });
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const fetchStats = async () => {
        try {
            const token = localStorage.getItem("token");
            
            // 1. Fetch Student Count
            const studentRes = await fetch("http://localhost:3031/api/student/admin/all?limit=1", {
                headers: { Authorization: `Bearer ${token}` }
            });
            const studentData = await studentRes.json();
            
            // 2. Fetch ALL Apps (Admin Endpoint)
            const appsRes = await fetch("http://localhost:3031/api/apps/admin/all", {
              headers: { Authorization: `Bearer ${token}` }
            });
            const appsData = await appsRes.json();
            
            if (studentData.success && appsData.success) {
                const allApps = appsData.apps || [];
                setStats({
                    totalStudents: studentData.totalStudents || 0,
                    pendingApps: allApps.filter(a => a.status === 'pending').length,
                    approvedApps: allApps.filter(a => a.status === 'approved').length,
                    totalApps: allApps.length
                });
            }
        } catch (error) {
            console.error("Dashboard stats fetch error:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    const statCards = [
        { label: 'Total Students', value: stats.totalStudents, icon: GraduationCap, color: 'text-emerald-600', bg: 'bg-emerald-50', path: '/admin/students' },
        { label: 'Pending Apps', value: stats.pendingApps, icon: ShieldCheck, color: 'text-amber-600', bg: 'bg-amber-50', path: '/admin/apps' },
        { label: 'Approved Apps', value: stats.approvedApps, icon: CheckCircle, color: 'text-indigo-600', bg: 'bg-indigo-50', path: '/admin/apps' },
        { label: 'Total Apps', value: stats.totalApps, icon: Briefcase, color: 'text-slate-600', bg: 'bg-slate-50', path: '/admin/apps' },
    ];

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-6">
                <div className="relative">
                    <div className="w-16 h-16 border-4 border-indigo-50 rounded-full animate-ping"></div>
                    <Loader className={`w-16 h-16 animate-spin absolute top-0 left-0 ${isDarkMode ? "text-indigo-400" : "text-indigo-500"}`} />
                </div>
                <p className={`${isDarkMode ? "text-slate-400" : "text-slate-500"} font-medium`}>Loading Dashboard...</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in pb-4">
            <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6 ${isDarkMode ? "border-slate-800" : "border-slate-100"}`}>
                <div>
                    <h2 className={`text-2xl lg:text-3xl font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>Dashboard</h2>
                    <p className={`${isDarkMode ? "text-slate-400" : "text-gray-500"} text-sm mt-1`}>Overview of CampusAuth system activity.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
                {statCards.map((stat, index) => (
                    <button
                        key={index}
                        onClick={() => navigate(stat.path)}
                        className={`p-5 rounded-xl border transition-all text-left flex flex-col gap-4 group relative overflow-hidden shadow-sm ${
                            isDarkMode ? "bg-slate-900 border-slate-800 hover:border-indigo-500/50" : "bg-white border-slate-100 hover:border-indigo-100 hover:shadow-lg"
                        }`}
                    >
                        <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-lg flex items-center justify-center transition-transform group-hover:scale-110 shadow-sm`}>
                            <stat.icon className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className={`text-2xl font-bold leading-tight ${isDarkMode ? "text-white" : "text-slate-900"}`}>{stat.value}</h3>
                            <p className={`text-[10px] font-black uppercase tracking-wider mt-1 ${isDarkMode ? "text-slate-500" : "text-gray-400"}`}>{stat.label}</p>
                        </div>
                    </button>
                ))}
            </div>

            <div className={`w-full p-8 rounded-xl border shadow-sm transition-colors ${
                isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100"
            }`}>
                <div className="flex items-center justify-between mb-6">
                    <h4 className={`font-bold text-xl flex items-center gap-2 ${isDarkMode ? "text-white" : "text-slate-800"}`}>
                        <Activity className="w-5 h-5 text-indigo-500" /> Quick Actions
                    </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    <QuickActionCard 
                        title="Student Management" 
                        desc="View and manage student profiles." 
                        icon={GraduationCap} 
                        color="text-emerald-500" 
                        isDarkMode={isDarkMode}
                        onClick={() => navigate('/admin/students')} 
                    />
                    <QuickActionCard 
                        title="Pending Requests" 
                        desc="Review new registrations." 
                        icon={ShieldCheck} 
                        color="text-amber-500" 
                        isDarkMode={isDarkMode}
                        onClick={() => navigate('/admin/pending')} 
                    />
                    <QuickActionCard 
                        title="Faculty Access" 
                        desc="Manage administrative roles." 
                        icon={UserCog} 
                        color="text-purple-500" 
                        isDarkMode={isDarkMode}
                        onClick={() => navigate('/admin/faculty')} 
                    />
                </div>
            </div>
        </div>
    );
};

function QuickActionCard({ title, desc, icon: Icon, color, onClick, isDarkMode }) {
    return (
        <button onClick={onClick} className={`p-5 border rounded-xl transition-all text-left flex flex-col gap-3 group ${
            isDarkMode ? "bg-slate-800 border-slate-700 hover:bg-slate-700 hover:border-indigo-500/50" : "bg-gray-50 border-gray-100 hover:bg-white hover:border-indigo-200 hover:shadow-md"
        }`}>
            <div className="flex items-center justify-between">
                <Icon className={`w-8 h-8 ${color}`} />
                <ArrowRight className={`w-4 h-4 transition-colors ${isDarkMode ? "text-slate-600 group-hover:text-indigo-400" : "text-gray-300 group-hover:text-indigo-500"}`} />
            </div>
            <div>
                <h5 className={`font-bold ${isDarkMode ? "text-white" : "text-slate-900"}`}>{title}</h5>
                <p className={`text-xs leading-relaxed mt-1 ${isDarkMode ? "text-slate-400" : "text-gray-500"}`}>{desc}</p>
            </div>
        </button>
    );
}

export default Dashboard;

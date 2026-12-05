import React, { useState, useEffect, useRef } from "react";
import { Outlet, useNavigate, useLocation, Link } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import {
    Menu,
    X,
    LogOut,
    Users,
    Upload,
    Calendar,
    TrendingUp,
    Bell,
    LayoutDashboard,
    UserCheck,
    GraduationCap,
    Home,
    ChevronRight,
    Briefcase,
    Handshake,
    FileText,
    Trash2,
    Pencil,
    UserCog,
    Mail,
    ChevronDown,
    Globe,
    Info,
    MessageSquare,
    Activity,
    ListChecks,
    ShieldCheck,
    Wifi,
    Router,
    Sliders
} from "lucide-react";
import Footer from "../../components/Footer";
import mitsLogo from "../../assets/mits-logo.png";

const BASE_URL = "http://localhost:3031";

const AdminLayout = () => {
    const { isDarkMode } = useTheme();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    // Force Light Mode for Admin Dashboard as per alumni reference
    useEffect(() => {
        const html = document.documentElement;
        const wasDark = html.classList.contains("dark");
        html.classList.remove("dark");
        return () => {
            if (wasDark) html.classList.add("dark");
        };
    }, []);

    const [showNotifications, setShowNotifications] = useState(false);
    const [isRightNavOpen, setIsRightNavOpen] = useState(false);
    const [expandedMobileCategory, setExpandedMobileCategory] = useState(null);

    const [showAlumniDropdown, setShowAlumniDropdown] = useState(false);
    const [showEventsDropdown, setShowEventsDropdown] = useState(false);

    const alumniDropdownRef = useRef(null);
    const eventsDropdownRef = useRef(null);

    const handleDropdownItemClick = (path) => {
        navigate(path);
        setShowAlumniDropdown(false);
        setShowEventsDropdown(false);
        setIsRightNavOpen(false);
    };

    const getAuthData = () => {
        const userData = localStorage.getItem("user");
        return userData ? JSON.parse(userData) : null;
    };

    const auth = getAuthData();
    const userRole = auth?.role || "admin";

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 1024);
            setIsSidebarOpen(window.innerWidth >= 1024);
        };
        handleResize();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const navItems = [
        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/admin" },
        { id: "students", label: "Student Management", icon: GraduationCap, path: "/admin/students" },
        { id: "apps", label: "App Approvals", icon: ShieldCheck, path: "/admin/apps" },
        { id: "form", label: "Form Builder", icon: ListChecks, path: "/admin/form" },
        { id: "wifi", label: "Wi-Fi Overview", icon: Wifi, path: "/admin/wifi" },
        { id: "wifi-students", label: "Wi-Fi Accounts", icon: Users, path: "/admin/wifi-students" },
        { id: "wifi-sessions", label: "Wi-Fi Sessions", icon: Router, path: "/admin/wifi-sessions" },
        { id: "wifi-logs", label: "Wi-Fi Auth Logs", icon: Activity, path: "/admin/wifi-logs" },
        { id: "wifi-settings", label: "Wi-Fi Settings", icon: Sliders, path: "/admin/wifi-settings" },
    ];

    return (
        <div className={`min-h-screen flex flex-col transition-colors duration-300 ${isDarkMode ? "bg-slate-950" : "bg-slate-50"}`}>
            {/* Header */}
            <header className={`h-16 border-b fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 lg:px-8 shadow-sm ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
                <div className="flex items-center gap-2 sm:gap-4 flex-none">
                    <button
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        className={`p-2 rounded-lg transition-all flex items-center justify-center w-10 h-10 ${isDarkMode ? "text-slate-300 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"}`}
                    >
                        <Menu className="w-6 h-6" />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm border border-slate-100 p-1">
                            <img src={mitsLogo} alt="MITS" className="w-full h-full object-contain" />
                        </div>
                        <div className="hidden sm:block">
                            <h1 className={`text-lg font-bold ${isDarkMode ? "text-white" : "text-slate-800"}`}>CampusAuth</h1>
                            <p className={`text-xs font-medium ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Admin Control Panel</p>
                        </div>
                    </div>
                </div>

                <div className="hidden lg:flex items-center gap-1.5 2xl:gap-3">
                    <Link to="/" className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all ${isDarkMode ? "text-slate-300 hover:bg-slate-800 hover:text-white" : "text-slate-600 hover:bg-slate-100 hover:text-indigo-600"}`}>
                        Home
                    </Link>
                    {/* Add more site navigation links if needed */}
                </div>

                <div className="flex items-center gap-2 sm:gap-4">
                    <button onClick={() => setShowNotifications(!showNotifications)} className={`p-2 rounded-lg transition relative ${isDarkMode ? "text-slate-300 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"}`}>
                        <Bell className="w-5 h-5" />
                    </button>

                    <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition font-medium text-sm">
                        <LogOut className="w-4 h-4" />
                        <span className="hidden sm:inline">Logout</span>
                    </button>
                </div>
            </header>

            <div className={`flex-1 flex flex-col pt-16 min-h-screen relative ${isDarkMode ? "bg-slate-950" : "bg-slate-50"}`}>
                <div className="flex flex-1">
                    {/* Sidebar */}
                    <aside className={`fixed lg:sticky top-16 left-0 z-40 h-[calc(100vh-64px)] transition-all duration-300 ease-in-out ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"} ${isMobile ? "w-72 shadow-2xl" : isSidebarOpen ? "w-72 border-r" : "w-0 overflow-hidden"} ${isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
                        <div className="h-full flex flex-col">
                            <nav className="overflow-y-auto space-y-1 px-4 pt-4">
                                {navItems.map((item) => {
                                    const isActive = location.pathname === item.path;
                                    return (
                                        <button
                                            key={item.id}
                                            onClick={() => {
                                                navigate(item.path);
                                                if (isMobile) setIsSidebarOpen(false);
                                            }}
                                            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all group ${isActive
                                                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                                                : isDarkMode
                                                    ? "text-slate-400 hover:bg-slate-800 hover:text-white"
                                                    : "text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                                                }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <item.icon className={`w-5 h-5 ${isActive ? "text-white" : "group-hover:text-indigo-600"}`} />
                                                <span className="font-semibold text-sm">{item.label}</span>
                                            </div>
                                            {isActive && <ChevronRight className="w-4 h-4" />}
                                        </button>
                                    );
                                })}
                            </nav>

                            <div className={`mt-auto mb-8 mx-4 p-4 rounded-2xl border transition-colors ${isDarkMode ? "bg-slate-800/50 border-slate-700" : "bg-slate-50 border-slate-100"}`}>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center p-1 border border-slate-200 shadow-sm overflow-hidden">
                                        <img src={auth?.picture || "https://cdn-icons-png.flaticon.com/512/3135/3135715.png"} alt="Admin" className="w-full h-full object-contain" />
                                    </div>
                                    <div className="overflow-hidden">
                                        <p className={`text-sm font-bold truncate ${isDarkMode ? "text-white" : "text-slate-800"}`}>{auth?.name || "Admin User"}</p>
                                        <p className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? "text-indigo-400" : "text-indigo-600"}`}>
                                            Super Admin
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* Dynamic Content */}
                    <main className="flex-1 w-full min-w-0">
                        <div className="p-4 lg:p-6 xl:p-8 2xl:p-10">
                            <Outlet />
                        </div>
                    </main>
                </div>
                <Footer />
            </div>
        </div>
    );
};

export default AdminLayout;

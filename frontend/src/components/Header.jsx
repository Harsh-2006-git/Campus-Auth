import { useState, useEffect, useRef } from "react";
import {
  User,
  LogOut,
  Menu,
  X,
  Activity,
  ChevronDown,
  Bell,
  Home,
  Building2,
  Utensils,
  LayoutDashboard,
  Terminal
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import mitsLogo from "../assets/mits-logo.png";
import "./Header.css";

export default function Header() {
  const { isDarkMode } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showManagementDropdown, setShowManagementDropdown] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  
  const [auth, setAuth] = useState(null);
  const profileDropdownRef = useRef(null);
  const managementDropdownRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const storedAuth = localStorage.getItem("user");
    if (storedAuth) {
      setAuth(JSON.parse(storedAuth));
    }
    
    const handleAuthChange = () => {
      const updatedAuth = localStorage.getItem("user");
      setAuth(updatedAuth ? JSON.parse(updatedAuth) : null);
    };
    
    window.addEventListener("auth-change", handleAuthChange);
    return () => window.removeEventListener("auth-change", handleAuthChange);
  }, []);

  const handleLogout = async () => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        await fetch("http://localhost:3031/api/auth/passkey/revoke", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Proceed with client logout even if revoke call fails
      }
    }
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("passkey");
    localStorage.removeItem("temp_user");
    localStorage.removeItem("temp_token");
    setAuth(null);
    window.dispatchEvent(new Event("auth-change"));
    navigate("/login");
  };

  const navItems = [
    { label: "Home", path: "/", icon: <Home size={18} /> },
    { label: "Developer Portal", path: "/developer", icon: <Terminal size={18} /> },
  ];

  const managementOptions = [
    { label: "App Approval", path: "/management/apps" },
    { label: "Security Logs", path: "/management/security" },
    { label: "Client Keys", path: "/management/keys" },
    { label: "System Status", path: "/management/status" },
  ];

  const handleNavClick = (path) => {
    navigate(path);
    setIsMenuOpen(false);
    setShowManagementDropdown(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
      if (managementDropdownRef.current && !managementDropdownRef.current.contains(event.target)) {
        setShowManagementDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 w-full h-16 transition-all duration-300 border-b-2 bg-white border-indigo-500/10 shadow-sm`}
      >
        <div className="max-w-[1536px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          
          {/* Logo Section */}
          <div 
            onClick={() => handleNavClick("/")}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="relative">
              <img 
                src={mitsLogo} 
                alt="MITS Logo" 
                className="w-11 h-11 object-contain"
              />
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl font-bold tracking-tight text-gray-900 leading-none">
                Campus<span className="text-indigo-600">Auth</span>
              </h1>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-500 mt-0.5">
                Centralized Identity
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.path}
                onClick={() => handleNavClick(item.path)}
                className={`px-3.5 py-2 rounded-lg text-[15px] font-medium transition-all ${
                  location.pathname === item.path
                    ? "bg-indigo-50 text-indigo-600"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            {auth ? (
              <div className="relative" ref={profileDropdownRef}>
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 p-1 pr-3 rounded-lg border border-gray-100 bg-white hover:border-indigo-500/30 transition-all shadow-sm"
                >
                  <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center bg-indigo-600 text-white font-bold text-sm shadow-sm">
                    {auth.picture ? (
                      <img src={auth.picture} alt={auth.name} className="w-full h-full object-cover" />
                    ) : (
                      auth.name?.[0].toUpperCase() || "U"
                    )}
                  </div>
                  <span className="hidden lg:block text-sm font-bold text-gray-900">
                    {auth.name}
                  </span>
                </button>

                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-gray-100 bg-white shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-4 border-b border-indigo-50 bg-indigo-50/30">
                      <p className="text-sm font-bold text-gray-900">{auth.name}</p>
                      {auth.enrollmentNumber && (
                        <p className="text-[11px] font-mono font-semibold text-gray-500 mt-0.5">{auth.enrollmentNumber}</p>
                      )}
                      <p className="text-[11px] text-indigo-600 font-medium mt-0.5 truncate">{auth.email}</p>
                    </div>
                      <div className="p-1.5">
                        {auth.role === 'admin' && (
                          <button 
                            onClick={() => handleNavClick("/admin")}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-indigo-600 hover:bg-indigo-50 transition-colors"
                          >
                            <LayoutDashboard size={16} /> Admin Dashboard
                          </button>
                        )}
                        <button 
                          onClick={() => handleNavClick("/profile")}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                        >
                          <User size={16} /> My Profile
                        </button>
                      <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                        <Bell size={16} /> Notifications
                      </button>
                      <div className="h-px bg-gray-50 my-1" />
                      <button 
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <LogOut size={16} /> Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => navigate("/login")}
                className="flex items-center gap-2.5 px-5 py-2 rounded-lg font-medium text-[15px] bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:shadow-md transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span>Sign in with Google</span>
              </button>
            )}

            {/* Mobile Toggle */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="fixed inset-0 top-16 z-40 bg-white md:hidden animate-in slide-in-from-right duration-300">
            <nav className="p-6 flex flex-col gap-3">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => handleNavClick(item.path)}
                  className={`flex items-center gap-4 p-4 rounded-2xl text-lg font-bold transition-all ${
                    location.pathname === item.path
                      ? "bg-indigo-50 text-indigo-600"
                      : "text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {item.icon} {item.label}
                </button>
              ))}
              {!auth && (
                <button
                  onClick={() => navigate("/login")}
                  className="mt-6 flex items-center justify-center gap-3 bg-indigo-600 text-white p-5 rounded-2xl font-bold shadow-lg shadow-indigo-600/20"
                >
                   <svg className="w-6 h-6" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path fill="white" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  </svg>
                  Sign in with Google
                </button>
              )}
            </nav>
          </div>
        )}
      </header>
      <div className="h-16" /> {/* Spacer */}
    </>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  Terminal,
  Wifi,
  Home,
  HelpCircle,
  Mail,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import mitsLogo from '../assets/mits-logo.png';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [auth, setAuth] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const profileDropdownRef = useRef(null);

  useEffect(() => {
    const handleAuthChange = () => {
      const updatedAuth = localStorage.getItem('user');
      setAuth(updatedAuth ? JSON.parse(updatedAuth) : null);
    };

    window.addEventListener('auth-change', handleAuthChange);
    return () => window.removeEventListener('auth-change', handleAuthChange);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Track active section when on landing page
  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection('');
      return;
    }

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const contactEl = document.getElementById('contact');
      const helpEl = document.getElementById('how-it-works');
      const wifiEl = document.getElementById('wifi-portal');

      if (contactEl && scrollY + window.innerHeight >= document.documentElement.scrollHeight - 120) {
        setActiveSection('contact');
      } else if (wifiEl && scrollY >= wifiEl.offsetTop - 160) {
        setActiveSection('wifi-portal');
      } else if (helpEl && scrollY >= helpEl.offsetTop - 160) {
        setActiveSection('how-it-works');
      } else {
        setActiveSection('home');
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  const handleLogout = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        await fetch('http://localhost:3031/api/auth/passkey/revoke', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Proceed with client logout even if revoke call fails
      }
    }
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('passkey');
    localStorage.removeItem('temp_user');
    localStorage.removeItem('temp_token');
    setAuth(null);
    setShowProfileMenu(false);
    window.dispatchEvent(new Event('auth-change'));
    navigate('/login');
  };

  const scrollToSection = (sectionId) => {
    setIsMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        if (sectionId === 'home') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 120);
      return;
    }

    if (sectionId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setActiveSection('home');
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      setActiveSection(sectionId);
    }
  };

  const handleWifiPortalClick = () => {
    setIsMenuOpen(false);
    if (auth?.role === 'student') {
      navigate('/profile');
      return;
    }
    scrollToSection('wifi-portal');
  };

  const navItems = [
    { id: 'home', label: 'Home', icon: Home, onClick: () => scrollToSection('home') },
    { id: 'wifi-portal', label: 'Wi-Fi Portal', icon: Wifi, onClick: handleWifiPortalClick },
    { id: 'how-it-works', label: 'Help', icon: HelpCircle, onClick: () => scrollToSection('how-it-works') },
    { id: 'contact', label: 'Contact', icon: Mail, onClick: () => scrollToSection('contact') },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-[#E9E5F5] shadow-[0_2px_16px_-4px_rgba(16,27,73,0.06)]">
      <div className="max-w-7xl mx-auto h-16 sm:h-[70px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Left: MITS Logo & CampusAuth Brand */}
        <button
          type="button"
          onClick={() => scrollToSection('home')}
          className="flex items-center gap-3 text-left group shrink-0"
        >
          <img
            src={mitsLogo}
            alt="MITS Gwalior Logo"
            className="w-10 h-10 sm:w-11 sm:h-11 object-contain"
          />
          <div className="flex flex-col">
            <span className="text-lg sm:text-xl font-bold tracking-tight text-[#111827] leading-none">
              Campus<span className="text-[#6938EF]">Auth</span>
            </span>
            <span className="text-[10px] sm:text-[11px] font-semibold text-[#64748B] tracking-wide mt-1">
              MITS | Centralized Identity
            </span>
          </div>
        </button>

        {/* Center Navigation */}
        <nav className="hidden md:flex items-center gap-1.5">
          {navItems.map((item) => {
            const isActive =
              (location.pathname === '/' && activeSection === item.id) ||
              (item.id === 'wifi-portal' && location.pathname === '/profile');

            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-[#F5F1FF] text-[#6938EF] font-semibold'
                    : 'text-[#64748B] hover:text-[#111827] hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Student Login / User Menu + Mobile Toggle */}
        <div className="flex items-center gap-2.5">
          {auth ? (
            <div className="relative" ref={profileDropdownRef}>
              <button
                type="button"
                onClick={() => setShowProfileMenu((prev) => !prev)}
                className="flex items-center gap-2.5 p-1 pr-3 rounded-xl border border-[#E9E5F5] bg-white hover:border-[#6938EF]/40 transition-all shadow-sm"
              >
                <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center bg-[#6938EF] text-white font-bold text-sm">
                  {auth.picture ? (
                    <img src={auth.picture} alt={auth.name} className="w-full h-full object-cover" />
                  ) : (
                    auth.name?.[0]?.toUpperCase() || 'U'
                  )}
                </div>
                <span className="hidden sm:block text-sm font-semibold text-[#111827] max-w-[140px] truncate">
                  {auth.name}
                </span>
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#E9E5F5] bg-white shadow-xl overflow-hidden z-50">
                  <div className="p-4 border-b border-[#E9E5F5] bg-[#F5F1FF]/60">
                    <p className="text-sm font-bold text-[#111827]">{auth.name}</p>
                    {auth.enrollmentNumber && (
                      <p className="text-[11px] font-mono font-semibold text-[#64748B] mt-0.5">
                        {auth.enrollmentNumber}
                      </p>
                    )}
                    <p className="text-[11px] text-[#6938EF] font-medium mt-0.5 truncate">
                      {auth.email}
                    </p>
                  </div>
                  <div className="p-1.5">
                    {auth.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileMenu(false);
                          navigate('/admin');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#6938EF] hover:bg-[#F5F1FF] transition-colors"
                      >
                        <LayoutDashboard size={16} /> Admin Dashboard
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigate('/profile');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#111827] hover:bg-[#F5F1FF] hover:text-[#6938EF] transition-colors"
                    >
                      <User size={16} /> My Profile & Wi-Fi
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigate('/developer');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#64748B] hover:bg-[#F5F1FF] hover:text-[#6938EF] transition-colors"
                    >
                      <Terminal size={16} /> Developer Portal
                    </button>
                    <div className="h-px bg-[#E9E5F5] my-1" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-white text-[#111827] border border-[#E9E5F5] hover:border-[#6938EF]/40 hover:bg-[#F5F1FF] hover:text-[#6938EF] shadow-sm transition-all duration-200"
            >
              <User className="w-4 h-4 text-[#6938EF]" />
              <span>Student Login</span>
            </button>
          )}

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-[#64748B] hover:text-[#111827] hover:bg-[#F5F1FF] transition-colors"
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-t border-[#E9E5F5] px-4 py-4 shadow-lg">
          <nav className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === '/' && activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#F5F1FF] text-[#6938EF]'
                      : 'text-[#64748B] hover:bg-slate-50 hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {!auth && (
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  navigate('/login');
                }}
                className="mt-2 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold bg-[#6938EF] text-white shadow-md shadow-[#6938EF]/20 hover:bg-[#5B2EDB] transition-colors"
              >
                <User className="w-4 h-4" />
                <span>Student Login</span>
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye, EyeOff, User, Mail, Lock, Phone, ArrowRight,
  Shield, Building, GraduationCap, CheckCircle2, X,
  AlertCircle, Clock, Globe, Settings, Link
} from "lucide-react";
import mitsLogo from "../assets/mits-logo.png";
import harshImage from "../assets/harsh.png";
import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";
import { useTheme } from "../context/ThemeContext";

export default function HMSAuth() {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [logoSrc, setLogoSrc] = useState(mitsLogo);
  const [isGoogleReady, setIsGoogleReady] = useState(typeof window !== "undefined" && !!window.google);

  useEffect(() => {
    if (isGoogleReady) return;
    const interval = setInterval(() => {
      if (typeof window !== "undefined" && window.google) {
        setIsGoogleReady(true);
        clearInterval(interval);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [isGoogleReady]);

  useEffect(() => {
    // Process logo to remove white circle background dynamically
    const img = new Image();
    img.src = mitsLogo;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      const center = img.width / 2;
      
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i+1];
        const b = data[i+2];
        const a = data[i+3];
        
        if (a > 0) {
          const pixelIndex = i / 4;
          const x = pixelIndex % img.width;
          const y = Math.floor(pixelIndex / img.width);
          
          const dx = x - center;
          const dy = y - center;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          // Detect white background pixels outside the actual seal and banner
          if (r > 240 && g > 240 && b > 240) {
            let makeTransparent = false;
            if (y < 138) {
              if (dist > 80) makeTransparent = true;
            } else {
              if (x < 15 || x > 185 || dist > 98) makeTransparent = true;
            }
            
            if (makeTransparent) {
              data[i+3] = 0; // transparent
            }
          }
        }
      }
      
      ctx.putImageData(imgData, 0, 0);
      setLogoSrc(canvas.toDataURL());
    };
  }, []);

  const handleLoginSuccess = async (credentialResponse) => {
    setLoading(true);
    setError("");
    try {
      const { credential } = credentialResponse;
      const response = await axios.post("http://localhost:3031/api/auth/google", {
        credential
      });

      if (response.data.success) {
        const user = response.data.result;
        const token = response.data.token;
        
        if (user.role === 'student' && !user.isProfileComplete) {
          localStorage.setItem("temp_user", JSON.stringify(user));
          localStorage.setItem("temp_token", token);
          setSuccess("Successfully authenticated! Redirecting to onboarding...");
          setTimeout(() => navigate("/onboarding"), 1000);
        } else {
          localStorage.removeItem("temp_user");
          localStorage.removeItem("temp_token");
          localStorage.setItem("user", JSON.stringify(user));
          localStorage.setItem("token", token);
          if (response.data.passkey) {
            localStorage.setItem("passkey", response.data.passkey);
          }
          if (response.data.wifiCredentials?.wifiPassword) {
            sessionStorage.setItem("wifi_initial_password", response.data.wifiCredentials.wifiPassword);
          }
          window.dispatchEvent(new Event("auth-change"));
          setSuccess("Successfully authenticated! Authorized passkey issued.");
          setTimeout(() => navigate(user.role === 'student' ? "/profile" : "/"), 1000);
        }
      } else {
        setError(response.data.message || "Authentication failed");
      }
    } catch (err) {
      console.error("Auth Error:", err);
      setError(err.response?.data?.message || "Something went wrong during login");
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: Lock, title: "Unified Student Identity", desc: "One secure digital identity for every student across all campus systems", iconClass: "feature-icon-blue", textColor: "#6366f1" },
    { icon: Shield, title: "Secure Data Access", desc: "Controlled, encrypted sharing of student data with approved applications only", iconClass: "feature-icon-purple", textColor: "#8b5cf6" },
    { icon: Settings, title: "Admin Governance", desc: "Centralized control to manage students, approve apps, and monitor activity", iconClass: "feature-icon-emerald", textColor: "#10b981" },
    { icon: Link, title: "Seamless Integration", desc: "Connect library, hostel, and other systems through secure APIs", iconClass: "feature-icon-blue", textColor: "#3b82f6" },
  ];

  return (
    <div className={`h-screen lg:h-screen flex flex-col lg:flex-row overflow-hidden ${
      isDarkMode ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Left Column: Visual/Promo Panel */}
      <div className="lg:w-[55%] relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 flex flex-col justify-between p-6 lg:p-12 shrink-0 h-1/2 lg:h-full">
        
        {/* Glow and Grid Patterns */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_30%,rgba(99,102,241,0.15),transparent_60%)]"></div>
          <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_80%_80%,rgba(139,92,246,0.15),transparent_60%)]"></div>
        </div>
        
        {/* Top Branding Section */}
        <div className="relative z-10 flex items-center gap-4">
          <img src={logoSrc} alt="MITS Gwalior Logo" className="w-16 h-16 object-contain shrink-0" />
          <div>
            <h1 className="text-3xl font-black tracking-tight text-white uppercase leading-none">
              Campus<span className="text-indigo-400">Auth</span>
            </h1>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-indigo-300 mt-1.5">
              Centralized Authentication
            </p>
          </div>
        </div>

        {/* Mid Branding Statement */}
        <div className="relative z-10 my-auto py-2 space-y-8 max-w-2xl animate-fade-in flex flex-col justify-center">
          <div className="space-y-3">
            <span className="inline-block px-4 py-2 rounded-full bg-white/10 text-indigo-300 font-bold text-xs lg:text-sm uppercase tracking-widest border border-white/5">
              Secure Unified Portal
            </span>
            <h2 className="text-4xl xl:text-5xl font-black tracking-tight leading-[1.1] text-white uppercase">
              <span className="block">One login.</span>
              <span className="block bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                Infinite Campus Access.
              </span>
            </h2>
            <p className="text-slate-300 text-sm lg:text-base font-semibold leading-relaxed">
              Authenticate once using your MITS institutional account and gain secure, instant credentials across library, hostel, and all connected department portals.
            </p>
          </div>

          {/* Feature Cards - Well-styled, compact, even, proper layout without large gaps */}
          <div className="grid grid-cols-2 gap-2 mt-8">
            {features.map((item, i) => (
              <div 
                key={i} 
                className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.08] hover:border-white/[0.12] transition-all duration-300 group flex items-start gap-2.5"
              >
                <div 
                  className="p-2 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 shadow-inner mt-0.5"
                  style={{ 
                    color: item.textColor, 
                    backgroundColor: `${item.textColor}1D` // ~11% opacity
                  }}
                >
                  <item.icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-xs lg:text-sm text-white tracking-wide transition-colors duration-300 group-hover:text-indigo-300 leading-tight">
                    {item.title}
                  </h4>
                  <p className="text-[10px] lg:text-xs text-slate-400 font-medium leading-tight mt-1">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Credits: Institution name */}
        <div className="relative z-10 text-xs text-indigo-300 font-semibold border-t border-white/5 pt-3 leading-relaxed">
          Madhav Institute of Technology and Science, Gwalior
        </div>
      </div>

      {/* Right Column: Sign In Form Box */}
      <div className={`flex-1 flex flex-col justify-center items-center p-6 lg:p-12 gap-6 h-1/2 lg:h-full ${
        isDarkMode ? "bg-slate-950" : "bg-slate-50"
      }`}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className={`w-full max-w-md p-6 lg:p-8 rounded-3xl border shadow-xl flex flex-col items-center gap-6 ${
            isDarkMode ? "bg-slate-900/60 border-slate-700 backdrop-blur-xl shadow-indigo-950/20" : "bg-white border-slate-200 shadow-slate-200/50"
          }`}
        >
          {/* Badge */}
          <div className={`px-4 py-1.5 rounded-full flex items-center gap-2 border ${
            isDarkMode ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400" : "bg-indigo-50 border-indigo-100 text-indigo-600"
          }`}>
            <Shield className="w-3.5 h-3.5" />
            <span className="font-bold text-[10px] uppercase tracking-widest">
              Secure Sign In
            </span>
          </div>

          <div className="text-center space-y-1">
            <h2 className={`text-2xl lg:text-3xl font-black tracking-tight ${
              isDarkMode ? "text-white" : "text-slate-900"
            }`}>
              WELCOME BACK
            </h2>
            <p className="text-xs font-semibold text-slate-400">
              Please authenticate using your Google Account
            </p>
          </div>

          {/* Google Button */}
          <div className="w-full flex justify-center py-2 relative">
              <div className={`relative z-10 p-1.5 rounded-full border flex justify-center items-center shadow-inner transition-all duration-300 min-w-[332px] min-h-[52px] ${
                isDarkMode 
                  ? "bg-slate-950/80 border-slate-800/80" 
                  : "bg-indigo-50/50 border-indigo-100"
              }`}>
                {isGoogleReady ? (
                  <GoogleLogin
                    onSuccess={handleLoginSuccess}
                    onError={() => setError("Login Failed. Please try again.")}
                    useOneTap
                    theme="outline"
                    shape="pill"
                    size="large"
                    width="320"
                  />
                ) : (
                  <button
                    disabled
                    className="w-[320px] h-[40px] px-4 rounded-full bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 flex items-center justify-center gap-3 font-bold text-sm cursor-not-allowed border border-slate-200/60 dark:border-slate-800/60 shadow-sm"
                  >
                    <svg className="w-4 h-4 opacity-50 grayscale" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <span>Google Sign In (Offline)</span>
                  </button>
                )}
              </div>
          </div>

          {/* Guide Section */}
          <div className={`w-full rounded-2xl p-3.5 border ${
            isDarkMode ? "bg-slate-950/40 border-slate-800/60" : "bg-slate-50/50 border-slate-100"
          }`}>
            <div className="flex items-center gap-2 mb-2.5">
              <Globe size={13} className="text-indigo-500 dark:text-indigo-400" />
              <h3 className={`text-[10px] font-black uppercase tracking-wider ${
                isDarkMode ? "text-slate-400" : "text-slate-500"
              }`}>
                Institutional Domains
              </h3>
            </div>

            <div className="space-y-2">
              {/* Student Accounts */}
              <div className="flex justify-between items-center gap-3">
                <div className="min-w-0">
                  <h4 className={`font-bold text-[11px] ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>
                    Student Accounts
                  </h4>
                  <p className="text-[9px] text-slate-400 font-semibold truncate">
                    Verified student profile registration.
                  </p>
                </div>
                <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[9px] font-black px-2 py-0.5 rounded-md lowercase tracking-wider border border-blue-500/20 shrink-0">
                  @mitgwl.ac.in
                </span>
              </div>

              {/* Faculty Accounts */}
              <div className="flex justify-between items-center gap-3 border-t border-slate-200/10 pt-2">
                <div className="min-w-0">
                  <h4 className={`font-bold text-[11px] ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>
                    Faculty / Admins
                  </h4>
                  <p className="text-[9px] text-slate-400 font-semibold truncate">
                    Administrative governance roles.
                  </p>
                </div>
                <span className="bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[9px] font-black px-2 py-0.5 rounded-md lowercase tracking-wider border border-purple-500/20 shrink-0">
                  @mitsgwalior.in
                </span>
              </div>
            </div>
          </div>

          {/* Beautiful Divider */}
          <div className="w-full relative flex items-center justify-center my-3">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full h-[1px] bg-slate-300 dark:bg-slate-700"></div>
            </div>
            <div className="relative flex justify-center">
              <span className={`px-3 py-0.5 font-black text-[8px] tracking-[0.25em] uppercase rounded-full border shadow-sm ${
                isDarkMode 
                  ? "bg-slate-900 border-slate-800 text-indigo-400" 
                  : "bg-white border-slate-100/80 text-indigo-600"
              }`}>
                Developer Profile
              </span>
            </div>
          </div>

          {/* Developer Credit Section (Merged) */}
          <div className="w-full flex justify-center">
            <div className="flex items-center gap-4 transition-all duration-300 max-w-sm">
              {/* Left: Image */}
              <div className="relative shrink-0 mt-0.5">
                <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-3xl blur-sm opacity-20 transition-opacity"></div>
                <img 
                  src={harshImage} 
                  alt="Harsh Manmode" 
                  className="w-24 h-24 rounded-3xl object-cover border-2 border-indigo-500/20 shadow-md relative z-10" 
                />
                <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full z-20 animate-pulse"></span>
              </div>

              {/* Right: Content & Links */}
              <div className="flex-1 flex flex-col items-center min-w-0">
                <div className="text-center flex flex-col items-center">
                  <span className="block text-[8px] font-black tracking-widest text-indigo-500 dark:text-indigo-400 uppercase">Developed By</span>
                  <h4 className="font-bold text-base leading-tight mt-0.5 text-slate-900 dark:text-white">Harsh Manmode</h4>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Information Technology, 3rd Year</p>
                </div>
                
                <div className="flex justify-center gap-2 mt-2">
                  <a 
                    href="https://github.com/Harsh-2006-git" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-300 border ${
                      isDarkMode 
                        ? "bg-slate-500/10 border-slate-500/20 text-slate-300 hover:bg-slate-500/20 hover:text-white" 
                        : "bg-slate-500/10 border-slate-500/20 text-slate-600 hover:bg-slate-500/20 hover:text-slate-900"
                    }`}
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" /></svg>
                  </a>
                  <a 
                    href="https://www.linkedin.com/in/harsh-manmode-2a0b91325/" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-300 border ${
                      isDarkMode 
                        ? "bg-blue-500/10 border-blue-500/20 text-blue-400 hover:bg-blue-500/20 hover:text-blue-300" 
                        : "bg-blue-500/10 border-blue-500/20 text-blue-600 hover:bg-blue-500/20 hover:text-blue-700"
                    }`}
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                  </a>
                  <a 
                    href="mailto:harshmanmode79@gmail.com" 
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-300 border ${
                      isDarkMode 
                        ? "bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/20 hover:text-rose-300" 
                        : "bg-rose-500/10 border-rose-500/20 text-rose-600 hover:bg-rose-500/20 hover:text-rose-700"
                    }`}
                  >
                    <Mail size={15} />
                  </a>
                  <a 
                    href="https://harshmanmode.tech/" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-300 border ${
                      isDarkMode 
                        ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 hover:text-indigo-300" 
                        : "bg-indigo-500/10 border-indigo-500/20 text-indigo-600 hover:bg-indigo-500/20 hover:text-indigo-700"
                    }`}
                  >
                    <Globe size={15} />
                  </a>
                  <a 
                    href="tel:+918305721431" 
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-300 border ${
                      isDarkMode 
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-300" 
                        : "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 hover:bg-emerald-500/20 hover:text-emerald-700"
                    }`}
                  >
                    <Phone size={15} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {(error || success) && (
          <motion.div
            initial={{ opacity: 0, x: 50, y: -20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 30 }}
            className={`fixed top-6 right-6 px-6 py-3.5 rounded-2xl flex items-center gap-3 shadow-2xl z-[100] border-2 max-w-sm ${
              error 
                ? (isDarkMode ? "bg-slate-900 border-rose-500 text-rose-400" : "bg-rose-50 border-rose-200 text-rose-800")
                : (isDarkMode ? "bg-slate-900 border-emerald-500 text-emerald-400" : "bg-emerald-50 border-emerald-200 text-emerald-800")
            }`}
          >
            {error ? <AlertCircle className="w-5 h-5 shrink-0" /> : <CheckCircle2 className="w-5 h-5 shrink-0" />}
            <span className="font-bold text-xs tracking-wide">{error || success}</span>
            <button 
              onClick={() => { setError(""); setSuccess(""); }} 
              className={`p-1 rounded-lg transition-colors ${
                error 
                  ? (isDarkMode ? "hover:bg-rose-500/10 text-rose-400" : "hover:bg-rose-100 text-rose-800")
                  : (isDarkMode ? "hover:bg-emerald-500/10 text-emerald-400" : "hover:bg-emerald-100 text-emerald-800")
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
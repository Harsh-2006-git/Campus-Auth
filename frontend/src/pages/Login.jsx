import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion as Motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ShieldCheck,
  Building2,
  GraduationCap,
  CheckCircle2,
  X,
  AlertCircle,
  Loader2,
  Wifi,
  IdCard,
  Lock,
} from "lucide-react";
import mitsLogo from "../assets/mits-logo.png";
import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";

export default function HMSAuth() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [logoSrc, setLogoSrc] = useState(mitsLogo);
  const [isGoogleReady, setIsGoogleReady] = useState(
    typeof window !== "undefined" && !!window.google
  );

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
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        if (a > 0) {
          const pixelIndex = i / 4;
          const x = pixelIndex % img.width;
          const y = Math.floor(pixelIndex / img.width);

          const dx = x - center;
          const dy = y - center;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (r > 240 && g > 240 && b > 240) {
            let makeTransparent = false;
            if (y < 138) {
              if (dist > 80) makeTransparent = true;
            } else {
              if (x < 15 || x > 185 || dist > 98) makeTransparent = true;
            }

            if (makeTransparent) {
              data[i + 3] = 0;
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
        credential,
      });

      if (response.data.success) {
        const user = response.data.result;
        const token = response.data.token;

        if (user.role === "student" && !user.isProfileComplete) {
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
            sessionStorage.setItem(
              "wifi_initial_password",
              response.data.wifiCredentials.wifiPassword
            );
          }
          window.dispatchEvent(new Event("auth-change"));
          setSuccess("Successfully authenticated! Redirecting...");
          setTimeout(() => navigate(user.role === "student" ? "/profile" : "/"), 1000);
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

  const highlights = [
    {
      icon: ShieldCheck,
      title: "Unified Campus SSO",
      desc: "One institutional sign-in for all MITS campus portals.",
      accent: "bg-indigo-100/80 text-indigo-600",
    },
    {
      icon: Wifi,
      title: "Campus Wi-Fi Access",
      desc: "Manage your Wi-Fi password and active device sessions.",
      accent: "bg-sky-100/80 text-sky-600",
    },
    {
      icon: IdCard,
      title: "Verified Student Profile",
      desc: "Keep your enrollment, branch, and details up to date.",
      accent: "bg-violet-100/80 text-violet-600",
    },
    {
      icon: Lock,
      title: "Protected Sign-In",
      desc: "Restricted strictly to verified MITS Google accounts.",
      accent: "bg-emerald-100/80 text-emerald-600",
    },
  ];

  return (
    <div className="min-h-screen lg:h-screen flex flex-col lg:flex-row bg-white text-slate-900 lg:overflow-hidden">
      {/* Left Panel: Light Brand Showcase */}
      <div className="lg:w-[52%] relative overflow-hidden bg-gradient-to-br from-[#EEF2FF] via-[#F5F7FF] to-[#E0E7FF]/70 border-b lg:border-b-0 lg:border-r border-indigo-100 flex flex-col justify-between px-6 py-7 sm:px-10 sm:py-9 lg:px-12 xl:px-16 lg:py-10">
        {/* Soft Decorative Background */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-indigo-200/45 blur-3xl" />
          <div className="absolute bottom-[-10%] right-[-8%] w-96 h-96 rounded-full bg-violet-200/40 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.045]"
            style={{
              backgroundImage: "radial-gradient(#4338ca 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />
        </div>

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white border border-indigo-100/90 p-1.5 flex items-center justify-center shadow-sm shrink-0">
              <img
                src={logoSrc}
                alt="MITS Gwalior Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">
                Campus<span className="text-indigo-600">Auth</span>
              </h1>
              <p className="text-xs font-medium text-slate-500 mt-1">
                MITS Gwalior Identity Portal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </button>
        </div>

        {/* Main Left Content */}
        <div className="relative z-10 my-8 lg:my-auto max-w-xl space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 border border-indigo-200/70 text-indigo-700 text-xs font-semibold shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              Official MITS Campus Portal
            </span>
            <h2 className="text-3xl sm:text-4xl xl:text-[42px] font-bold tracking-tight leading-[1.15] text-slate-900">
              One login for all your{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                MITS campus services.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
              Sign in with your institutional Google account to access your student profile, campus Wi-Fi credentials, and connected college portals.
            </p>
          </div>

          {/* 2x2 Compact Feature Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {highlights.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-white/90 border border-white shadow-[0_4px_20px_-4px_rgba(79,70,229,0.08)] backdrop-blur-sm flex items-start gap-3"
              >
                <div
                  className={`w-9 h-9 rounded-xl ${item.accent} flex items-center justify-center shrink-0 mt-0.5`}
                >
                  <item.icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Left Footer */}
        <div className="relative z-10 pt-4 border-t border-indigo-200/60 flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>Madhav Institute of Technology & Science, Gwalior</span>
          <span className="hidden sm:inline text-indigo-600/80 font-semibold">
            Secure SSO
          </span>
        </div>
      </div>

      {/* Right Panel: Clean Sign-In Workspace */}
      <div className="lg:w-[48%] flex-1 flex flex-col justify-between bg-[#F8FAFC] px-6 py-7 sm:px-10 sm:py-9 lg:px-12 lg:py-10 relative">
        {/* Top Bar on Desktop */}
        <div className="hidden lg:flex items-center justify-end">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-200 text-slate-600 hover:text-indigo-600 shadow-sm transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </button>
        </div>

        {/* Centered Sign-In Card */}
        <div className="my-auto flex items-center justify-center py-4">
          <Motion.div
            initial={{ opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="w-full max-w-[420px] rounded-3xl bg-white border border-slate-200/90 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.08)] p-7 sm:p-9 space-y-6"
          >
            {/* Card Header */}
            <div className="text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 pt-1">
                Welcome back
              </h2>
              <p className="text-sm text-slate-500">
                Sign in using your official MITS Google account
              </p>
            </div>

            {/* Google Sign-In Button Area */}
            <div className="flex justify-center py-1">
              {loading ? (
                <div className="w-full max-w-[336px] h-[44px] rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center gap-2.5 text-sm font-semibold text-indigo-600">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing you in...</span>
                </div>
              ) : isGoogleReady ? (
                <GoogleLogin
                  onSuccess={handleLoginSuccess}
                  onError={() => setError("Login Failed. Please try again.")}
                  useOneTap
                  theme="outline"
                  shape="pill"
                  size="large"
                  width="336"
                />
              ) : (
                <button
                  disabled
                  className="w-full max-w-[336px] h-[44px] px-4 rounded-full bg-slate-50 text-slate-400 border border-slate-200 flex items-center justify-center gap-3 font-semibold text-sm cursor-not-allowed"
                >
                  <svg
                    className="w-4 h-4 opacity-50 grayscale"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Google Sign In (Offline)</span>
                </button>
              )}
            </div>

            {/* Subtle Divider */}
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-200/80" />
              <span className="px-3 bg-white text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                Eligible Accounts
              </span>
              <div className="w-full border-t border-slate-200/80" />
            </div>

            {/* Institutional Email Domains */}
            <div className="rounded-2xl bg-slate-50/90 border border-slate-200/70 divide-y divide-slate-200/70">
              <div className="p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-blue-100/80 text-blue-600 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900">
                      Students
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      Profile & Wi-Fi access
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white text-blue-600 border border-blue-200/70 shadow-sm shrink-0">
                  @mitgwl.ac.in
                </span>
              </div>

              <div className="p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-violet-100/80 text-violet-600 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900">
                      Faculty & Staff
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      Administrative access
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white text-violet-600 border border-violet-200/70 shadow-sm shrink-0">
                  @mitsgwalior.in
                </span>
              </div>
            </div>
          </Motion.div>
        </div>

        {/* Bottom Subtle Note */}
        <div className="text-center text-xs text-slate-400 font-medium">
          Having trouble signing in? Contact the MITS Computer Center.
        </div>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {(error || success) && (
          <Motion.div
            initial={{ opacity: 0, x: 50, y: -20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 30 }}
            className={`fixed top-6 right-6 px-5 py-3.5 rounded-2xl flex items-center gap-3 shadow-2xl z-[100] border max-w-sm ${
              error
                ? "bg-rose-50 border-rose-200 text-rose-800"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            {error ? (
              <AlertCircle className="w-5 h-5 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            )}
            <span className="font-semibold text-xs tracking-wide">
              {error || success}
            </span>
            <button
              onClick={() => {
                setError("");
                setSuccess("");
              }}
              className={`p-1 rounded-lg transition-colors ${
                error
                  ? "hover:bg-rose-100 text-rose-800"
                  : "hover:bg-emerald-100 text-emerald-800"
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
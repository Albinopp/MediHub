import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
  FiActivity,
  FiUser,
  FiLock,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiShield,
  FiPackage,
  FiFileText,
  FiHeart,
  FiPlus,
  FiSun,
  FiMoon,
} from "react-icons/fi";

import api from "../services/api";

/* =========================================================
   CONSTANTS
   ========================================================= */

const BRAND_NAME = "MediHub";
const BRAND_TAGLINE = "Healthcare & Pharmacy Management";

const FEATURES = [
  { icon: FiPackage, label: "Medicine ordering and delivery tracking" },
  { icon: FiFileText, label: "Prescription upload and review" },
  { icon: FiShield, label: "Dedicated customer and admin access" },
];

/* =========================================================
   GLOBAL STYLES
   ========================================================= */

const styles = `
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes floatY {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50%      { transform: translateY(-24px) rotate(8deg); }
  }
  @keyframes floatY2 {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50%      { transform: translateY(20px) rotate(-10deg); }
  }
  @keyframes floatX {
    0%, 100% { transform: translateX(0) translateY(0); }
    50%      { transform: translateX(28px) translateY(-16px); }
  }
  @keyframes pulseRing {
    0%   { box-shadow: 0 0 0 0 rgba(20, 184, 166, 0.45); }
    70%  { box-shadow: 0 0 0 20px rgba(20, 184, 166, 0); }
    100% { box-shadow: 0 0 0 0 rgba(20, 184, 166, 0); }
  }
  @keyframes pulseRingDark {
    0%   { box-shadow: 0 0 0 0 rgba(45, 212, 191, 0.55); }
    70%  { box-shadow: 0 0 0 20px rgba(45, 212, 191, 0); }
    100% { box-shadow: 0 0 0 0 rgba(45, 212, 191, 0); }
  }
  @keyframes gradientShift {
    0%   { background-position: 0% 50%; }
    50%  { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }
  @keyframes drawLine {
    from { stroke-dashoffset: 400; }
    to   { stroke-dashoffset: 0; }
  }
  @keyframes blink {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.35; }
  }
  @keyframes shimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes orbDrift {
    0%   { transform: translate(0, 0) scale(1); }
    33%  { transform: translate(50px, -40px) scale(1.12); }
    66%  { transform: translate(-40px, 40px) scale(0.9); }
    100% { transform: translate(0, 0) scale(1); }
  }
  @keyframes heartbeatScale {
    0%, 100% { transform: scale(1); }
    14%      { transform: scale(1.14); }
    28%      { transform: scale(1); }
    42%      { transform: scale(1.09); }
    56%      { transform: scale(1); }
  }
  @keyframes auroraWave {
    0%   { transform: translateX(-10%) translateY(0) rotate(0deg) scale(1); }
    50%  { transform: translateX(10%) translateY(-4%) rotate(8deg) scale(1.08); }
    100% { transform: translateX(-10%) translateY(0) rotate(0deg) scale(1); }
  }
  @keyframes rotateSlow {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes particleRise {
    0%   { transform: translateY(0) scale(1); opacity: 0; }
    10%  { opacity: 0.7; }
    90%  { opacity: 0.4; }
    100% { transform: translateY(-110vh) scale(0.4); opacity: 0; }
  }
  @keyframes scanLine {
    0%   { transform: translateY(-100%); opacity: 0; }
    10%  { opacity: 0.6; }
    90%  { opacity: 0.6; }
    100% { transform: translateY(100vh); opacity: 0; }
  }

  .anim-fade-up  { animation: fadeUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
  .anim-fade-in  { animation: fadeIn 0.9s ease both; }
  .anim-float    { animation: floatY 7s ease-in-out infinite; }
  .anim-float-2  { animation: floatY2 9s ease-in-out infinite; }
  .anim-float-x  { animation: floatX 11s ease-in-out infinite; }
  .anim-pulse-ring { animation: pulseRing 2.4s cubic-bezier(0.4, 0, 0.2, 1) infinite; }
  .anim-pulse-ring-dark { animation: pulseRingDark 2.4s cubic-bezier(0.4, 0, 0.2, 1) infinite; }
  .anim-orb      { animation: orbDrift 18s ease-in-out infinite; }
  .anim-heartbeat { animation: heartbeatScale 2.2s ease-in-out infinite; }
  .anim-aurora   { animation: auroraWave 22s ease-in-out infinite; }
  .anim-rotate   { animation: rotateSlow 40s linear infinite; }
  .anim-scan     { animation: scanLine 7s linear infinite; }

  .delay-1 { animation-delay: 0.1s; }
  .delay-2 { animation-delay: 0.2s; }
  .delay-3 { animation-delay: 0.3s; }
  .delay-4 { animation-delay: 0.4s; }
  .delay-5 { animation-delay: 0.5s; }
  .delay-6 { animation-delay: 0.6s; }
  .delay-7 { animation-delay: 0.7s; }
  .delay-8 { animation-delay: 0.8s; }

  /* ---------- LIGHT BACKGROUND ---------- */
  .bg-animated-light {
    background: linear-gradient(135deg, #ccfbf1, #e0f2fe, #f0fdfa, #cffafe, #d1fae5);
    background-size: 400% 400%;
    animation: gradientShift 18s ease infinite;
  }

  /* ---------- DARK BACKGROUND ---------- */
  .bg-animated-dark {
    background: linear-gradient(135deg, #020617, #042f2e, #0f172a, #083344, #022c22);
    background-size: 400% 400%;
    animation: gradientShift 20s ease infinite;
  }

  .input-glow-light:focus {
    box-shadow: 0 0 0 4px rgba(20, 184, 166, 0.18),
                0 8px 24px -8px rgba(20, 184, 166, 0.45);
  }
  .input-glow-dark:focus {
    box-shadow: 0 0 0 4px rgba(45, 212, 191, 0.22),
                0 8px 28px -8px rgba(45, 212, 191, 0.55);
  }

  .btn-shimmer {
    background-image: linear-gradient(
      110deg,
      transparent 25%,
      rgba(255,255,255,0.28) 50%,
      transparent 75%
    );
    background-size: 200% 100%;
    animation: shimmer 2.6s linear infinite;
  }

  .heartbeat-line {
    stroke-dasharray: 400;
    animation: drawLine 3.2s ease-in-out infinite alternate;
  }

  .card-glass-light {
    background: rgba(255, 255, 255, 0.82);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    border: 1px solid rgba(255, 255, 255, 0.7);
    box-shadow:
      0 30px 60px -20px rgba(13, 148, 136, 0.35),
      0 0 0 1px rgba(255, 255, 255, 0.5) inset;
  }

  .card-glass-dark {
    background: rgba(15, 23, 42, 0.65);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    border: 1px solid rgba(45, 212, 191, 0.22);
    box-shadow:
      0 30px 70px -20px rgba(0, 0, 0, 0.7),
      0 0 40px -10px rgba(20, 184, 166, 0.25),
      0 0 0 1px rgba(255, 255, 255, 0.04) inset;
  }

  .particle {
    position: absolute;
    border-radius: 9999px;
    background: radial-gradient(circle, rgba(45, 212, 191, 0.9), rgba(45, 212, 191, 0));
    animation: particleRise linear infinite;
  }

  .aurora-band {
    position: absolute;
    filter: blur(60px);
    border-radius: 9999px;
    opacity: 0.35;
  }
`;

/* =========================================================
   ANIMATED BACKGROUND
   ========================================================= */

function AnimatedBackground({ dark }) {
  /* Deterministic particle set so layout doesn't jump between renders */
  const particles = [
    { left: "6%",  size: 6,  dur: 16, delay: 0 },
    { left: "14%", size: 4,  dur: 20, delay: 3 },
    { left: "23%", size: 8,  dur: 18, delay: 6 },
    { left: "33%", size: 5,  dur: 22, delay: 1 },
    { left: "44%", size: 7,  dur: 17, delay: 4 },
    { left: "55%", size: 4,  dur: 24, delay: 8 },
    { left: "64%", size: 6,  dur: 19, delay: 2 },
    { left: "74%", size: 9,  dur: 21, delay: 5 },
    { left: "83%", size: 5,  dur: 15, delay: 7 },
    { left: "92%", size: 7,  dur: 23, delay: 9 },
  ];

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden pointer-events-none ${
        dark ? "bg-animated-dark" : "bg-animated-light"
      }`}
    >
      {/* Aurora bands */}
      <div
        className={`aurora-band anim-aurora ${
          dark ? "bg-teal-500/30" : "bg-teal-300/40"
        }`}
        style={{ top: "-10%", left: "-10%", width: "60%", height: "50%" }}
      />
      <div
        className={`aurora-band anim-aurora ${
          dark ? "bg-cyan-500/25" : "bg-cyan-300/35"
        }`}
        style={{
          bottom: "-10%",
          right: "-10%",
          width: "55%",
          height: "55%",
          animationDelay: "-8s",
        }}
      />
      <div
        className={`aurora-band anim-aurora ${
          dark ? "bg-emerald-500/20" : "bg-emerald-300/30"
        }`}
        style={{
          top: "30%",
          left: "40%",
          width: "45%",
          height: "40%",
          animationDelay: "-14s",
        }}
      />

      {/* Drifting color orbs */}
      <div
        className={`absolute -top-24 -left-24 w-[28rem] h-[28rem] rounded-full blur-3xl anim-orb ${
          dark ? "bg-teal-500/25" : "bg-teal-300/30"
        }`}
      />
      <div
        className={`absolute top-1/3 -right-32 w-[32rem] h-[32rem] rounded-full blur-3xl anim-orb ${
          dark ? "bg-cyan-500/20" : "bg-cyan-300/25"
        }`}
        style={{ animationDelay: "-6s" }}
      />
      <div
        className={`absolute -bottom-32 left-1/4 w-[26rem] h-[26rem] rounded-full blur-3xl anim-orb ${
          dark ? "bg-emerald-500/20" : "bg-emerald-200/30"
        }`}
        style={{ animationDelay: "-12s" }}
      />

      {/* Rotating medical ring */}
      <svg
        className={`absolute top-1/2 left-1/2 w-[46rem] h-[46rem] -translate-x-1/2 -translate-y-1/2 anim-rotate ${
          dark ? "text-teal-500/10" : "text-teal-500/15"
        }`}
        viewBox="0 0 400 400"
        fill="none"
      >
        <circle
          cx="200"
          cy="200"
          r="180"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="4 10"
        />
        <circle
          cx="200"
          cy="200"
          r="140"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="2 14"
        />
        <circle
          cx="200"
          cy="200"
          r="100"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="1 18"
        />
      </svg>

      {/* Floating medical icons */}
      <FiPlus
        size={42}
        className={`absolute top-[10%] left-[8%] anim-float ${
          dark ? "text-teal-400/25" : "text-teal-400/30"
        }`}
      />
      <FiHeart
        size={48}
        className={`absolute top-[72%] left-[12%] anim-float-2 ${
          dark ? "text-teal-400/20" : "text-teal-400/25"
        }`}
        style={{ animationDelay: "1.2s" }}
      />
      <FiActivity
        size={38}
        className={`absolute top-[24%] right-[10%] anim-float ${
          dark ? "text-cyan-400/25" : "text-cyan-500/25"
        }`}
        style={{ animationDelay: "0.6s" }}
      />
      <FiPlus
        size={30}
        className={`absolute bottom-[14%] right-[14%] anim-float-2 ${
          dark ? "text-teal-400/25" : "text-teal-400/30"
        }`}
        style={{ animationDelay: "2s" }}
      />
      <FiShield
        size={36}
        className={`absolute top-[55%] left-[44%] anim-float-x ${
          dark ? "text-emerald-400/20" : "text-emerald-500/20"
        }`}
        style={{ animationDelay: "1.6s" }}
      />
      <FiHeart
        size={26}
        className={`absolute top-[38%] left-[22%] anim-float ${
          dark ? "text-cyan-400/25" : "text-cyan-400/25"
        }`}
        style={{ animationDelay: "2.4s" }}
      />
      <FiActivity
        size={28}
        className={`absolute bottom-[26%] left-[6%] anim-float-2 ${
          dark ? "text-teal-400/25" : "text-teal-500/25"
        }`}
        style={{ animationDelay: "0.9s" }}
      />
      <FiPlus
        size={34}
        className={`absolute top-[8%] right-[28%] anim-float ${
          dark ? "text-emerald-400/25" : "text-emerald-400/25"
        }`}
        style={{ animationDelay: "3s" }}
      />

      {/* Rising particles */}
      {particles.map((p, i) => (
        <span
          key={i}
          className="particle"
          style={{
            left: p.left,
            bottom: "-10px",
            width: p.size,
            height: p.size,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
            opacity: 0.7,
          }}
        />
      ))}

      {/* Scan line */}
      <div
        className={`absolute left-0 right-0 h-px anim-scan ${
          dark
            ? "bg-gradient-to-r from-transparent via-teal-400/60 to-transparent"
            : "bg-gradient-to-r from-transparent via-teal-500/40 to-transparent"
        }`}
      />

      {/* Soft grid overlay */}
      <div
        className="absolute inset-0"
        style={{
          opacity: dark ? 0.06 : 0.04,
          backgroundImage: `linear-gradient(${
            dark ? "#2dd4bf" : "#0f766e"
          } 1px, transparent 1px), linear-gradient(90deg, ${
            dark ? "#2dd4bf" : "#0f766e"
          } 1px, transparent 1px)`,
          backgroundSize: "48px 48px",
        }}
      />

      {/* ECG line – top */}
      <svg
        className={`absolute top-8 left-0 w-full h-14 ${
          dark ? "text-teal-400/25" : "text-teal-500/20"
        }`}
        viewBox="0 0 1200 60"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M0 30 H200 L220 8 L240 52 L260 18 L280 30 H500 L520 4 L540 56 L560 22 L580 30 H820 L840 10 L860 50 L880 20 L900 30 H1200"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="heartbeat-line"
        />
      </svg>

      {/* ECG line – bottom */}
      <svg
        className={`absolute bottom-8 left-0 w-full h-14 ${
          dark ? "text-teal-400/25" : "text-teal-500/20"
        }`}
        viewBox="0 0 1200 60"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M0 30 H160 L180 8 L200 52 L220 18 L240 30 H400 L420 4 L440 56 L460 22 L480 30 H700 L720 10 L740 50 L760 20 L780 30 H1000 L1020 6 L1040 54 L1060 24 L1080 30 H1200"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="heartbeat-line"
          style={{ animationDelay: "1.4s" }}
        />
      </svg>
    </div>
  );
}

/* =========================================================
   FORM FIELD
   ========================================================= */

function FormField({
  id,
  label,
  icon: Icon,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  disabled,
  required = true,
  trailing,
  delayClass = "",
  dark,
}) {
  return (
    <div className={delayClass}>
      <label
        htmlFor={id}
        className={`block text-sm font-semibold mb-2 ${
          dark ? "text-slate-200" : "text-slate-700"
        }`}
      >
        {label}
      </label>

      <div className="relative group">
        <Icon
          size={20}
          className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-300 ${
            dark
              ? "text-slate-500 group-focus-within:text-teal-300"
              : "text-slate-400 group-focus-within:text-teal-600"
          }`}
        />

        <input
          id={id}
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          className={`w-full rounded-xl pl-12 pr-14 py-4 outline-none transition-all duration-300 border ${
            dark
              ? "bg-slate-800/70 border-slate-700 text-slate-100 placeholder-slate-500 hover:border-teal-500/60 focus:border-teal-400 input-glow-dark disabled:bg-slate-800/40"
              : "bg-white/90 border-slate-300/80 text-slate-900 placeholder-slate-400 hover:border-teal-400 focus:border-teal-500 input-glow-light disabled:bg-slate-50"
          } disabled:cursor-not-allowed`}
        />

        {trailing}
      </div>
    </div>
  );
}

/* =========================================================
   SUBMIT BUTTON
   ========================================================= */

function SubmitButton({ loading }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="relative w-full flex items-center justify-center gap-3 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl py-4 shadow-lg shadow-teal-600/25 hover:shadow-xl hover:shadow-teal-600/35 transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0 overflow-hidden"
    >
      {!loading && (
        <span className="absolute inset-0 btn-shimmer pointer-events-none" />
      )}
      {loading ? (
        <>
          <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
          Signing in...
        </>
      ) : (
        <>
          Sign In
          <FiArrowRight size={20} />
        </>
      )}
    </button>
  );
}

/* =========================================================
   THEME TOGGLE
   ========================================================= */

function ThemeToggle({ dark, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`fixed top-5 right-5 z-50 w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 ${
        dark
          ? "bg-slate-800/80 text-amber-300 border border-slate-700 shadow-lg shadow-black/40"
          : "bg-white/80 text-slate-700 border border-slate-200 shadow-lg shadow-teal-600/10"
      } backdrop-blur-md`}
    >
      {dark ? <FiSun size={20} /> : <FiMoon size={20} />}
    </button>
  );
}

/* =========================================================
   MAIN COMPONENT
   ========================================================= */

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("theme");
      return saved === "dark";
    } catch {
      return false;
    }
  });

  const navigate = useNavigate();

  /* Inject styles once */
  useEffect(() => {
    const styleEl = document.createElement("style");
    styleEl.innerHTML = styles;
    document.head.appendChild(styleEl);
    return () => document.head.removeChild(styleEl);
  }, []);

  /* Persist theme */
  useEffect(() => {
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      /* ignore storage errors */
    }
  }, [dark]);

  /* -------------------------------------------------------
     LOGIN HANDLER  (unchanged)
     ------------------------------------------------------- */

  const handleLogin = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!username.trim() || !password) {
      toast.error("Please fill all fields");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("login/", {
        username: username.trim(),
        password,
      });

      if (!response.data.token) {
        toast.error("Authentication token is missing.");
        return;
      }

      localStorage.setItem("username", response.data.username);
      localStorage.setItem("is_admin", response.data.is_admin);
      localStorage.setItem("token", response.data.token);

      toast.success(response.data.message || "Login successful");

      if (response.data.is_admin) {
        navigate("/dashboard");
      } else {
        navigate("/user-dashboard");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Invalid username or password"
      );
    } finally {
      setLoading(false);
    }
  };

  /* -------------------------------------------------------
     RENDER
     ------------------------------------------------------- */

  return (
    <div
      className={`relative min-h-screen flex items-center justify-center px-4 py-10 overflow-hidden transition-colors duration-500 ${
        dark ? "text-slate-100" : "text-slate-900"
      }`}
    >
      <AnimatedBackground dark={dark} />

      <ThemeToggle dark={dark} onToggle={() => setDark((d) => !d)} />

      {/* Centered login card */}
      <div className="relative z-10 w-full max-w-md anim-fade-up">
        <div
          className={`rounded-3xl p-8 sm:p-10 transition-colors duration-500 ${
            dark ? "card-glass-dark" : "card-glass-light"
          }`}
        >
          {/* Logo */}
          <div className="flex items-center justify-center gap-3 mb-8 anim-fade-up delay-1">
            <div
              className={`bg-teal-600 text-white p-3 rounded-2xl anim-heartbeat ${
                dark ? "anim-pulse-ring-dark" : "anim-pulse-ring"
              }`}
            >
              <FiActivity size={28} />
            </div>
            <div>
              <h1
                className={`text-2xl font-bold leading-none ${
                  dark ? "text-white" : "text-slate-900"
                }`}
              >
                {BRAND_NAME}
              </h1>
              <p
                className={`text-xs font-medium mt-1 ${
                  dark ? "text-teal-300" : "text-teal-700"
                }`}
              >
                {BRAND_TAGLINE}
              </p>
            </div>
          </div>

          {/* Welcome message */}
          <div className="text-center mb-8 anim-fade-up delay-2">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4 border ${
                dark
                  ? "bg-teal-500/10 border-teal-500/30 text-teal-300"
                  : "bg-teal-50 border-teal-200/60 text-teal-700"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full bg-teal-500"
                style={{ animation: "blink 1.6s ease-in-out infinite" }}
              />
              Secure sign-in
            </div>
            <h2
              className={`text-3xl font-bold tracking-tight ${
                dark ? "text-white" : "text-slate-900"
              }`}
            >
              Welcome back
            </h2>
            <p
              className={`mt-2 text-sm ${
                dark ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Enter your credentials to access your account.
            </p>
          </div>

          {/* Login form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <FormField
              id="username"
              label="Username"
              icon={FiUser}
              type="text"
              placeholder="Enter your username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              delayClass="anim-fade-up delay-3"
              dark={dark}
            />

            <FormField
              id="password"
              label="Password"
              icon={FiLock}
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              delayClass="anim-fade-up delay-4"
              dark={dark}
              trailing={
                <button
                  type="button"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={`absolute right-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
                    dark
                      ? "text-slate-500 hover:text-teal-300"
                      : "text-slate-400 hover:text-teal-600"
                  }`}
                >
                  {showPassword ? (
                    <FiEyeOff size={20} />
                  ) : (
                    <FiEye size={20} />
                  )}
                </button>
              }
            />

            <div className="anim-fade-up delay-5 pt-1">
              <SubmitButton loading={loading} />
            </div>
          </form>

          {/* Register link */}
          <p
            className={`text-center mt-7 text-sm anim-fade-up delay-6 ${
              dark ? "text-slate-400" : "text-slate-500"
            }`}
          >
            Don't have an account?{" "}
            <Link
              to="/register"
              className={`font-semibold hover:underline inline-flex items-center gap-1 group ${
                dark ? "text-teal-300" : "text-teal-600"
              }`}
            >
              Create account
              <FiArrowRight
                size={14}
                className="transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
          </p>

          {/* Feature strip */}
          <div
            className={`mt-7 pt-6 border-t anim-fade-in delay-7 ${
              dark ? "border-slate-700/70" : "border-slate-200/70"
            }`}
          >
            <ul className="space-y-2.5" role="list">
              {FEATURES.map(({ icon: Icon, label }, i) => (
                <li
                  key={label}
                  className={`flex items-center gap-3 text-xs anim-fade-up delay-${
                    i + 6
                  } ${dark ? "text-slate-400" : "text-slate-500"}`}
                >
                  <span
                    className={`rounded-lg p-1.5 ${
                      dark
                        ? "bg-teal-500/10 text-teal-300"
                        : "bg-teal-50 text-teal-600"
                    }`}
                  >
                    <Icon size={14} />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>

          {/* Footer note */}
          <p
            className={`text-center text-xs mt-6 anim-fade-in delay-8 ${
              dark ? "text-slate-500" : "text-slate-400"
            }`}
          >
            Development demo — fictional test data only.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
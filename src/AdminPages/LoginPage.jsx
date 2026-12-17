import React, { useState, useEffect } from "react";
import { Eye, EyeOff, LogIn, UserPlus, KeyRound, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../hooks/useTheme.js";
import { useAuth } from "../hooks/useAuth.js";
import { adminApi } from "../api/adminApi.js";
import toast from "react-hot-toast";

export default function AdminAuth() {
  useTheme();
  const navigate = useNavigate();
  const { login } = useAuth();

  const [activeTab, setActiveTab] = useState("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lockoutCountdown, setLockoutCountdown] = useState(0);

  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({
    username: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [forgotEmail, setForgotEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Check for lockout on mount
  useEffect(() => {
    const storedLockout = localStorage.getItem("loginLockoutUntil");
    if (storedLockout) {
      const lockoutTime = parseInt(storedLockout, 10);
      const now = Date.now();
      if (now < lockoutTime) {
        setLockoutCountdown(Math.ceil((lockoutTime - now) / 1000));
      } else {
        localStorage.removeItem("loginLockoutUntil");
      }
    }
  }, []);

  // Countdown timer
  const isLockedOut = lockoutCountdown > 0;
  useEffect(() => {
    if (!isLockedOut) return;

    const timer = setInterval(() => {
      setLockoutCountdown((prev) => {
        const newCount = prev - 1;
        if (newCount <= 0) {
          localStorage.removeItem("loginLockoutUntil");
          setError("");
          return 0;
        }
        return newCount;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isLockedOut]);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (lockoutCountdown > 0) {
      setError(`Too many login attempts. Please wait ${lockoutCountdown} seconds.`);
      return;
    }

    localStorage.setItem("email", loginData.email);
    setLoading(true);
    setError("");
    try {
      const res = await adminApi.login(loginData);
      toast.success(res.data.message);
      const accessToken =
        res.data.accessToken || res.data.token || res.data.data?.accessToken;
      const refreshToken =
        res.data.refreshToken || res.data.data?.refreshToken;
      const adminPayload =
        res.data.admin || res.data.data?.admin || res.data.data || {};
      const role = res.data.role || adminPayload.role;
      const username = res.data.username || adminPayload.username;
      if (accessToken) {
        localStorage.setItem("accessToken", accessToken);
        if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
        login({
          accessToken,
          refreshToken,
          email: adminPayload.email || loginData.email,
          ...(role ? { role } : {}),
          ...(username ? { username } : {}),
        });
        setTimeout(() => {
          setLoginData({ email: "", password: "" });
          navigate("/dashboard");
        }, 800);
        return;
      }

      sessionStorage.setItem("otp_sent_login", "true");
      setTimeout(() => {
        setLoginData({ email: "", password: "" });
        navigate("/verifyotp");
      }, 800);
    } catch (err) {
      const status = err.response?.status;
      const message = err.response?.data?.message || "Login failed";

      if (status === 429) {
        const retryAfter = err.response?.data?.retryAfter || 60;
        const lockoutUntil = Date.now() + retryAfter * 1000;
        localStorage.setItem("loginLockoutUntil", lockoutUntil.toString());
        setLockoutCountdown(retryAfter);
        setError(`Too many login attempts. Please try again in ${retryAfter} seconds.`);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!registerData.phone || registerData.phone.length !== 11) {
      setError("Phone number must be exactly 11 digits");
      setLoading(false);
      return;
    }

    if (registerData.password !== registerData.confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    try {
      const res = await adminApi.register(registerData);

      if (res.data?.success) {
        toast.success("Registration successful. Please verify your email.");

        if (res.data.superAdminEmail) {
          localStorage.setItem("superAdminEmail", res.data.superAdminEmail);
        }
        localStorage.setItem("email", registerData.email);

        navigate("/registeradmininfo");
      } else {
        setError(res.data?.message || "Registration failed");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await adminApi.forgetPassword({ email: forgotEmail });
      toast.success("Password reset email sent");
      localStorage.setItem("reset-email", forgotEmail);
      sessionStorage.setItem("otp_sent_reset", "true");
      setTimeout(() => {
        setLoginData({ email: "", password: "" });
        navigate("/pass-reset");
      }, 500);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send reset email");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full h-10 px-3 rounded-[8px] border border-neutral-900/[0.12] dark:border-white/[0.12] bg-[#fafafa] dark:bg-[#141415] text-[14px] text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981] transition-colors duration-150";

  const labelClass =
    "block text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5";

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-[#141415] px-4 py-8">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#059669] dark:bg-[#10b981]" />
            <span className="text-[15px] font-medium tracking-[-0.01em] text-[#171717] dark:text-[#ededed]">
              MediSynthia
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#737373] dark:text-[#85858b]">
            Admin portal
          </span>
        </div>

        <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[16px] p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-[22px] font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed]">
              {activeTab === "login" && "Sign in to admin"}
              {activeTab === "register" && "Create admin account"}
              {activeTab === "forgot" && "Reset password"}
            </h1>
            <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] mt-1">
              {activeTab === "login" &&
                "Enter your credentials to access the pharmacy console."}
              {activeTab === "register" &&
                "Submit your details for Super Admin approval."}
              {activeTab === "forgot" &&
                "We will send a 6-digit verification code to your email."}
            </p>
          </div>

          {/* Segmented Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 mb-6 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.06] dark:border-white/[0.06]">
            {[
              { id: "login", label: "Login" },
              { id: "register", label: "Register" },
              { id: "forgot", label: "Reset" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setError("");
                }}
                className={`h-8 text-[13px] font-medium rounded-[6px] transition-colors duration-150 ${
                  activeTab === tab.id
                    ? "bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] border border-neutral-900/[0.08] dark:border-white/[0.08]"
                    : "text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 rounded-[8px] border border-[#dc2626]/20 dark:border-[#e5484d]/25 bg-[#dc2626]/[0.06] dark:bg-[#e5484d]/10 px-3 py-2.5 text-[13px] text-[#dc2626] dark:text-[#e5484d]">
              {error}
            </div>
          )}

          {activeTab === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className={labelClass}>Email address</label>
                <input
                  type="email"
                  placeholder="admin@medisynthia.com"
                  value={loginData.email}
                  onChange={(e) =>
                    setLoginData({ ...loginData, email: e.target.value })
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={loginData.password}
                    onChange={(e) =>
                      setLoginData({ ...loginData, password: e.target.value })
                    }
                    required
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <Eye className="w-4 h-4" strokeWidth={1.5} />
                    ) : (
                      <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || lockoutCountdown > 0}
                className="w-full h-10 flex items-center justify-center gap-2 px-4 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[14px] font-medium hover:opacity-90 transition-opacity duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {lockoutCountdown > 0 ? (
                  <span className="font-mono tabular-nums">
                    Try again in {lockoutCountdown}s
                  </span>
                ) : loading ? (
                  "Signing in..."
                ) : (
                  <>
                    <LogIn className="w-4 h-4" strokeWidth={1.5} />
                    <span>Sign in</span>
                  </>
                )}
              </button>
            </form>
          )}

          {activeTab === "register" && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className={labelClass}>Full name</label>
                <input
                  type="text"
                  placeholder="Full name"
                  value={registerData.username}
                  onChange={(e) =>
                    setRegisterData({ ...registerData, username: e.target.value })
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Email address</label>
                <input
                  type="email"
                  placeholder="admin@medisynthia.com"
                  value={registerData.email}
                  onChange={(e) =>
                    setRegisterData({ ...registerData, email: e.target.value })
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Phone number</label>
                <input
                  type="tel"
                  placeholder="01712345678"
                  value={registerData.phone}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "").slice(0, 11);
                    setRegisterData({ ...registerData, phone: value });
                  }}
                  maxLength={11}
                  required
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label className={labelClass}>Password</label>
                <input
                  type="password"
                  placeholder="Create a password"
                  value={registerData.password}
                  onChange={(e) =>
                    setRegisterData({ ...registerData, password: e.target.value })
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Confirm password</label>
                <input
                  type="password"
                  placeholder="Confirm password"
                  value={registerData.confirmPassword}
                  onChange={(e) =>
                    setRegisterData({
                      ...registerData,
                      confirmPassword: e.target.value,
                    })
                  }
                  required
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 flex items-center justify-center gap-2 px-4 rounded-[8px] bg-[#059669] hover:bg-[#047857] text-white text-[14px] font-medium transition-colors duration-150 disabled:opacity-50"
              >
                {loading ? (
                  "Registering..."
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" strokeWidth={1.5} />
                    <span>Register</span>
                  </>
                )}
              </button>
            </form>
          )}

          {activeTab === "forgot" && (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <label className={labelClass}>Admin email</label>
                <input
                  type="email"
                  placeholder="admin@medisynthia.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 flex items-center justify-center gap-2 px-4 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[14px] font-medium hover:opacity-90 transition-opacity duration-150 disabled:opacity-50"
              >
                {loading ? (
                  "Sending code..."
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" strokeWidth={1.5} />
                    <span>Send reset code</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("login")}
                className="w-full flex items-center justify-center gap-1.5 text-[13px] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150 pt-1"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
                <span>Back to login</span>
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center font-mono text-[12px] text-[#737373] dark:text-[#85858b]">
          &copy; {new Date().getFullYear()} MediSynthia Admin
        </p>
      </div>
    </div>
  );
}

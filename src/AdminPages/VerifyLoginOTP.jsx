import React, { useState, useEffect, useRef } from "react";
import { ShieldCheck } from "lucide-react";
import { adminApi } from "../api/adminApi";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

const VerifyLoginOTP = () => {
  const [otp, setOtp] = useState(new Array(6).fill(""));
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(180);
  const [isExpired, setIsExpired] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const inputsRef = useRef([]);

  // Protect route: Check if OTP was actually sent
  useEffect(() => {
    const isOTPSent = sessionStorage.getItem("otp_sent_login");
    if (!isOTPSent) {
      toast.error("Please login first to send OTP");
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  // Timer countdown
  useEffect(() => {
    if (timeLeft <= 0) {
      setIsExpired(true);
      return;
    }
    const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleChange = (e, index) => {
    const val = e.target.value.replace(/\D/g, "");
    if (val.length <= 1) {
      const newOtp = [...otp];
      newOtp[index] = val;
      setOtp(newOtp);
      if (val && index < otp.length - 1) {
        inputsRef.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const newOtp = [...otp];
      if (otp[index]) {
        newOtp[index] = "";
        setOtp(newOtp);
      } else if (index > 0) {
        inputsRef.current[index - 1]?.focus();
        newOtp[index - 1] = "";
        setOtp(newOtp);
      }
    }
  };

  // Auto-submit when 6 digits entered
  useEffect(() => {
    if (otp.every((digit) => digit !== "")) handleSubmit();
  }, [otp]);

  const handleSubmit = async () => {
    if (isExpired) return toast.error("OTP expired. Please resend.");

    const otpValue = otp.join("");
    const email = localStorage.getItem("email");
    if (!email) return toast.error("Missing email. Please try again.");
    if (otpValue.length !== 6) return;

    setLoading(true);
    try {
      const res = await adminApi.verifyOtp(email, { otp: otpValue });

      if (!res.data?.success) {
        return toast.error(res.data?.message || "Verification failed");
      }

      const at = res.data.accessToken || res.data.data?.accessToken;
      const rt = res.data.refreshToken || res.data.data?.refreshToken;
      const adminData = res.data.admin || res.data.data?.admin || {};

      if (adminData.role) localStorage.setItem("role", adminData.role);
      if (adminData.username) localStorage.setItem("adminName", adminData.username);

      if (at) {
        localStorage.setItem("accessToken", at);
        if (rt) localStorage.setItem("refreshToken", rt);
        login({ accessToken: at, refreshToken: rt, email, ...adminData });
        toast.success(res.data.message || "OTP verified successfully");
        sessionStorage.removeItem("otp_sent_login");
        setTimeout(() => navigate("/dashboard"), 500);
        return;
      }

      toast.success(res.data.message || "OTP verified");
      sessionStorage.removeItem("otp_sent_login");
      setTimeout(() => navigate("/dashboard"), 800);
    } catch (err) {
      toast.error(err.response?.data?.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const email = localStorage.getItem("email");
      if (!email) return toast.error("Missing email");

      const res = await adminApi.resendOtp(email);
      if (res?.data?.success) {
        toast.success("New OTP sent successfully");
        setOtp(new Array(6).fill(""));
        setIsExpired(false);
        setTimeLeft(180);
        inputsRef.current[0]?.focus();
      }
    } catch {
      toast.error("Failed to resend OTP");
    }
  };

  const formatTime = () => {
    const m = Math.floor(timeLeft / 60).toString().padStart(2, "0");
    const s = (timeLeft % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#fafafa] dark:bg-[#141415] px-4">
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[16px] p-6 sm:p-8 max-w-[440px] w-full">
        <div className="w-10 h-10 rounded-[10px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center mb-4">
          <ShieldCheck
            className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
            strokeWidth={1.5}
          />
        </div>

        <h1 className="text-[22px] font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed]">
          Verify login code
        </h1>
        <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] mt-1.5 mb-6">
          Enter the 6-digit verification code sent to your email.
        </p>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="grid grid-cols-6 gap-2 sm:gap-2.5 mb-5"
        >
          {otp.map((digit, index) => (
            <input
              key={index}
              id={`otp-${index}`}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(e, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              ref={(el) => (inputsRef.current[index] = el)}
              className="w-full h-12 text-center font-mono tabular-nums text-[18px] font-medium rounded-[8px] border border-neutral-900/[0.12] dark:border-white/[0.12] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981] transition-colors duration-150"
            />
          ))}
        </form>

        <div className="flex items-center justify-between text-[13px] mb-5">
          <span className="text-[#525252] dark:text-[#a1a1a6]">Time remaining</span>
          <span
            className={`font-mono tabular-nums font-medium ${
              isExpired
                ? "text-[#dc2626] dark:text-[#e5484d]"
                : "text-[#059669] dark:text-[#10b981]"
            }`}
          >
            {isExpired ? "Expired" : formatTime()}
          </span>
        </div>

        <button
          type="button"
          disabled={loading || isExpired}
          onClick={handleSubmit}
          className="w-full h-10 bg-[#059669] hover:bg-[#047857] text-white font-medium rounded-[8px] text-[14px] transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Verifying..." : "Verify code"}
        </button>

        <div className="mt-5 pt-5 border-t border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center gap-1.5 text-[13px] text-[#525252] dark:text-[#a1a1a6]">
          <span>Did not receive the code?</span>
          <button
            type="button"
            onClick={isExpired ? handleResend : undefined}
            disabled={!isExpired}
            className={`font-medium transition-colors duration-150 ${
              isExpired
                ? "text-[#059669] dark:text-[#10b981] hover:underline cursor-pointer"
                : "text-[#737373] dark:text-[#85858b] cursor-not-allowed"
            }`}
          >
            Resend
          </button>
        </div>
      </div>
    </div>
  );
};

export default VerifyLoginOTP;

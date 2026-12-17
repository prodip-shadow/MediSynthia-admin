import React, { useState, useEffect, useRef, useCallback } from "react";
import { KeyRound, Lock } from "lucide-react";
import { adminApi } from "../api/adminApi";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const PassResetOTP = () => {
  const [otp, setOtp] = useState(new Array(6).fill(""));
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(180);
  const [isExpired, setIsExpired] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [resetToken, setResetToken] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const navigate = useNavigate();
  const inputsRef = useRef([]);

  // Protect route: Check if OTP was actually sent
  useEffect(() => {
    const isOTPSent = sessionStorage.getItem("otp_sent_reset");
    if (!isOTPSent) {
      toast.error("Please request an OTP first");
      navigate("/forget-password", { replace: true });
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

  const handleSubmitOTP = useCallback(async () => {
    if (isExpired) return toast.error("OTP expired. Please resend.");

    const otpValue = otp.join("");
    const email = localStorage.getItem("reset-email");
    if (!email) return toast.error("Missing email");

    setLoading(true);
    try {
      const res = await adminApi.verifyForgetOtp(email, { otp: otpValue });

      if (!res.data?.success) {
        return toast.error(res.data?.message || "Invalid OTP");
      }

      if (res.data?.resetToken) {
        setResetToken(res.data.resetToken);
        sessionStorage.setItem("reset_token", res.data.resetToken);
      }

      toast.success("OTP verified successfully");
      setOtpVerified(true);
    } catch (err) {
      toast.error(err.response?.data?.message || "OTP verification failed");
    } finally {
      setLoading(false);
    }
  }, [isExpired, otp]);

  // Auto-submit OTP
  useEffect(() => {
    if (!otpVerified && otp.every((d) => d !== "")) handleSubmitOTP();
  }, [otp, otpVerified, handleSubmitOTP]);

  const handlePasswordSubmit = async () => {
    if (!newPassword || !confirmPassword) {
      return toast.error("Both fields are required");
    }

    if (newPassword.length < 6) {
      return toast.error("Password must be at least 6 characters");
    }

    if (newPassword !== confirmPassword) {
      return toast.error("Passwords do not match");
    }

    try {
      setLoading(true);
      const email = localStorage.getItem("reset-email");
      const token = resetToken || sessionStorage.getItem("reset_token");
      const data = {
        password: newPassword,
        confirmPassword: confirmPassword,
        resetToken: token,
      };
      const res = await adminApi.changePassword(email, data);

      if (res.data?.success) {
        localStorage.removeItem("reset-email");
        sessionStorage.removeItem("otp_sent_reset");
        sessionStorage.removeItem("reset_token");
        toast.success("Password reset successful");
        setTimeout(() => navigate("/login"), 1000);
      } else {
        toast.error(res.data?.message || "Failed to reset password");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const email = localStorage.getItem("reset-email");
      if (!email) return toast.error("Missing email");

      await adminApi.resendOtp(email);
      toast.success("New OTP sent");
      setOtp(new Array(6).fill(""));
      setIsExpired(false);
      setTimeLeft(180);
      inputsRef.current[0]?.focus();
    } catch {
      toast.error("Failed to resend OTP");
    }
  };

  const formatTime = () => {
    const m = Math.floor(timeLeft / 60).toString().padStart(2, "0");
    const s = (timeLeft % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const inputClass =
    "w-full h-10 px-3 bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.12] dark:border-white/[0.12] rounded-[8px] text-[14px] text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981] transition-colors duration-150";

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#fafafa] dark:bg-[#141415] px-4">
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[16px] p-6 sm:p-8 max-w-[440px] w-full">
        {!otpVerified ? (
          <>
            <div className="w-10 h-10 rounded-[10px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center mb-4">
              <KeyRound
                className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                strokeWidth={1.5}
              />
            </div>

            <h1 className="text-[22px] font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed]">
              Verify security code
            </h1>
            <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] mt-1.5 mb-6">
              Enter the 6-digit verification code sent to your email.
            </p>

            <div className="grid grid-cols-6 gap-2 sm:gap-2.5 mb-5">
              {otp.map((digit, index) => (
                <input
                  key={index}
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
            </div>

            <div className="flex items-center justify-between text-[13px] mb-5">
              <span className="text-[#525252] dark:text-[#a1a1a6]">
                Time remaining
              </span>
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
              onClick={handleSubmitOTP}
              disabled={loading || isExpired}
              className="w-full h-10 bg-[#059669] hover:bg-[#047857] text-white rounded-[8px] text-[14px] font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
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
          </>
        ) : (
          <>
            <div className="w-10 h-10 rounded-[10px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center mb-4">
              <Lock
                className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                strokeWidth={1.5}
              />
            </div>

            <h1 className="text-[22px] font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed]">
              Set new password
            </h1>
            <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] mt-1.5 mb-6">
              Enter your new password below.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                  New password
                </label>
                <input
                  type="password"
                  placeholder="Minimum 6 characters"
                  className={inputClass}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                  Confirm password
                </label>
                <input
                  type="password"
                  placeholder="Re-enter new password"
                  className={inputClass}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <button
                type="button"
                onClick={handlePasswordSubmit}
                disabled={loading}
                className="w-full h-10 bg-[#059669] hover:bg-[#047857] text-white rounded-[8px] text-[14px] font-medium transition-colors duration-150 disabled:opacity-50"
              >
                {loading ? "Updating..." : "Update password"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PassResetOTP;

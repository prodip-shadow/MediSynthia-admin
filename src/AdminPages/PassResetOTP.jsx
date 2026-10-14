import React, { useState, useEffect, useRef } from "react";
import { adminApi } from "../api/adminApi";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

const PassResetOTP = () => {
  const [otp, setOtp] = useState(new Array(6).fill(""));
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(180);
  const [isExpired, setIsExpired] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  // New password states
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const navigate = useNavigate();
  const { login } = useAuth();
  const inputsRef = useRef([]);

  // 🔐 Protect route: Check if OTP was actually sent
  useEffect(() => {
    const isOTPSent = sessionStorage.getItem("otp_sent_reset");
    if (!isOTPSent) {
      toast.error("Please request an OTP first");
      navigate("/forget-password", { replace: true });
    }
  }, [navigate]);

  // ⏳ Timer countdown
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

  // Auto-submit OTP
  useEffect(() => {
    if (!otpVerified && otp.every((d) => d !== "")) handleSubmitOTP();
  }, [otp]);

  const handleSubmitOTP = async () => {
    if (isExpired) return toast.error("OTP expired. Please resend.");

    const otpValue = otp.join("");
    const email = localStorage.getItem("reset-email");
    if (!email) return toast.error("Missing email");

    setLoading(true);
    try {
      const res = await adminApi.verifyOtp(email, { otp: otpValue });

      if (!res.data?.success) {
        return toast.error(res.data?.message || "Invalid OTP");
      }

      toast.success("OTP verified successfully!");
      setOtpVerified(true);        // 🔥 Switch UI
    } catch (err) {
      toast.error(err.response?.data?.message || "OTP verification failed");
    } finally {
      setLoading(false);
    }
  };

  // 🔐 Submit new password (API later)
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
      const data = {
        password:newPassword,
        confirmPassword:confirmPassword
      }
      const res = await adminApi.changePassword(email, data);

        if (res.data?.success) {
        localStorage.removeItem("reset-email")
        // 🔐 Clear the OTP sent flag
        sessionStorage.removeItem("otp_sent_reset");
        toast.success("Password reset successful!");
        setTimeout(() => navigate("/login"), 1000);
        } else {
        toast.error(res.data?.message || "Failed to reset password");
        }
     
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const email = localStorage.getItem("reset-email");
      if (!email) return toast.error("Missing email");

      await adminApi.resendOtp(email);
      toast.success("New OTP sent!");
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

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 px-4">
      <div className="bg-white shadow-xl rounded-3xl p-8 max-w-md w-full text-center">

        {!otpVerified ? (
          <>
            <h2 className="text-3xl font-semibold mb-4">Verify OTP</h2>
            <p className="text-gray-500 mb-6">Enter the 6-digit OTP sent to your email</p>

            <div className="flex justify-center gap-2 mb-6">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  type="text"
                  maxLength="1"
                  value={digit}
                  onChange={(e) => handleChange(e, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  ref={(el) => (inputsRef.current[index] = el)}
                  className="w-12 h-12 text-center text-xl border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              ))}
            </div>

            <p className="text-sm mb-4">
              Time left:{" "}
              <span className={isExpired ? "text-red-600" : "text-green-600"}>
                {isExpired ? "Expired" : formatTime()}
              </span>
            </p>

            <button
              onClick={handleSubmitOTP}
              disabled={loading || isExpired}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>

            <p className="mt-4 text-sm">
              Didn't receive OTP?{" "}
              <span
                onClick={isExpired ? handleResend : undefined}
                className={`${
                  isExpired ? "text-blue-600 cursor-pointer" : "text-gray-400"
                }`}
              >
                Resend
              </span>
            </p>
          </>
        ) : (
          <>
            <h2 className="text-3xl font-semibold mb-4">Set New Password</h2>
            <p className="text-gray-500 mb-6">Enter your new password below</p>

            <input
              type="password"
              placeholder="New Password"
              className="w-full mb-3 px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <input
              type="password"
              placeholder="Confirm Password"
              className="w-full mb-6 px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <button
              onClick={handlePasswordSubmit}
              disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default PassResetOTP;

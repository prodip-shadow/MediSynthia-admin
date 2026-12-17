import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, ArrowLeft, Loader2 } from "lucide-react";
import { adminApi } from "../api/adminApi";
import toast from "react-hot-toast";

export default function ChangePasswordPage() {
  const [email, setEmail] = useState(localStorage.getItem("email") || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password || !confirmPassword) {
      toast.error("Both password fields are required");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      const resetToken = sessionStorage.getItem("reset_token");
      if (!resetToken) {
        toast.error("Please verify your reset OTP first");
        navigate("/forget-password");
        return;
      }

      const res = await adminApi.changePassword(email.trim().toLowerCase(), {
        password,
        confirmPassword,
        resetToken,
      });

      if (res.data?.success) {
        sessionStorage.removeItem("otp_sent_reset");
        sessionStorage.removeItem("reset_token");
        toast.success("Password updated successfully");
        navigate("/login");
      } else {
        toast.error(res.data?.message || "Failed to update password");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Error updating password");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full h-10 px-3 bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.12] dark:border-white/[0.12] rounded-[8px] text-[14px] text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981] transition-colors duration-150";

  const labelClass =
    "block text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5";

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center p-4">
      <div className="max-w-[420px] w-full bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[16px] p-6 sm:p-8">
        <div className="mb-6">
          <div className="w-10 h-10 rounded-[10px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center mb-4">
            <Lock
              className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
              strokeWidth={1.5}
            />
          </div>
          <h1 className="text-[22px] font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed]">
            Change password
          </h1>
          <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] mt-1.5 leading-relaxed">
            Enter your email and create a secure new password for your account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>Admin email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@medisynthia.com"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>New password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Confirm new password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] rounded-[8px] text-[14px] font-medium hover:opacity-90 transition-opacity duration-150 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                <span>Updating...</span>
              </>
            ) : (
              "Update password"
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-neutral-900/[0.08] dark:border-white/[0.08] text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Back to login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

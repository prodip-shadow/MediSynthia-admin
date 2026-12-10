import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, ArrowLeft, Loader2, KeyRound } from "lucide-react";
import { adminApi } from "../api/adminApi";
import { toast } from "react-toastify";

export default function ForgetPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please enter your admin email");
      return;
    }

    try {
      setLoading(true);
      const res = await adminApi.forgetPassword({
        email: email.trim().toLowerCase(),
      });
      if (res.data?.success) {
        toast.success("Password reset code sent to your email");
        localStorage.setItem("reset-email", email.trim().toLowerCase());
        sessionStorage.setItem("otp_sent_reset", "true");
        setTimeout(() => {
          navigate("/pass-reset");
        }, 600);
      } else {
        toast.error(res.data?.message || "Failed to send reset code");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Error requesting password reset");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center p-4">
      <div className="max-w-[420px] w-full bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[16px] p-6 sm:p-8">
        <div className="mb-6">
          <div className="w-10 h-10 rounded-[10px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center mb-4">
            <KeyRound
              className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
              strokeWidth={1.5}
            />
          </div>
          <h1 className="text-[22px] font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed]">
            Forgot password
          </h1>
          <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] mt-1.5 leading-relaxed">
            Enter your admin email address and we will send a 6-digit security
            code to reset your password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Admin email
            </label>
            <div className="relative">
              <Mail
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373] dark:text-[#85858b]"
                strokeWidth={1.5}
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@medisynthia.com"
                className="w-full h-10 pl-9 pr-3 bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.12] dark:border-white/[0.12] rounded-[8px] text-[14px] text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981] transition-colors duration-150"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] rounded-[8px] text-[14px] font-medium hover:opacity-90 transition-opacity duration-150 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                <span>Sending code...</span>
              </>
            ) : (
              "Send reset code"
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

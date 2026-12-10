import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { adminApi } from "../api/adminApi";
import { MailCheck, RefreshCcw } from "lucide-react";

const RegisterAdminInfo = () => {
  const [loading, setLoading] = useState(false);
  const [superAdminEmail] = useState(() =>
    localStorage.getItem("superAdminEmail")
  );

  useEffect(() => {
    localStorage.removeItem("superAdminEmail");
  }, []);

  const handleResendEmail = async () => {
    try {
      setLoading(true);
      const email = localStorage.getItem("email");
      const res = await adminApi.resendEmail(email);

      if (res.data?.success) {
        toast.success("Verification email resent successfully");
      } else {
        toast.error(res.data?.message || "Failed to resend email");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-[#141415] px-4">
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] max-w-[420px] w-full rounded-[16px] p-6 sm:p-8">
        <div className="w-10 h-10 rounded-[10px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center mb-4">
          <MailCheck
            className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
            strokeWidth={1.5}
          />
        </div>

        <h1 className="text-[22px] font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed] mb-1.5">
          Verification required
        </h1>

        <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] leading-relaxed mb-5">
          A verification email has been sent to the Super Admin. Please wait
          until your account is approved.
        </p>

        <div className="bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] p-3.5 mb-5">
          <p className="text-[12px] font-medium text-[#737373] dark:text-[#85858b] mb-1">
            Super Admin email
          </p>
          <p className="font-mono text-[13px] text-[#171717] dark:text-[#ededed] break-all">
            {superAdminEmail || "Assigned Super Admin"}
          </p>
        </div>

        <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-3">
          Did not receive the email?
        </p>

        <button
          type="button"
          onClick={handleResendEmail}
          disabled={loading}
          className="w-full h-10 flex items-center justify-center gap-2 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[14px] font-medium hover:opacity-90 transition-opacity duration-150 disabled:opacity-50"
        >
          {loading ? (
            "Resending..."
          ) : (
            <>
              <RefreshCcw className="w-4 h-4" strokeWidth={1.5} />
              <span>Resend verification email</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default RegisterAdminInfo;

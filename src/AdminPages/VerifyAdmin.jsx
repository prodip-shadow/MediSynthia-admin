import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ShieldCheck, AlertCircle, Loader2 } from "lucide-react";
import { adminApi } from "../api/adminApi";
import { StatusDot } from "../components/AdminUI.jsx";

const VerifyAdmin = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [message, setMessage] = useState("Verifying admin account...");
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const verifyAdmin = async () => {
      if (!token) {
        setMessage("No verification token found in URL");
        setStatus("error");
        return;
      }

      try {
        const res = await adminApi.verifyWithToken(token);
        if (res?.data?.success === true) {
          setMessage(res.data.message || "Admin verified successfully");
          localStorage.removeItem("email");
          setStatus("success");
          toast.success(res.data.message);

          setTimeout(() => {
            navigate("/login");
          }, 3000);
        }
      } catch (err) {
        console.error(err);
        setMessage(err.response?.data?.message || "Verification failed");
        setStatus("error");
        toast.error("Verification failed");
      }
    };

    verifyAdmin();
  }, [token, navigate]);

  const statusMeta = {
    loading: {
      tone: "neutral",
      label: "Verifying",
      icon: (
        <Loader2
          className="w-4 h-4 text-[#525252] dark:text-[#a1a1a6] animate-spin"
          strokeWidth={1.5}
        />
      ),
    },
    success: {
      tone: "success",
      label: "Verified",
      icon: (
        <ShieldCheck
          className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
          strokeWidth={1.5}
        />
      ),
    },
    error: {
      tone: "danger",
      label: "Failed",
      icon: (
        <AlertCircle
          className="w-4 h-4 text-[#dc2626] dark:text-[#e5484d]"
          strokeWidth={1.5}
        />
      ),
    },
  };

  const current = statusMeta[status] || statusMeta.loading;

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#fafafa] dark:bg-[#141415] px-4">
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[16px] p-6 sm:p-8 max-w-[420px] w-full">
        <div className="flex items-center justify-between mb-5">
          <div className="w-10 h-10 rounded-[10px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center">
            {current.icon}
          </div>
          <StatusDot tone={current.tone} label={current.label} />
        </div>

        <h1 className="text-[20px] font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed] mb-2">
          {message}
        </h1>

        {status === "loading" && (
          <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            Validating verification token with the server.
          </p>
        )}
        {status === "success" && (
          <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            You will be redirected to the login page shortly.
          </p>
        )}
        {status === "error" && (
          <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            Please try again or contact support.
          </p>
        )}

        {status !== "loading" && (
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="mt-6 w-full h-10 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[14px] font-medium hover:opacity-90 transition-opacity duration-150"
          >
            Go to login
          </button>
        )}
      </div>
    </div>
  );
};

export default VerifyAdmin;

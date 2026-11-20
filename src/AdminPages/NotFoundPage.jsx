import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-[#141415] px-4">
      <div className="max-w-[420px] w-full bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[16px] p-6 sm:p-8">
        <p className="font-mono tabular-nums text-[40px] font-medium leading-none tracking-[-0.03em] text-[#171717] dark:text-[#ededed] mb-3">
          404
        </p>
        <h1 className="text-[20px] font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed] mb-1.5">
          Page not found
        </h1>
        <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] leading-relaxed mb-6">
          The page you are looking for does not exist or has been moved.
        </p>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[14px] font-medium hover:opacity-90 transition-opacity duration-150"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>Go back home</span>
        </button>
      </div>
    </div>
  );
}

export default NotFoundPage;

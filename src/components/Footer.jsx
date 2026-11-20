// src/components/Footer.jsx
import React from "react";

export default function AdminFooter() {
  return (
    <footer className="mt-auto w-full border-t border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#525252] dark:text-[#a1a1a6]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row justify-between items-center gap-3 text-[12px]">
        <div className="flex items-center gap-5">
          <a
            href="#"
            className="hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            Privacy policy
          </a>
          <a
            href="#"
            className="hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            Terms of service
          </a>
          <a
            href="#"
            className="hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            Support
          </a>
        </div>

        <p className="font-mono text-[12px] text-[#737373] dark:text-[#85858b]">
          © {new Date().getFullYear()} MediSynthia Admin
        </p>
      </div>
    </footer>
  );
}

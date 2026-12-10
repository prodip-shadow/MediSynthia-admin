import React from "react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const DRAWER_EASE = [0.22, 1, 0.36, 1];

/**
 * Standard full-width responsive page container with consistent edge padding.
 */
export function PageContainer({ children, className = "" }) {
  return (
    <div
      className={`w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-6 sm:py-8 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Quiet page header with sentence-case title, optional syncing indicator, subtitle, and actions.
 */
export function PageHeader({ title, subtitle, syncing = false, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-[24px] sm:text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-[#171717] dark:text-[#ededed]">
            {title}
          </h1>
          {syncing && (
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#737373] dark:text-[#85858b]">
              Syncing
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-[14px] text-[#525252] dark:text-[#a1a1a6] mt-1.5">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

/**
 * Quiet status indicator with 6px dot and monospace label.
 */
export function StatusDot({ tone = "neutral", label }) {
  const tones = {
    success: {
      dot: "bg-[#16a34a] dark:bg-[#4cc38a]",
      text: "text-[#16a34a] dark:text-[#4cc38a]",
    },
    danger: {
      dot: "bg-[#dc2626] dark:bg-[#e5484d]",
      text: "text-[#dc2626] dark:text-[#e5484d]",
    },
    warning: {
      dot: "bg-[#d97706] dark:bg-[#f59e0b]",
      text: "text-[#d97706] dark:text-[#f59e0b]",
    },
    info: {
      dot: "bg-[#059669] dark:bg-[#10b981]",
      text: "text-[#059669] dark:text-[#10b981]",
    },
    neutral: {
      dot: "bg-[#737373] dark:bg-[#85858b]",
      text: "text-[#525252] dark:text-[#a1a1a6]",
    },
  };
  const current = tones[tone] || tones.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[12px] ${current.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${current.dot}`} />
      <span>{label}</span>
    </span>
  );
}

/**
 * Clean surface modal with hairline border and accessible close button.
 */
export function ModalShell({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = "max-w-2xl",
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: DRAWER_EASE }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45"
          />
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16, ease: DRAWER_EASE }}
            style={{ willChange: "transform, opacity" }}
            className={`relative bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[16px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-none w-full ${maxWidth} max-h-[90vh] overflow-hidden flex flex-col`}
          >
            <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
              <h2 className="text-[16px] font-medium text-[#171717] dark:text-[#ededed]">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:bg-neutral-900/[0.05] dark:hover:bg-white/[0.06] transition-colors duration-150"
                aria-label="Close"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="overflow-y-auto p-4 sm:p-6 flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * Right-side drawer sidebar with smooth slide animation and scrollable body.
 */
export function DrawerShell({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  width = "max-w-md",
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: DRAWER_EASE }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40"
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.18, ease: DRAWER_EASE }}
            style={{ willChange: "transform" }}
            className={`relative w-full ${width} h-full bg-white dark:bg-[#19191b] border-l border-neutral-900/[0.08] dark:border-white/[0.08] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-none flex flex-col`}
          >
            <div className="flex items-start justify-between gap-4 px-4 sm:px-6 py-4 border-b border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] shrink-0">
              <div>
                <h2 className="text-[16px] font-medium text-[#171717] dark:text-[#ededed]">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[12px] text-[#737373] dark:text-[#85858b] mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:bg-neutral-900/[0.05] dark:hover:bg-white/[0.06] transition-colors duration-150 shrink-0"
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="overflow-y-auto p-4 sm:p-6 flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

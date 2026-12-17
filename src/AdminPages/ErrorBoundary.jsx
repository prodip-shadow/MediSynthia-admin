import React from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Caught by ErrorBoundary:", error, errorInfo);
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  resetError = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return <ErrorFallback resetError={this.resetError} />;
    }

    return this.props.children;
  }
}

function ErrorFallback({ resetError }) {
  const navigate = useNavigate();

  const handleGoHome = () => {
    resetError();
    navigate("/");
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#fafafa] dark:bg-[#141415] px-4">
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[16px] p-6 sm:p-8 max-w-[440px] w-full">
        <div className="w-10 h-10 rounded-[10px] bg-[#dc2626]/[0.08] dark:bg-[#e5484d]/10 border border-[#dc2626]/20 dark:border-[#e5484d]/25 flex items-center justify-center mb-4">
          <AlertTriangle
            className="w-4 h-4 text-[#dc2626] dark:text-[#e5484d]"
            strokeWidth={1.5}
          />
        </div>

        <h1 className="text-[20px] font-medium tracking-[-0.02em] text-[#171717] dark:text-[#ededed] mb-1.5">
          Something went wrong
        </h1>
        <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] leading-relaxed mb-6">
          An unexpected error occurred while rendering this view. Refresh the
          page or return home.
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex-1 h-10 inline-flex items-center justify-center gap-2 px-4 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[14px] font-medium hover:opacity-90 transition-opacity duration-150"
          >
            <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
            <span>Refresh page</span>
          </button>
          <button
            type="button"
            onClick={handleGoHome}
            className="flex-1 h-10 inline-flex items-center justify-center gap-2 px-4 rounded-[8px] border border-neutral-900/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] text-[14px] font-medium hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
          >
            <Home className="w-4 h-4" strokeWidth={1.5} />
            <span>Go home</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ErrorBoundary;

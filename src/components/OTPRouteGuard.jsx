import React, { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "react-hot-toast";

/**
 * OTPRouteGuard - Protects OTP verification pages
 * Prevents direct navigation to OTP pages without sending OTP first
 *
 * Usage: <OTPRouteGuard><VerifyLoginOTP /></OTPRouteGuard>
 */
const OTPRouteGuard = ({ children, type = "login" }) => {
  // Check if OTP was actually sent
  // Keys: "otp_sent_login" for login OTP, "otp_sent_reset" for password reset
  const otpSentKey = type === "login" ? "otp_sent_login" : "otp_sent_reset";
  const isOTPSent = sessionStorage.getItem(otpSentKey);

  useEffect(() => {
    if (!isOTPSent) {
      toast.error("Please request an OTP first");
    }
  }, [isOTPSent]);

  if (!isOTPSent) {
    // Redirect based on OTP type
    const redirectPath = type === "login" ? "/login" : "/forget-password";
    return <Navigate to={redirectPath} replace />;
  }

  return children;
};

export default OTPRouteGuard;

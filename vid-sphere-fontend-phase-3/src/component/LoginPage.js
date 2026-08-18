import React, { useState, useRef } from "react";
import Cookies from "js-cookie";
import { useNavigate, Link } from "react-router-dom";
import OtpInput from "./OtpInput";
import useCountdown from "../hooks/useCountdown";
import usePageTitle from "../hooks/usePageTitle";
import { AUTH_BASE_URL, USER_BASE_URL, OTP_DURATION_SECONDS } from "../config/api";
import "./css/AuthShared.css";
import "./css/LoginPage.css";

const LoginPage = () => {
  const [view, setView] = useState("login"); // 'login' | 'forgot'
  usePageTitle(view === "forgot" ? "Reset Password" : "Sign In");

  /* ---------------- normal login state (unchanged logic) ---------------- */
  const [formData, setFormData] = useState({
    user: "",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  /* ---------------- forgot-password flow state ---------------- */
  const [fpStep, setFpStep] = useState(1);
  const [fpEmail, setFpEmail] = useState("");
  const [fpOtp, setFpOtp] = useState("");
  const [fpPassword, setFpPassword] = useState("");
  const [fpConfirmPassword, setFpConfirmPassword] = useState("");
  const [fpErrors, setFpErrors] = useState({});
  const [fpMessage, setFpMessage] = useState(null);
  const [fpLoading, setFpLoading] = useState(false);
  const [fpResending, setFpResending] = useState(false);
  const fpTimer = useCountdown(OTP_DURATION_SECONDS);

  const navigate = useNavigate();
  const formRef = useRef(null);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.user.trim()) errs.user = "Email or Username is required";
    if (!formData.password) errs.password = "Password is required";
    return errs;
  };

  const scrollToTop = () => {
    if (formRef.current) {
      formRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    setMessage(null);

    if (Object.keys(errs).length === 0) {
      const body = {
        ...(formData.user.includes("@gmail.")
          ? { email: formData.user, username: "" }
          : { email: "", username: formData.user }),
        password: formData.password,
      };

      setLoading(true);
      try {
        const response = await fetch(`${USER_BASE_URL}/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        });

        const result = await response.json();
        if (response.ok && result.success) {
          const userId = result.data.user._id;

          // The actual auth tokens live in httpOnly cookies the backend
          // already set on this response (see Set-Cookie headers) - they're
          // deliberately unreadable by JS and sent automatically on future
          // requests via credentials:'include'. We only keep a plain,
          // non-sensitive userId cookie here for the frontend's own use
          // (ProtectedRoute's logged-in check, "my channel" lookups, etc).
          Cookies.set("userId", userId, {
            expires: 10,
          });

          setMessage({
            type: "success",
            text: "Login successful! Redirecting...",
          });
          scrollToTop();
          setTimeout(() => {
            navigate("/"); // Change to your dashboard/home route if needed
          }, 1500);
        } else {
          const errorMsg =
            result.message || "Invalid credentials. Please try again.";
          setMessage({ type: "error", text: errorMsg });
          scrollToTop();
        }
      } catch (error) {
        console.error("Login error:", error);
        setMessage({
          type: "error",
          text: "Network error. Please try again later.",
        });
        scrollToTop();
      } finally {
        setLoading(false);
      }
    } else {
      scrollToTop(); // Scroll up if validation fails
    }
  };

  /* ---------------- forgot password: helpers ---------------- */
  const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const resetForgotFlow = () => {
    setView("login");
    setFpStep(1);
    setFpEmail("");
    setFpOtp("");
    setFpPassword("");
    setFpConfirmPassword("");
    setFpErrors({});
    setFpMessage(null);
    fpTimer.stop();
  };

  const openForgotFlow = () => {
    setMessage(null);
    setView("forgot");
    setFpStep(1);
    setFpEmail("");
    setFpOtp("");
    setFpPassword("");
    setFpConfirmPassword("");
    setFpErrors({});
    setFpMessage(null);
  };

  /* ---------------- forgot password: step 1 send OTP ---------------- */
  const handleFpSendOtp = async (e) => {
    e.preventDefault();
    if (!isValidEmail(fpEmail)) {
      setFpErrors({ email: "Enter a valid email address" });
      return;
    }
    setFpErrors({});
    setFpMessage(null);
    setFpLoading(true);
    try {
      const response = await fetch(`${AUTH_BASE_URL}/forget-password-otp-send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fpEmail }),
      });
      const result = await response.json();
      if (response.ok && result.success) {
        setFpOtp("");
        setFpStep(2);
        fpTimer.start(OTP_DURATION_SECONDS);
        setFpMessage({ type: "success", text: "OTP sent! Check your inbox." });
      } else {
        setFpMessage({ type: "error", text: result.message || "Failed to send OTP." });
      }
    } catch (err) {
      setFpMessage({ type: "error", text: "Network error. Please try again later." });
    } finally {
      setFpLoading(false);
    }
  };

  /* ---------------- forgot password: step 2 verify OTP ---------------- */
  const handleFpVerifyOtp = async (e) => {
    e.preventDefault();
    if (fpOtp.length !== 6) {
      setFpMessage({ type: "error", text: "Enter the complete 6-digit OTP." });
      return;
    }
    setFpMessage(null);
    setFpLoading(true);
    try {
      const response = await fetch(`${AUTH_BASE_URL}/forget-password-otp-verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fpEmail, otp: fpOtp }),
      });
      const result = await response.json();
      if (response.ok && result.success) {
        fpTimer.stop();
        setFpMessage(null);
        setFpStep(3);
      } else {
        setFpMessage({ type: "error", text: result.message || "Invalid or expired OTP." });
      }
    } catch (err) {
      setFpMessage({ type: "error", text: "Network error. Please try again later." });
    } finally {
      setFpLoading(false);
    }
  };

  const handleFpResendOtp = async () => {
    setFpResending(true);
    setFpMessage(null);
    try {
      const response = await fetch(`${AUTH_BASE_URL}/forget-password-otp-send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fpEmail }),
      });
      const result = await response.json();
      if (response.ok && result.success) {
        setFpOtp("");
        fpTimer.start(OTP_DURATION_SECONDS);
        setFpMessage({ type: "success", text: "A new OTP has been sent." });
      } else {
        setFpMessage({ type: "error", text: result.message || "Failed to resend OTP." });
      }
    } catch (err) {
      setFpMessage({ type: "error", text: "Network error. Please try again later." });
    } finally {
      setFpResending(false);
    }
  };

  /* ---------------- forgot password: step 3 set new password ---------------- */
  const handleFpResetPassword = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!fpPassword) errs.password = "Password is required";
    else if (fpPassword.length < 6) errs.password = "Password must be at least 6 characters";
    if (!fpConfirmPassword) errs.confirmPassword = "Confirm your password";
    else if (fpPassword !== fpConfirmPassword) errs.confirmPassword = "Passwords do not match";
    setFpErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setFpMessage(null);
    setFpLoading(true);
    try {
      const response = await fetch(`${AUTH_BASE_URL}/forget-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fpEmail, password: fpPassword }),
      });
      const result = await response.json();
      if (response.ok && result.success) {
        setFpMessage({ type: "success", text: "Password reset! You can now sign in." });
        setTimeout(() => {
          resetForgotFlow();
        }, 1800);
      } else {
        setFpMessage({ type: "error", text: result.message || "Failed to reset password." });
      }
    } catch (err) {
      setFpMessage({ type: "error", text: "Network error. Please try again later." });
    } finally {
      setFpLoading(false);
    }
  };

  const fpDotClass = (dotStep) => {
    if (dotStep < fpStep) return "vs-step-dot done";
    if (dotStep === fpStep) return "vs-step-dot active";
    return "vs-step-dot";
  };

  /* ================= RENDER: FORGOT PASSWORD VIEW ================= */
  if (view === "forgot") {
    return (
      <div className="vs-auth-page">
        <div className="vs-auth-card">
          <div className="vs-auth-logo">
            <img src="/logo.png" alt="VidSphere logo" />
          </div>
          <h1 className="vs-auth-title">Reset your password</h1>
          <p className="vs-auth-subtitle">
            {fpStep === 1 && "Enter your account email"}
            {fpStep === 2 && "Verify the OTP sent to your inbox"}
            {fpStep === 3 && "Choose a new password"}
          </p>

          <div className="vs-step-dots">
            <span className={fpDotClass(1)} />
            <span className={fpDotClass(2)} />
            <span className={fpDotClass(3)} />
          </div>

          {fpMessage && (
            <div className={`vs-message vs-message-${fpMessage.type}`} role="alert">
              {fpMessage.text}
            </div>
          )}

          {fpStep === 1 && (
            <form className="vs-step-panel" onSubmit={handleFpSendOtp} noValidate>
              <div className="vs-field">
                <label htmlFor="fp-email">
                  Email<span className="vs-required">*</span>
                </label>
                <input
                  id="fp-email"
                  type="email"
                  placeholder="you@example.com"
                  value={fpEmail}
                  onChange={(e) => setFpEmail(e.target.value)}
                  className={fpErrors.email ? "vs-input-error" : ""}
                  autoFocus
                />
                {fpErrors.email && <p className="vs-error-msg">{fpErrors.email}</p>}
              </div>

              <button type="submit" className="vs-btn-primary" disabled={fpLoading}>
                {fpLoading && <span className="vs-spinner" />}
                {fpLoading ? "Sending OTP..." : "Send OTP"}
              </button>

              <button type="button" className="vs-btn-ghost" onClick={resetForgotFlow}>
                Back to Login
              </button>
            </form>
          )}

          {fpStep === 2 && (
            <form className="vs-step-panel" onSubmit={handleFpVerifyOtp} noValidate>
              <p className="vs-otp-hint">
                Enter the 6-digit code sent to <strong>{fpEmail}</strong>
              </p>

              <OtpInput value={fpOtp} onChange={setFpOtp} disabled={fpLoading} autoFocus />

              <div className="vs-timer-wrap">
                <div
                  className={`vs-timer-ring ${fpTimer.isDanger ? "vs-timer-danger" : ""}`}
                  style={{ "--pct": fpTimer.percent }}
                >
                  <span>{fpTimer.formatted}</span>
                </div>
                <span className="vs-timer-caption">
                  {fpTimer.isExpired ? "OTP expired" : "Time remaining"}
                </span>
              </div>

              <button type="submit" className="vs-btn-primary" disabled={fpLoading || fpOtp.length !== 6}>
                {fpLoading && <span className="vs-spinner" />}
                {fpLoading ? "Verifying..." : "Verify OTP"}
              </button>

              <div className="vs-links-row" style={{ justifyContent: "center", gap: 18, marginTop: 14 }}>
                <button
                  type="button"
                  className="vs-link-btn"
                  onClick={handleFpResendOtp}
                  disabled={!fpTimer.isExpired || fpResending}
                >
                  {fpResending ? "Resending..." : "Resend OTP"}
                </button>
                <button
                  type="button"
                  className="vs-link-btn"
                  onClick={() => {
                    setFpStep(1);
                    setFpOtp("");
                    fpTimer.stop();
                    setFpMessage(null);
                  }}
                >
                  Change email
                </button>
              </div>

              <button type="button" className="vs-btn-ghost" onClick={resetForgotFlow}>
                Back to Login
              </button>
            </form>
          )}

          {fpStep === 3 && (
            <form className="vs-step-panel" onSubmit={handleFpResetPassword} noValidate>
              <div className="vs-field">
                <label htmlFor="fp-password">
                  New Password<span className="vs-required">*</span>
                </label>
                <input
                  id="fp-password"
                  type="password"
                  placeholder="Enter new password"
                  value={fpPassword}
                  onChange={(e) => setFpPassword(e.target.value)}
                  className={fpErrors.password ? "vs-input-error" : ""}
                  autoFocus
                />
                {fpErrors.password && <p className="vs-error-msg">{fpErrors.password}</p>}
              </div>

              <div className="vs-field">
                <label htmlFor="fp-confirm-password">
                  Confirm Password<span className="vs-required">*</span>
                </label>
                <input
                  id="fp-confirm-password"
                  type="password"
                  placeholder="Re-enter new password"
                  value={fpConfirmPassword}
                  onChange={(e) => setFpConfirmPassword(e.target.value)}
                  className={fpErrors.confirmPassword ? "vs-input-error" : ""}
                />
                {fpErrors.confirmPassword && <p className="vs-error-msg">{fpErrors.confirmPassword}</p>}
              </div>

              <button type="submit" className="vs-btn-primary" disabled={fpLoading}>
                {fpLoading && <span className="vs-spinner" />}
                {fpLoading ? "Saving..." : "Reset Password"}
              </button>

              <button type="button" className="vs-btn-ghost" onClick={resetForgotFlow}>
                Back to Login
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  /* ================= RENDER: NORMAL LOGIN VIEW ================= */
  return (
    <div className="vs-auth-page">
      <div className="vs-auth-card" ref={formRef}>
        <div className="vs-auth-logo">
          <img src="/logo.png" alt="VidSphere logo" />
        </div>
        <h1 className="vs-auth-title">Welcome back</h1>
        <p className="vs-auth-subtitle">Sign in to continue to VidSphere</p>

        <form onSubmit={handleSubmit} noValidate>
          {message && (
            <div className={`vs-message vs-message-${message.type}`} role="alert">
              {message.text}
            </div>
          )}

          <div className="vs-field">
            <label htmlFor="user">
              Email or Username<span className="vs-required">*</span>
            </label>
            <input
              id="user"
              name="user"
              type="text"
              placeholder="Enter your email or username"
              value={formData.user}
              onChange={handleChange}
              className={errors.user ? "vs-input-error" : ""}
            />
            {errors.user && <p className="vs-error-msg">{errors.user}</p>}
          </div>

          <div className="vs-field">
            <label htmlFor="password">
              Password<span className="vs-required">*</span>
            </label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              className={errors.password ? "vs-input-error" : ""}
            />
            {errors.password && <p className="vs-error-msg">{errors.password}</p>}
          </div>

          <div className="vs-links-row">
            <span />
            <button type="button" className="vs-link-btn" onClick={openForgotFlow}>
              Forgot Password?
            </button>
          </div>

          <button type="submit" className="vs-btn-primary" disabled={loading}>
            {loading && <span className="vs-spinner" />}
            {loading ? "Signing in..." : "Sign in"}
          </button>

          <p className="vs-center-text">
            Don't have an account? <Link to="/register">Sign up</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;

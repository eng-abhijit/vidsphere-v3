import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import OtpInput from './OtpInput';
import useCountdown from '../hooks/useCountdown';
import usePageTitle from '../hooks/usePageTitle';
import { AUTH_BASE_URL, OTP_DURATION_SECONDS } from '../config/api';
import './css/AuthShared.css';
import './css/RegistrationPage.css';

const RegistrationPage = () => {
  const [step, setStep] = useState(1);
  usePageTitle('Sign Up');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');

  const [formData, setFormData] = useState({
    username: '',
    fullname: '',
    password: '',
    confirmPassword: '',
    avatar: null,
    coverImage: null,
  });
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);

  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const navigate = useNavigate();
  const cardRef = useRef(null);
  const timer = useCountdown(OTP_DURATION_SECONDS);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scrollToTop = () => {
    if (cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  /* ---------------- STEP 1: send OTP ---------------- */
  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setErrors({ email: 'Enter a valid email address' });
      return;
    }
    setErrors({});
    setMessage(null);
    setLoading(true);
    try {
      const response = await fetch(`${AUTH_BASE_URL}/email-verify-otpsend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (response.ok && result.success) {
        setOtp('');
        setStep(2);
        timer.start(OTP_DURATION_SECONDS);
        setMessage({ type: 'success', text: 'OTP sent! Check your inbox.' });
      } else {
        setMessage({ type: 'error', text: result.message || 'Failed to send OTP.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Network error. Please try again later.' });
    } finally {
      setLoading(false);
      scrollToTop();
    }
  };

  /* ---------------- STEP 2: verify OTP ---------------- */
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setMessage({ type: 'error', text: 'Enter the complete 6-digit OTP.' });
      return;
    }
    setMessage(null);
    setLoading(true);
    try {
      const response = await fetch(`${AUTH_BASE_URL}/email-verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      });
      const result = await response.json();
      if (response.ok && result.success && result.data?.verification) {
        timer.stop();
        setMessage(null);
        setStep(3);
      } else if (response.ok && result.success && result.data?.verification === false) {
        setMessage({ type: 'error', text: 'OTP has expired. Please resend it.' });
      } else {
        setMessage({ type: 'error', text: result.message || 'Invalid OTP.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Network error. Please try again later.' });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setResending(true);
    setMessage(null);
    try {
      const response = await fetch(`${AUTH_BASE_URL}/email-verify-otpsend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (response.ok && result.success) {
        setOtp('');
        timer.start(OTP_DURATION_SECONDS);
        setMessage({ type: 'success', text: 'A new OTP has been sent.' });
      } else {
        setMessage({ type: 'error', text: result.message || 'Failed to resend OTP.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Network error. Please try again later.' });
    } finally {
      setResending(false);
    }
  };

  /* ---------------- STEP 3: final registration ---------------- */
  const handleFieldChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'avatar' || name === 'coverImage') {
      const file = files[0] || null;
      setFormData((prev) => ({ ...prev, [name]: file }));
      const previewUrl = file ? URL.createObjectURL(file) : null;
      if (name === 'avatar') {
        if (avatarPreview) URL.revokeObjectURL(avatarPreview);
        setAvatarPreview(previewUrl);
      } else {
        if (coverPreview) URL.revokeObjectURL(coverPreview);
        setCoverPreview(previewUrl);
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const validateStep3 = () => {
    const errs = {};
    if (!formData.username.trim()) errs.username = 'Username is required';
    if (!formData.fullname.trim()) errs.fullname = 'Full name is required';
    if (!formData.password) errs.password = 'Password is required';
    else if (formData.password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (!formData.confirmPassword) errs.confirmPassword = 'Confirm your password';
    else if (formData.password !== formData.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (!formData.avatar) errs.avatar = 'Avatar image is required';
    return errs;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const errs = validateStep3();
    setErrors(errs);
    setMessage(null);
    if (Object.keys(errs).length > 0) {
      scrollToTop();
      return;
    }

    const data = new FormData();
    data.append('username', formData.username);
    data.append('email', email);
    data.append('fullname', formData.fullname);
    data.append('password', formData.password);
    data.append('avatar', formData.avatar);
    if (formData.coverImage) data.append('coverImage', formData.coverImage);

    setLoading(true);
    try {
      const response = await fetch(`${AUTH_BASE_URL}/register`, {
        method: 'POST',
        body: data,
      });
      const result = await response.json();
      if (response.ok && result.success) {
        setMessage({ type: 'success', text: 'Registration successful! Redirecting to login...' });
        scrollToTop();
        setTimeout(() => navigate('/login'), 2200);
      } else {
        setMessage({ type: 'error', text: result.message || 'Registration failed. Please try again.' });
        scrollToTop();
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Network error. Please check your connection.' });
      scrollToTop();
    } finally {
      setLoading(false);
    }
  };

  const dotClass = (dotStep) => {
    if (dotStep < step) return 'vs-step-dot done';
    if (dotStep === step) return 'vs-step-dot active';
    return 'vs-step-dot';
  };

  return (
    <div className="vs-auth-page">
      <div className="vs-auth-card" ref={cardRef}>
        <div className="vs-auth-logo">
          <img src="/logo.png" alt="VidSphere logo" />
        </div>
        <h1 className="vs-auth-title">Create your account</h1>
        <p className="vs-auth-subtitle">
          {step === 1 && 'Start with your email address'}
          {step === 2 && 'Verify the OTP sent to your inbox'}
          {step === 3 && 'Complete your profile'}
        </p>

        <div className="vs-step-dots">
          <span className={dotClass(1)} />
          <span className={dotClass(2)} />
          <span className={dotClass(3)} />
        </div>

        {message && (
          <div className={`vs-message vs-message-${message.type}`} role="alert">
            {message.text}
          </div>
        )}

        {step === 1 && (
          <form className="vs-step-panel" onSubmit={handleSendOtp} noValidate>
            <div className="vs-field">
              <label htmlFor="email">
                Email<span className="vs-required">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={errors.email ? 'vs-input-error' : ''}
                autoFocus
              />
              {errors.email && <p className="vs-error-msg">{errors.email}</p>}
            </div>

            <button type="submit" className="vs-btn-primary" disabled={loading}>
              {loading && <span className="vs-spinner" />}
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>

            <p className="vs-center-text">
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          </form>
        )}

        {step === 2 && (
          <form className="vs-step-panel" onSubmit={handleVerifyOtp} noValidate>
            <p className="vs-otp-hint">
              Enter the 6-digit code sent to <strong>{email}</strong>
            </p>

            <OtpInput value={otp} onChange={setOtp} disabled={loading} autoFocus />

            <div className="vs-timer-wrap">
              <div className={`vs-timer-ring ${timer.isDanger ? 'vs-timer-danger' : ''}`} style={{ '--pct': timer.percent }}>
                <span>{timer.formatted}</span>
              </div>
              <span className="vs-timer-caption">
                {timer.isExpired ? 'OTP expired' : 'Time remaining'}
              </span>
            </div>

            <button type="submit" className="vs-btn-primary" disabled={loading || otp.length !== 6}>
              {loading && <span className="vs-spinner" />}
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>

            <div className="vs-links-row" style={{ justifyContent: 'center', gap: 18, marginTop: 14 }}>
              <button
                type="button"
                className="vs-link-btn"
                onClick={handleResendOtp}
                disabled={!timer.isExpired || resending}
              >
                {resending ? 'Resending...' : 'Resend OTP'}
              </button>
              <button
                type="button"
                className="vs-link-btn"
                onClick={() => {
                  setStep(1);
                  setOtp('');
                  timer.stop();
                  setMessage(null);
                }}
              >
                Change email
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form className="vs-step-panel" onSubmit={handleRegister} noValidate>
            <div className="vs-field">
              <label htmlFor="username">
                Username<span className="vs-required">*</span>
              </label>
              <input
                id="username"
                name="username"
                type="text"
                placeholder="Choose a username"
                value={formData.username}
                onChange={handleFieldChange}
                className={errors.username ? 'vs-input-error' : ''}
              />
              {errors.username && <p className="vs-error-msg">{errors.username}</p>}
            </div>

            <div className="vs-field">
              <label htmlFor="fullname">
                Full Name<span className="vs-required">*</span>
              </label>
              <input
                id="fullname"
                name="fullname"
                type="text"
                placeholder="Your full name"
                value={formData.fullname}
                onChange={handleFieldChange}
                className={errors.fullname ? 'vs-input-error' : ''}
              />
              {errors.fullname && <p className="vs-error-msg">{errors.fullname}</p>}
            </div>

            <div className="vs-field">
              <label htmlFor="password">
                Password<span className="vs-required">*</span>
              </label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="Create a password"
                value={formData.password}
                onChange={handleFieldChange}
                className={errors.password ? 'vs-input-error' : ''}
              />
              {errors.password && <p className="vs-error-msg">{errors.password}</p>}
            </div>

            <div className="vs-field">
              <label htmlFor="confirmPassword">
                Confirm Password<span className="vs-required">*</span>
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={handleFieldChange}
                className={errors.confirmPassword ? 'vs-input-error' : ''}
              />
              {errors.confirmPassword && <p className="vs-error-msg">{errors.confirmPassword}</p>}
            </div>

            <div className="vs-field">
              <label>
                Avatar<span className="vs-required">*</span>
              </label>
              <div className="vs-upload-row">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Avatar preview" className="vs-upload-preview" />
                ) : (
                  <div className="vs-upload-placeholder">+</div>
                )}
                <div className="vs-upload-btn-wrap">
                  <label className="vs-upload-btn">
                    Choose image
                    <input type="file" name="avatar" accept="image/*" onChange={handleFieldChange} />
                  </label>
                  {formData.avatar && <span className="vs-upload-filename">{formData.avatar.name}</span>}
                </div>
              </div>
              {errors.avatar && <p className="vs-error-msg">{errors.avatar}</p>}
            </div>

            <div className="vs-field">
              <label>Cover Image (optional)</label>
              <div className="vs-upload-row">
                {coverPreview ? (
                  <img src={coverPreview} alt="Cover preview" className="vs-upload-preview vs-cover-preview" />
                ) : (
                  <div className="vs-upload-placeholder vs-cover-preview">+</div>
                )}
                <div className="vs-upload-btn-wrap">
                  <label className="vs-upload-btn">
                    Choose image
                    <input type="file" name="coverImage" accept="image/*" onChange={handleFieldChange} />
                  </label>
                  {formData.coverImage && <span className="vs-upload-filename">{formData.coverImage.name}</span>}
                </div>
              </div>
            </div>

            <button type="submit" className="vs-btn-primary" disabled={loading}>
              {loading && <span className="vs-spinner" />}
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default RegistrationPage;

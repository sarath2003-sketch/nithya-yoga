import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  AtSign,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Camera,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  LogIn,
  UserPlus,
  Globe,
  KeyRound,
  ArrowLeft,
  Clock,
  CheckCircle2,
  Smartphone
} from 'lucide-react';
import {
  loginUserAccount,
  registerUserAccount,
  requestAccountOtp,
  verifyAccountOtp,
  resetAccountPassword
} from '../utils/accounts';

function compressAvatarFile(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const size = 180;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        } catch (_) {
          resolve(ev.target.result);
        }
      };
      img.onerror = () => resolve(ev.target.result);
      img.src = ev.target.result;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

function formatTimerMMSS(totalSec) {
  const s = Math.max(0, Number(totalSec) || 0);
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function AuthGateScreen({ onAuthenticated, lang = 'en', setLang }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatar, setAvatar] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const fileRef = useRef(null);

  // OTP & Multi-Step Verification States
  const [otpChannel, setOtpChannel] = useState('sms'); // 'sms' | 'email'
  const [regStep, setRegStep] = useState(1); // 1 = Form Details, 2 = Enter OTP
  const [resetStep, setResetStep] = useState(1); // 1 = Lookup, 2 = Enter OTP & New Password
  const [loginOtpChallenge, setLoginOtpChallenge] = useState(null); // { channel, maskedTarget, targetPhone, targetEmail }

  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [otpMeta, setOtpMeta] = useState(null); // { maskedTarget, previewCode, deliveredVia, target }
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(0);
  const [resendCooldownSeconds, setResendCooldownSeconds] = useState(0);

  // Reset Password Inputs
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');

  // Single 1-second tick for both Expiry Timer & Resend Cooldown
  useEffect(() => {
    if (otpExpirySeconds <= 0 && resendCooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setOtpExpirySeconds(prev => (prev > 0 ? prev - 1 : 0));
      setResendCooldownSeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpExpirySeconds, resendCooldownSeconds]);

  const clearOtpFlow = () => {
    setRegStep(1);
    setResetStep(1);
    setLoginOtpChallenge(null);
    setOtpCodeInput('');
    setOtpMeta(null);
    setOtpExpirySeconds(0);
    setResendCooldownSeconds(0);
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setSuccessMsg('');
    clearOtpFlow();
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressAvatarFile(file);
    if (compressed) setAvatar(compressed);
  };

  const triggerOtpSend = async ({ purpose, channelOverride, targetOverride }) => {
    const ch = channelOverride || otpChannel;
    const targetVal = targetOverride || (
      purpose === 'register'
        ? (ch === 'sms' ? phone : email)
        : identifier
    );
    const res = await requestAccountOtp({
      channel: ch,
      target: targetVal,
      identifier: purpose === 'register' ? targetVal : identifier,
      username,
      email,
      phone,
      purpose
    });
    setOtpMeta(res);
    setOtpCodeInput('');
    setOtpExpirySeconds(res.expiresInSeconds || 120);
    setResendCooldownSeconds(res.resendCooldownSeconds || 30);
    return res;
  };

  const handleResendOtp = async () => {
    if (resendCooldownSeconds > 0 || isLoading) return;
    setErrorMsg('');
    setIsLoading(true);
    try {
      const purpose = loginOtpChallenge
        ? 'login'
        : mode === 'forgot'
          ? 'reset'
          : 'register';
      await triggerOtpSend({
        purpose,
        channelOverride: loginOtpChallenge?.channel || otpChannel,
        targetOverride: loginOtpChallenge
          ? (loginOtpChallenge.channel === 'sms' ? loginOtpChallenge.targetPhone : loginOtpChallenge.targetEmail)
          : undefined
      });
    } catch (err) {
      setErrorMsg(err.message || 'Could not resend OTP right now.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // -----------------------------------------
    // MODE A: NEW-DEVICE LOGIN OTP CHALLENGE
    // -----------------------------------------
    if (mode === 'login' && loginOtpChallenge) {
      setIsLoading(true);
      try {
        const ch = loginOtpChallenge.channel || 'sms';
        const verified = await verifyAccountOtp({
          channel: ch,
          target: ch === 'sms' ? loginOtpChallenge.targetPhone : loginOtpChallenge.targetEmail,
          identifier,
          purpose: 'login',
          code: otpCodeInput
        });
        const res = await loginUserAccount({
          identifier,
          password,
          enforceDeviceOtp: true,
          otpVerificationToken: verified.otpVerificationToken
        });
        if (res?.user && onAuthenticated) {
          onAuthenticated(res.user);
        }
      } catch (err) {
        setErrorMsg(err.message || 'OTP verification failed.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // -----------------------------------------
    // MODE B: CREATE ACCOUNT (2-STEP WITH OTP)
    // -----------------------------------------
    if (mode === 'register') {
      if (regStep === 1) {
        if (password !== confirmPassword) {
          setErrorMsg(lang === 'ta' ? 'கடவுச்சொற்கள் பொருந்தவில்லை.' : 'Passwords do not match.');
          return;
        }
        if (password.length < 6) {
          setErrorMsg(lang === 'ta' ? 'கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.' : 'Password must be at least 6 characters.');
          return;
        }
        const digits10 = String(phone || '').replace(/\D/g, '');
        if (digits10.length < 10) {
          setErrorMsg(lang === 'ta' ? 'சரியான 10 இலக்க மொபைல் எண்ணை உள்ளிடவும்.' : 'Please enter a valid 10-digit mobile number.');
          return;
        }
        setIsLoading(true);
        try {
          await triggerOtpSend({ purpose: 'register' });
          setRegStep(2);
        } catch (err) {
          setErrorMsg(err.message || 'Failed to send verification OTP.');
        } finally {
          setIsLoading(false);
        }
        return;
      }

      // Reg Step 2: Verify OTP & Finalize Single-User Account Creation
      setIsLoading(true);
      try {
        const verified = await verifyAccountOtp({
          channel: otpChannel,
          target: otpChannel === 'sms' ? phone : email,
          purpose: 'register',
          code: otpCodeInput
        });
        const res = await registerUserAccount({
          username,
          name: fullName,
          email,
          phone,
          password,
          avatar,
          otpVerificationToken: verified.otpVerificationToken
        });
        if (res?.user && onAuthenticated) {
          onAuthenticated(res.user);
        }
      } catch (err) {
        setErrorMsg(err.message || 'Account creation failed.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // -----------------------------------------
    // MODE C: FORGOT PASSWORD RECOVERY
    // -----------------------------------------
    if (mode === 'forgot') {
      if (resetStep === 1) {
        if (!identifier.trim()) {
          setErrorMsg(lang === 'ta' ? 'உங்கள் Username, Gmail அல்லது மொபைல் எண்ணை உள்ளிடவும்.' : 'Enter your Username, Gmail ID, or Mobile Number.');
          return;
        }
        setIsLoading(true);
        try {
          await triggerOtpSend({ purpose: 'reset' });
          setResetStep(2);
        } catch (err) {
          setErrorMsg(err.message || 'Could not find account to send reset OTP.');
        } finally {
          setIsLoading(false);
        }
        return;
      }

      // Reset Step 2: Verify OTP + Save New Password
      if (resetNewPass.length < 6) {
        setErrorMsg(lang === 'ta' ? 'புதிய கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.' : 'New password must be at least 6 characters.');
        return;
      }
      if (resetNewPass !== resetConfirmPass) {
        setErrorMsg(lang === 'ta' ? 'புதிய கடவுச்சொற்கள் பொருந்தவில்லை.' : 'New passwords do not match.');
        return;
      }
      setIsLoading(true);
      try {
        const verified = await verifyAccountOtp({
          channel: otpChannel,
          target: identifier,
          identifier,
          purpose: 'reset',
          code: otpCodeInput
        });
        await resetAccountPassword({
          identifier,
          channel: otpChannel,
          otpCode: otpCodeInput,
          otpVerificationToken: verified.otpVerificationToken,
          newPassword: resetNewPass
        });
        setPassword('');
        setResetNewPass('');
        setResetConfirmPass('');
        clearOtpFlow();
        setMode('login');
        setSuccessMsg(
          lang === 'ta'
            ? 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது! இப்போது புதிய கடவுச்சொல்லுடன் உள்நுழையவும்.'
            : 'Password updated successfully! Sign in with your new password.'
        );
      } catch (err) {
        setErrorMsg(err.message || 'Password reset failed.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // -----------------------------------------
    // MODE D: STANDARD SIGN IN
    // -----------------------------------------
    setIsLoading(true);
    try {
      const res = await loginUserAccount({
        identifier,
        password,
        enforceDeviceOtp: true
      });
      if (res && res.requiresDeviceOtp) {
        setLoginOtpChallenge(res);
        setOtpChannel(res.channel || 'sms');
        try {
          await triggerOtpSend({
            purpose: 'login',
            channelOverride: res.channel || 'sms',
            targetOverride: res.channel === 'sms' ? res.targetPhone : res.targetEmail
          });
        } catch (otpErr) {
          setErrorMsg(otpErr.message || 'New device detected, please tap Resend OTP.');
        }
        return;
      }
      if (res?.user && onAuthenticated) {
        onAuthenticated(res.user);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Sign in failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderOtpVerificationPanel = ({ purposeLabel, onBackClick }) => (
    <div className="auth-otp-panel">
      <div className="auth-otp-header-row">
        <button
          type="button"
          className="auth-otp-back-btn"
          onClick={onBackClick}
        >
          <ArrowLeft size={14} />
          <span>{lang === 'ta' ? 'பின்செல்' : 'Back'}</span>
        </button>

        <span className={`auth-otp-timer-badge ${otpExpirySeconds <= 15 ? 'is-urgent' : ''}`}>
          <Clock size={13} />
          <span>{formatTimerMMSS(otpExpirySeconds)}</span>
        </span>
      </div>

      <div className="auth-otp-target-info">
        <ShieldCheck size={16} style={{ color: '#34D399', flexShrink: 0 }} />
        <div>
          <strong style={{ display: 'block', fontSize: '12.5px', color: '#F8FAFC' }}>
            {purposeLabel}
          </strong>
          <span style={{ fontSize: '11.5px', color: '#CBD5E1' }}>
            {lang === 'ta'
              ? `அனுப்பப்பட்ட முகவரி: ${otpMeta?.maskedTarget || ''}`
              : `Verification target: ${otpMeta?.maskedTarget || ''}`}
          </span>
        </div>
      </div>

      {/* Honest Preview Banner when external SMS/SMTP provider is not configured on this server/static site */}
      {otpMeta?.deliveredVia === 'preview' && otpMeta?.previewCode && (
        <div className="auth-otp-preview-box">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#FDE68A' }}>
              {lang === 'ta'
                ? '⚠️ SMS/Gmail கேட்வே இணைக்கப்படாததால் நேரடி சோதனை OTP:'
                : '⚠️ Local/Static Preview Code (No SMS/Email Gateway configured):'}
            </span>
            <button
              type="button"
              className="auth-otp-fill-btn"
              onClick={() => setOtpCodeInput(otpMeta.previewCode)}
            >
              {lang === 'ta' ? 'குறியீட்டை நிரப்பு' : 'Auto-Fill Code'}
            </button>
          </div>
          <div className="auth-otp-preview-code" data-testid="otp-preview-code">
            {otpMeta.previewCode}
          </div>
        </div>
      )}

      {otpMeta?.deliveredVia && otpMeta.deliveredVia !== 'preview' && (
        <div className="auth-otp-sent-confirmed">
          <CheckCircle2 size={14} />
          <span>
            {lang === 'ta'
              ? 'உங்கள் பதிவு செய்யப்பட்ட முகவரிக்கு OTP அனுப்பப்பட்டது!'
              : `OTP dispatched securely via ${otpMeta.deliveredVia.toUpperCase()}`}
          </span>
        </div>
      )}

      <div className="auth-gate-field">
        <label className="auth-gate-label">
          {lang === 'ta' ? '6-இலக்க OTP குறியீடு *' : 'Enter 6-Digit OTP Code *'}
        </label>
        <div className="auth-gate-input-wrap">
          <KeyRound size={16} className="auth-gate-input-icon" />
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            className="auth-gate-input auth-otp-code-input"
            placeholder="000000"
            value={otpCodeInput}
            onChange={(e) => setOtpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
          />
        </div>
      </div>

      <div className="auth-otp-resend-row">
        <span style={{ fontSize: '11.5px', color: '#94A3B8' }}>
          {otpExpirySeconds === 0
            ? (lang === 'ta' ? 'OTP நேரம் முடிந்துவிட்டது.' : 'OTP expired — please resend.')
            : (lang === 'ta' ? 'OTP கிடைக்கவில்லையா?' : "Didn't receive the code?")}
        </span>
        <button
          type="button"
          className="auth-otp-resend-btn"
          disabled={resendCooldownSeconds > 0 || isLoading}
          onClick={handleResendOtp}
        >
          <RefreshCw size={12} />
          <span>
            {resendCooldownSeconds > 0
              ? (lang === 'ta' ? `${resendCooldownSeconds}வி-ல் மீண்டும் அனுப்பு` : `Resend (${resendCooldownSeconds}s)`)
              : (lang === 'ta' ? 'OTP மீண்டும் அனுப்பு' : 'Resend OTP')}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="auth-gate-viewport">
      <div className="auth-gate-card">
        {/* Top Row: Brand Logo & Language Toggle */}
        <div className="auth-gate-topbar">
          <div className="auth-gate-brand">
            <img src="assets/images/logo.png?v=20261024" alt="NITHYA Yoga" className="auth-gate-logo" />
            <div>
              <h1 className="auth-gate-brand-name">NITHYA Yoga</h1>
              <span className="auth-gate-brand-sub">Breathe · Balance · Connect</span>
            </div>
          </div>

          {setLang && (
            <button
              type="button"
              className="auth-gate-lang-btn"
              onClick={() => setLang(lang === 'ta' ? 'en' : 'ta')}
            >
              <Globe size={14} />
              <span>{lang === 'ta' ? 'தமிழ்' : 'EN'}</span>
            </button>
          )}
        </div>

        {/* Mode Switch Tabs */}
        {mode !== 'forgot' ? (
          <div className="auth-gate-tabs" role="tablist">
            <button
              type="button"
              className={`auth-gate-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              <LogIn size={15} />
              <span>{lang === 'ta' ? 'உள்நுழைய (Sign In)' : 'Sign In'}</span>
            </button>
            <button
              type="button"
              className={`auth-gate-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              <UserPlus size={15} />
              <span>{lang === 'ta' ? 'புதிய கணக்கு (Sign Up)' : 'Create Account'}</span>
            </button>
          </div>
        ) : (
          <div className="auth-forgot-header">
            <button type="button" className="auth-otp-back-btn" onClick={() => switchMode('login')}>
              <ArrowLeft size={14} />
              <span>{lang === 'ta' ? 'உள்நுழைவுக்குத் திரும்பு' : 'Back to Sign In'}</span>
            </button>
            <span className="auth-forgot-title">
              <KeyRound size={15} style={{ color: '#A78BFA' }} />
              <span>{lang === 'ta' ? 'கடவுச்சொல் மீட்பு' : 'Reset Password'}</span>
            </span>
          </div>
        )}

        <p className="auth-gate-desc">
          {mode === 'login' && loginOtpChallenge
            ? (lang === 'ta'
                ? 'புதிய சாதனத்தில் உள்நுழைவதால் உங்கள் அடையாளத்தை OTP மூலம் உறுதிப்படுத்தவும்.'
                : 'New device detected. Verify the OTP sent to your registered mobile/Gmail to protect your account.')
            : mode === 'login'
              ? (lang === 'ta'
                  ? 'உங்கள் Username, Gmail அல்லது மொபைல் எண் மற்றும் Password மூலம் உள்ளே செல்லுங்கள்.'
                  : 'Enter with your Username, Gmail ID or Mobile Number & Password.')
              : mode === 'forgot'
                ? (lang === 'ta'
                    ? 'உங்கள் Username, Gmail அல்லது மொபைல் எண்ணை உள்ளிட்டு OTP மூலம் புதிய கடவுச்சொல் அமைக்கவும்.'
                    : 'Enter your Username, Gmail ID, or Mobile Number to verify via OTP and reset your password.')
                : regStep === 1
                  ? (lang === 'ta'
                      ? 'ஒரு மொபைல் எண்ணிற்கு ஒரு கணக்கு மட்டுமே — OTP சரிபார்ப்புடன் தனிப்பட்ட கணக்கை உருவாக்குங்கள்.'
                      : 'Strict 1-person-per-mobile privacy — create your private Yoga account with OTP verification.')
                  : (lang === 'ta'
                      ? 'உங்கள் கணக்கைத் தொடங்க 6-இலக்க OTP குறியீட்டை உள்ளிடவும்.'
                      : 'Enter the 6-digit OTP verification code to activate your account.')}
        </p>

        {errorMsg && (
          <div className="auth-gate-error">
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="auth-gate-success">
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-gate-form">
          {/* REGISTRATION STEP 1 */}
          {mode === 'register' && regStep === 1 && (
            <>
              <div className="auth-gate-avatar-picker">
                <button
                  type="button"
                  className="auth-gate-avatar-btn"
                  onClick={() => fileRef.current?.click()}
                  title={lang === 'ta' ? 'புகைப்படம் சேர்க்க' : 'Add Profile Photo'}
                >
                  {avatar ? (
                    <img src={avatar} alt="Profile Preview" className="auth-gate-avatar-img" />
                  ) : (
                    <div className="auth-gate-avatar-placeholder">
                      <Camera size={22} />
                    </div>
                  )}
                  <span className="auth-gate-avatar-badge">
                    <Camera size={11} />
                  </span>
                </button>
                <span className="auth-gate-avatar-hint">
                  {lang === 'ta' ? 'ப்ரொபைல் போட்டோ சேர்க்க (விருப்பம்)' : 'Tap to add Profile Photo'}
                </span>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleAvatarUpload}
                />
              </div>

              <div className="auth-gate-field">
                <label className="auth-gate-label">
                  {lang === 'ta' ? 'யூசர் நேம் (Username)' : 'Username'} *
                </label>
                <div className="auth-gate-input-wrap">
                  <AtSign size={16} className="auth-gate-input-icon" />
                  <input
                    type="text"
                    className="auth-gate-input"
                    placeholder="e.g. sarath_yoga"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-gate-field">
                <label className="auth-gate-label">
                  {lang === 'ta' ? 'முழு பெயர் (Full Name)' : 'Full Name'} *
                </label>
                <div className="auth-gate-input-wrap">
                  <User size={16} className="auth-gate-input-icon" />
                  <input
                    type="text"
                    className="auth-gate-input"
                    placeholder="e.g. Sarath Santhosh"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-gate-field">
                <label className="auth-gate-label">
                  {lang === 'ta' ? 'ஜிமெயில் முகவரி (Gmail ID)' : 'Gmail / Email Address'} *
                </label>
                <div className="auth-gate-input-wrap">
                  <Mail size={16} className="auth-gate-input-icon" />
                  <input
                    type="email"
                    className="auth-gate-input"
                    placeholder="name@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-gate-field">
                <label className="auth-gate-label">
                  {lang === 'ta' ? 'தனிப்பட்ட மொபைல் எண் (10 இலக்கம்)' : 'Unique Mobile Number (10 Digits)'} *
                </label>
                <div className="auth-gate-input-wrap">
                  <Phone size={16} className="auth-gate-input-icon" />
                  <input
                    type="tel"
                    className="auth-gate-input"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* OTP Delivery Channel Toggle */}
              <div className="auth-otp-channel-row">
                <span className="auth-gate-label" style={{ marginBottom: 0 }}>
                  {lang === 'ta' ? 'OTP எங்கு அனுப்ப வேண்டும்?' : 'Send Verification OTP to:'}
                </span>
                <div className="auth-otp-channel-pills">
                  <button
                    type="button"
                    className={`auth-otp-channel-pill ${otpChannel === 'sms' ? 'active' : ''}`}
                    onClick={() => setOtpChannel('sms')}
                  >
                    <Smartphone size={13} />
                    <span>{lang === 'ta' ? 'மொபைல்' : 'Mobile'}</span>
                  </button>
                  <button
                    type="button"
                    className={`auth-otp-channel-pill ${otpChannel === 'email' ? 'active' : ''}`}
                    onClick={() => setOtpChannel('email')}
                  >
                    <Mail size={13} />
                    <span>{lang === 'ta' ? 'ஜிமெயில்' : 'Gmail'}</span>
                  </button>
                </div>
              </div>
              <div className="auth-otp-helper-hint">
                <ShieldCheck size={13} style={{ color: '#34D399', flexShrink: 0 }} />
                <span>
                  {lang === 'ta'
                    ? 'கீழே உள்ள பட்டனை அழுத்தியவுடன் 2 நிமிட பாதுகாப்பான OTP உடனே உருவாக்கப்படும்.'
                    : 'Tap below to auto-generate your time-limited 6-digit OTP & resend anytime.'}
                </span>
              </div>
            </>
          )}

          {/* REGISTRATION STEP 2: VERIFY OTP */}
          {mode === 'register' && regStep === 2 && renderOtpVerificationPanel({
            purposeLabel: lang === 'ta' ? 'புதிய கணக்கு OTP சரிபார்ப்பு' : 'Account Creation OTP Verification',
            onBackClick: () => { setRegStep(1); setErrorMsg(''); }
          })}

          {/* LOGIN STANDARD */}
          {mode === 'login' && !loginOtpChallenge && (
            <div className="auth-gate-field">
              <label className="auth-gate-label">
                {lang === 'ta' ? 'யூசர் நேம், ஜிமெயில் அல்லது மொபைல்' : 'Username, Gmail ID, or Mobile'} *
              </label>
              <div className="auth-gate-input-wrap">
                <AtSign size={16} className="auth-gate-input-icon" />
                <input
                  type="text"
                  className="auth-gate-input"
                  placeholder="username, name@gmail.com or 9876543210"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          {/* LOGIN NEW-DEVICE OTP CHALLENGE */}
          {mode === 'login' && loginOtpChallenge && renderOtpVerificationPanel({
            purposeLabel: lang === 'ta' ? 'புதிய சாதன பாதுகாப்பு OTP' : 'New Device Security Check',
            onBackClick: () => { clearOtpFlow(); setErrorMsg(''); }
          })}

          {/* FORGOT PASSWORD STEP 1 */}
          {mode === 'forgot' && resetStep === 1 && (
            <>
              <div className="auth-gate-field">
                <label className="auth-gate-label">
                  {lang === 'ta' ? 'உங்கள் Username, Gmail அல்லது மொபைல் எண் *' : 'Username, Gmail ID, or Registered Mobile *'}
                </label>
                <div className="auth-gate-input-wrap">
                  <AtSign size={16} className="auth-gate-input-icon" />
                  <input
                    type="text"
                    className="auth-gate-input"
                    placeholder="username, name@gmail.com or 9876543210"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="auth-otp-channel-row">
                <span className="auth-gate-label" style={{ marginBottom: 0 }}>
                  {lang === 'ta' ? 'மீட்பு OTP முறை:' : 'Recovery OTP via:'}
                </span>
                <div className="auth-otp-channel-pills">
                  <button
                    type="button"
                    className={`auth-otp-channel-pill ${otpChannel === 'sms' ? 'active' : ''}`}
                    onClick={() => setOtpChannel('sms')}
                  >
                    <Smartphone size={13} />
                    <span>{lang === 'ta' ? 'மொபைல்' : 'Mobile'}</span>
                  </button>
                  <button
                    type="button"
                    className={`auth-otp-channel-pill ${otpChannel === 'email' ? 'active' : ''}`}
                    onClick={() => setOtpChannel('email')}
                  >
                    <Mail size={13} />
                    <span>{lang === 'ta' ? 'ஜிமெயில்' : 'Gmail'}</span>
                  </button>
                </div>
              </div>
              <div className="auth-otp-helper-hint">
                <ShieldCheck size={13} style={{ color: '#34D399', flexShrink: 0 }} />
                <span>
                  {lang === 'ta'
                    ? 'கீழே உள்ள பட்டனை அழுத்தியவுடன் 2 நிமிட பாதுகாப்பான OTP உடனே உருவாக்கப்படும்.'
                    : 'Tap below to auto-generate your time-limited 6-digit OTP & resend anytime.'}
                </span>
              </div>
            </>
          )}

          {/* FORGOT PASSWORD STEP 2 */}
          {mode === 'forgot' && resetStep === 2 && (
            <>
              {renderOtpVerificationPanel({
                purposeLabel: lang === 'ta' ? 'கடவுச்சொல் மீட்பு OTP' : 'Password Recovery OTP',
                onBackClick: () => { setResetStep(1); setErrorMsg(''); }
              })}

              <div className="auth-gate-field">
                <label className="auth-gate-label">
                  {lang === 'ta' ? 'புதிய கடவுச்சொல் (New Password) *' : 'New Password *'}
                </label>
                <div className="auth-gate-input-wrap">
                  <Lock size={16} className="auth-gate-input-icon" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="auth-gate-input has-eye"
                    placeholder="At least 6 characters"
                    value={resetNewPass}
                    onChange={(e) => setResetNewPass(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-gate-eye-btn"
                    onClick={() => setShowPass(!showPass)}
                    aria-label="Toggle password"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="auth-gate-field">
                <label className="auth-gate-label">
                  {lang === 'ta' ? 'புதிய கடவுச்சொல்லை உறுதிப்படுத்துக *' : 'Confirm New Password *'}
                </label>
                <div className="auth-gate-input-wrap">
                  <Lock size={16} className="auth-gate-input-icon" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="auth-gate-input"
                    placeholder="••••••••"
                    value={resetConfirmPass}
                    onChange={(e) => setResetConfirmPass(e.target.value)}
                    required
                  />
                </div>
              </div>
            </>
          )}

          {/* PASSWORD INPUT FOR LOGIN (non-challenge) & REGISTER STEP 1 */}
          {((mode === 'login' && !loginOtpChallenge) || (mode === 'register' && regStep === 1)) && (
            <div className="auth-gate-field">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <label className="auth-gate-label">
                  {lang === 'ta' ? 'கடவுச்சொல் (Password)' : 'Password'} *
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    className="auth-forgot-link-btn"
                    onClick={() => switchMode('forgot')}
                  >
                    {lang === 'ta' ? 'கடவுச்சொல் மறந்துவிட்டதா?' : 'Forgot Password?'}
                  </button>
                )}
              </div>
              <div className="auth-gate-input-wrap">
                <Lock size={16} className="auth-gate-input-icon" />
                <input
                  type={showPass ? 'text' : 'password'}
                  className="auth-gate-input has-eye"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="auth-gate-eye-btn"
                  onClick={() => setShowPass(!showPass)}
                  aria-label="Toggle password"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && regStep === 1 && (
            <div className="auth-gate-field">
              <label className="auth-gate-label">
                {lang === 'ta' ? 'கடவுச்சொல் உறுதிப்படுத்துக' : 'Confirm Password'} *
              </label>
              <div className="auth-gate-input-wrap">
                <Lock size={16} className="auth-gate-input-icon" />
                <input
                  type={showPass ? 'text' : 'password'}
                  className="auth-gate-input"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <button type="submit" disabled={isLoading} className="auth-gate-submit-btn">
            {isLoading ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                <span>{lang === 'ta' ? 'செயல்படுகிறது...' : 'Please wait...'}</span>
              </>
            ) : mode === 'login' && loginOtpChallenge ? (
              <>
                <ShieldCheck size={16} />
                <span>{lang === 'ta' ? 'OTP சரிபார்த்து உள்நுழையவும்' : 'Verify OTP & Sign In'}</span>
              </>
            ) : mode === 'login' ? (
              <>
                <LogIn size={16} />
                <span>{lang === 'ta' ? 'ஆப்பிற்குள் செல்லவும்' : 'Sign In & Enter App'}</span>
              </>
            ) : mode === 'forgot' ? (
              <>
                <KeyRound size={16} />
                <span>
                  {resetStep === 1
                    ? (lang === 'ta' ? 'OTP உருவாக்கி அனுப்பு' : 'Generate & Send Reset OTP')
                    : (lang === 'ta' ? 'கடவுச்சொல்லை மாற்றுக' : 'Update New Password')}
                </span>
              </>
            ) : regStep === 1 ? (
              <>
                <ShieldCheck size={16} />
                <span>{lang === 'ta' ? 'OTP உருவாக்கி சரிபார்க்கவும்' : 'Generate & Send OTP →'}</span>
              </>
            ) : (
              <>
                <UserPlus size={16} />
                <span>{lang === 'ta' ? 'OTP சரிபார்த்து கணக்கு உருவாக்கு' : 'Verify OTP & Create Account'}</span>
              </>
            )}
          </button>
        </form>

        <div className="auth-gate-footer-note">
          <ShieldCheck size={14} style={{ color: '#34D399', flexShrink: 0 }} />
          <span>
            {lang === 'ta'
              ? 'ஒரு மொபைல் எண்ணிற்கு ஒரு கணக்கு + புதிய சாதன OTP பாதுகாப்பு — உங்கள் தரவுகள் தனிப்பட்டவை.'
              : 'Unique mobile account protection + new-device OTP security — all personal notes, alarms & call history stay private.'}
          </span>
        </div>
      </div>
    </div>
  );
}

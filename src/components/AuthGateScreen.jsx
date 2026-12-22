import React, { useState, useRef } from 'react';
import {
  User,
  AtSign,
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
  CheckCircle2,
  Sparkles,
  Check
} from 'lucide-react';
import {
  loginUserAccount,
  registerUserAccount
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

// Require name prefix (>=2 letters) + at least 2 numbers (e.g. sarath2003, sarath9025, nithya9025)
export const USERNAME_WITH_NUMBERS_RE = /^[a-zA-Z]{2,}[a-zA-Z0-9._-]*\d{2,}$/;

export function suggestUsernameFromName(rawName = '') {
  const cleanBase = String(rawName || '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .slice(0, 10) || 'nithya';
  const suffix = String(Math.floor(1000 + (Date.now() % 9000))).slice(0, 4);
  return `${cleanBase}${suffix}`;
}

function CloverBadgeSvg() {
  return (
    <svg className="auth-clover-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="22" cy="22" r="14" fill="#F2EAFC" />
      <circle cx="42" cy="22" r="14" fill="#F2EAFC" />
      <circle cx="22" cy="42" r="14" fill="#F2EAFC" />
      <circle cx="42" cy="42" r="14" fill="#F2EAFC" />
      <path d="M24 33 L30 39 L41 26" stroke="#5D00D6" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AuthGateScreen({ onAuthenticated, lang = 'en', setLang }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [avatar, setAvatar] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const fileRef = useRef(null);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressAvatarFile(file);
    if (compressed) setAvatar(compressed);
  };

  const handleSuggestUsername = () => {
    const candidate = suggestUsernameFromName(fullName || 'sarath');
    setUsername(candidate);
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (mode === 'register') {
      const cleanName = String(fullName || '').trim().replace(/\s+/g, ' ');
      const cleanUsername = String(username || '').trim().replace(/^@+/, '');

      if (cleanName.length < 2) {
        setErrorMsg(
          lang === 'ta'
            ? 'தயவுசெய்து உங்கள் முழு பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துகள்).'
            : 'Please enter your Name (at least 2 letters).'
        );
        return;
      }

      if (!USERNAME_WITH_NUMBERS_RE.test(cleanUsername)) {
        setErrorMsg(
          lang === 'ta'
            ? 'யூசர் நேம் பெயருடன் குறைந்தது 2 எண்கள் கொண்டிருக்க வேண்டும் (உதா: sarath2003, nithya9025).'
            : 'Username must start with your name and include at least 2 numbers (e.g. sarath2003, sarath9025, nithya9025).'
        );
        return;
      }

      if (password.length < 6) {
        setErrorMsg(
          lang === 'ta'
            ? 'கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.'
            : 'Password must be at least 6 characters.'
        );
        return;
      }

      if (password !== confirmPassword) {
        setErrorMsg(
          lang === 'ta'
            ? 'கடவுச்சொல் மற்றும் உறுதிப்படுத்தல் கடவுச்சொல் பொருந்தவில்லை.'
            : 'Password and Confirm Password do not match.'
        );
        return;
      }

      if (!agreedTerms) {
        setErrorMsg(
          lang === 'ta'
            ? 'தொடர "I Agree" (நான் ஒப்புக்கொள்கிறேன்) பெட்டியைத் தேர்ந்தெடுக்கவும்.'
            : 'Please check "I agree" to create your NITHYA Yoga account.'
        );
        return;
      }

      setIsLoading(true);
      try {
        const res = await registerUserAccount({
          username: cleanUsername.toLowerCase(),
          name: cleanName,
          email: `${cleanUsername.toLowerCase()}@nithya.user`,
          phone: '',
          password,
          avatar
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

    // STANDARD SIGN IN (Username or Email + Password — zero OTP)
    if (!identifier.trim()) {
      setErrorMsg(
        lang === 'ta'
          ? 'உங்கள் Username (உதா: sarath2003) அல்லது Email-ஐ உள்ளிடவும்.'
          : 'Please enter your Username (e.g. sarath2003) or Email.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const res = await loginUserAccount({
        identifier: identifier.trim(),
        password,
        enforceDeviceOtp: false
      });
      if (res?.user && onAuthenticated) {
        onAuthenticated(res.user);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Invalid username or password.');
    } finally {
      setIsLoading(false);
    }
  };

  const usernameValid = USERNAME_WITH_NUMBERS_RE.test(String(username || '').trim().replace(/^@+/, ''));
  const pwLengthOk = password.length >= 6;
  const pwMatchOk = password.length >= 6 && password === confirmPassword;
  const regScore = [fullName.trim().length >= 2, usernameValid, pwLengthOk, pwMatchOk, agreedTerms].filter(Boolean).length;
  const strengthPct = mode === 'register' ? Math.round((regScore / 5) * 100) : (identifier.trim() && password.length >= 6 ? 100 : 35);

  return (
    <div className="auth-gate-viewport auth-dribbble-backdrop">
      <div className="auth-gate-card auth-dribbble-card">
        {/* Top Brand Row */}
        <div className="auth-gate-topbar auth-dribbble-topbar">
          <div className="auth-gate-brand">
            <img src="assets/images/logo.png?v=20261024" alt="NITHYA Yoga" className="auth-gate-logo" />
            <div>
              <h1 className="auth-gate-brand-name auth-dribbble-brand-title">NITHYA Yoga</h1>
              <span className="auth-gate-brand-sub auth-dribbble-brand-sub">
                {lang === 'ta' ? 'அமைதி · சுவாசம் · யோகா' : 'Calm · Breathe · Practice'}
              </span>
            </div>
          </div>

          {setLang && (
            <button
              type="button"
              className="auth-dribbble-lang-btn"
              onClick={() => setLang(lang === 'ta' ? 'en' : 'ta')}
            >
              <Globe size={14} />
              <span>{lang === 'ta' ? 'தமிழ்' : 'EN'}</span>
            </button>
          )}
        </div>

        {/* Purple Onboarding Welcome Header (Dribbble 25066393 Welcome Motif) */}
        <div className="auth-dribbble-welcome-banner">
          <img
            src="assets/premium-yoga/chakra-glowing-hero.jpg"
            alt=""
            className="auth-dribbble-welcome-bg"
            aria-hidden="true"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
          <div className="auth-dribbble-welcome-scrim" aria-hidden="true" />
          <div className="auth-dribbble-welcome-content">
            <CloverBadgeSvg />
            <div>
              <span className="auth-dribbble-step-label">
                {mode === 'login'
                  ? (lang === 'ta' ? 'வரவேற்கிறோம்' : 'Welcome back')
                  : (lang === 'ta' ? 'புதிய கணக்கு உருவாக்கம்' : 'Step 1 / 1 · Instant Access')}
              </span>
              <h2 className="auth-dribbble-welcome-title">
                {mode === 'login'
                  ? (lang === 'ta' ? 'நித்யா யோகாவிற்குள் செல்லுங்கள்' : 'Welcome to NITHYA')
                  : (lang === 'ta' ? 'உங்கள் யோகா கணக்கைத் தொடங்குங்கள்' : 'Create an account')}
              </h2>
            </div>
          </div>
        </div>

        {/* 3-Dash Step Progress Pills (Dribbble 25066393 Signature Motif) */}
        <div className="auth-dribbble-dashes" aria-hidden="true">
          <span className={`auth-dash-pill ${regScore >= 1 || mode === 'login' ? 'is-filled' : ''}`} />
          <span className={`auth-dash-pill ${regScore >= 3 || (mode === 'login' && identifier.trim()) ? 'is-filled' : ''}`} />
          <span className={`auth-dash-pill ${regScore === 5 || (mode === 'login' && identifier.trim() && password.length >= 6) ? 'is-filled' : ''}`} />
        </div>

        {/* Mode Switch Tabs */}
        <div className="auth-dribbble-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-dribbble-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
            data-testid="auth-tab-login"
          >
            <LogIn size={15} />
            <span>{lang === 'ta' ? 'உள்நுழைய' : 'Sign In'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-dribbble-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
            data-testid="auth-tab-register"
          >
            <UserPlus size={15} />
            <span>{lang === 'ta' ? 'புதிய கணக்கு' : 'Create Account'}</span>
          </button>
        </div>

        {errorMsg && (
          <div className="auth-dribbble-error" role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="auth-dribbble-success">
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-gate-form" noValidate>
          {mode === 'register' ? (
            <>
              {/* Profile Photo Picker */}
              <div className="auth-gate-avatar-picker">
                <button
                  type="button"
                  className="auth-dribbble-avatar-btn"
                  onClick={() => fileRef.current?.click()}
                  title={lang === 'ta' ? 'புகைப்படம் சேர்க்க' : 'Add Profile Photo'}
                >
                  {avatar ? (
                    <img src={avatar} alt="Profile Preview" className="auth-gate-avatar-img" />
                  ) : (
                    <div className="auth-dribbble-avatar-placeholder">
                      <Camera size={20} />
                    </div>
                  )}
                  <span className="auth-dribbble-avatar-badge">
                    <Camera size={10} />
                  </span>
                </button>
                <span className="auth-dribbble-hint-center">
                  {lang === 'ta' ? 'ப்ரொபைல் போட்டோ (விருப்பம்)' : 'Tap to add profile photo (optional)'}
                </span>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleAvatarUpload}
                />
              </div>

              {/* 1. Name */}
              <div className="auth-gate-field">
                <label className="auth-dribbble-label" htmlFor="auth-reg-name">
                  {lang === 'ta' ? 'பெயர் (Name)' : 'Name'} *
                </label>
                <div className="auth-dribbble-input-wrap">
                  <User size={16} className="auth-dribbble-input-icon" />
                  <input
                    id="auth-reg-name"
                    type="text"
                    className="auth-dribbble-input"
                    placeholder="e.g. Sarath"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* 2. Username with numbers */}
              <div className="auth-gate-field">
                <div className="auth-label-split-row">
                  <label className="auth-dribbble-label" htmlFor="auth-reg-username">
                    {lang === 'ta' ? 'யூசர் நேம் (Username)' : 'Username'} *
                  </label>
                  <button
                    type="button"
                    className="auth-dribbble-suggest-btn"
                    onClick={handleSuggestUsername}
                  >
                    <Sparkles size={12} />
                    <span>{lang === 'ta' ? 'பரிந்துரை' : 'Auto-suggest'}</span>
                  </button>
                </div>
                <div className="auth-dribbble-input-wrap">
                  <AtSign size={16} className="auth-dribbble-input-icon" />
                  <input
                    id="auth-reg-username"
                    type="text"
                    className="auth-dribbble-input"
                    placeholder="sarath2003 / sarath9025 / nithya9025"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                    required
                  />
                </div>
              </div>

              {/* 3. Password */}
              <div className="auth-gate-field">
                <label className="auth-dribbble-label" htmlFor="auth-reg-password">
                  {lang === 'ta' ? 'கடவுச்சொல் (Password)' : 'Password'} *
                </label>
                <div className="auth-dribbble-input-wrap">
                  <Lock size={16} className="auth-dribbble-input-icon" />
                  <input
                    id="auth-reg-password"
                    type={showPass ? 'text' : 'password'}
                    className="auth-dribbble-input has-eye"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-dribbble-eye-btn"
                    onClick={() => setShowPass(!showPass)}
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* 4. Confirm Password */}
              <div className="auth-gate-field">
                <label className="auth-dribbble-label" htmlFor="auth-reg-confirm">
                  {lang === 'ta' ? 'கடவுச்சொல் உறுதிப்படுத்துக (Confirm Password)' : 'Confirm Password'} *
                </label>
                <div className="auth-dribbble-input-wrap">
                  <Lock size={16} className="auth-dribbble-input-icon" />
                  <input
                    id="auth-reg-confirm"
                    type={showPass ? 'text' : 'password'}
                    className="auth-dribbble-input"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Live Strength Meter + 3-Item Dribbble Checklist */}
              <div className="auth-pw-strength-box">
                <div className="auth-pw-strength-track">
                  <div
                    className={`auth-pw-strength-fill ${regScore === 5 ? 'is-strong' : ''}`}
                    style={{ width: `${Math.max(12, strengthPct)}%` }}
                  />
                </div>
                <div className="auth-dribbble-checklist">
                  <div className={`auth-check-item ${usernameValid ? 'is-met' : ''}`}>
                    <span className="auth-check-circle">{usernameValid && <Check size={10} strokeWidth={3} />}</span>
                    <span>{lang === 'ta' ? 'பெயர் + எண்கள் (எ.கா. sarath2003)' : 'username with 2+ numbers (e.g. sarath2003)'}</span>
                  </div>
                  <div className={`auth-check-item ${pwLengthOk ? 'is-met' : ''}`}>
                    <span className="auth-check-circle">{pwLengthOk && <Check size={10} strokeWidth={3} />}</span>
                    <span>{lang === 'ta' ? 'குறைந்தது 6 எழுத்துகள் கடவுச்சொல்' : '6 characters minimum password'}</span>
                  </div>
                  <div className={`auth-check-item ${pwMatchOk ? 'is-met' : ''}`}>
                    <span className="auth-check-circle">{pwMatchOk && <Check size={10} strokeWidth={3} />}</span>
                    <span>{lang === 'ta' ? 'கடவுச்சொற்கள் பொருந்துகின்றன' : 'passwords match'}</span>
                  </div>
                </div>
              </div>

              {/* 5. I Agree Checkbox */}
              <label className="auth-agree-row auth-dribbble-agree" htmlFor="auth-agree-checkbox">
                <input
                  id="auth-agree-checkbox"
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="auth-agree-checkbox-native"
                />
                <span className={`auth-dribbble-checkbox ${agreedTerms ? 'is-checked' : ''}`} aria-hidden="true">
                  {agreedTerms && <Check size={12} strokeWidth={3} />}
                </span>
                <span className="auth-dribbble-agree-text">
                  {lang === 'ta'
                    ? 'NITHYA Yoga கணக்கு உருவாக்கி விதிமுறைகளுக்கு ஒப்புக்கொள்கிறேன் (I Agree).'
                    : 'I agree to create my NITHYA Yoga account and accept the mindful wellness terms.'}
                </span>
              </label>
            </>
          ) : (
            <>
              {/* SIGN IN: Username / Email */}
              <div className="auth-gate-field">
                <label className="auth-dribbble-label" htmlFor="auth-login-ident">
                  {lang === 'ta' ? 'யூசர் நேம் அல்லது ஈமெயில் (Username / Email)' : 'Username or Email'} *
                </label>
                <div className="auth-dribbble-input-wrap">
                  <AtSign size={16} className="auth-dribbble-input-icon" />
                  <input
                    id="auth-login-ident"
                    type="text"
                    className="auth-dribbble-input"
                    placeholder="e.g. sarath2003 or nithya9025"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* SIGN IN: Password */}
              <div className="auth-gate-field">
                <label className="auth-dribbble-label" htmlFor="auth-login-pass">
                  {lang === 'ta' ? 'கடவுச்சொல் (Password)' : 'Password'} *
                </label>
                <div className="auth-dribbble-input-wrap">
                  <Lock size={16} className="auth-dribbble-input-icon" />
                  <input
                    id="auth-login-pass"
                    type={showPass ? 'text' : 'password'}
                    className="auth-dribbble-input has-eye"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-dribbble-eye-btn"
                    onClick={() => setShowPass(!showPass)}
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="auth-dribbble-submit-btn"
            data-testid="auth-submit-btn"
          >
            {isLoading ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                <span>{lang === 'ta' ? 'தயாராகிறது...' : 'Please wait...'}</span>
              </>
            ) : mode === 'login' ? (
              <>
                <LogIn size={16} />
                <span>{lang === 'ta' ? 'உள்நுழைய (Sign In)' : 'Log in'}</span>
              </>
            ) : (
              <>
                <UserPlus size={16} />
                <span>{lang === 'ta' ? 'புதிய கணக்கை உருவாக்கு' : 'Create New Account'}</span>
              </>
            )}
          </button>
        </form>

        <div className="auth-dribbble-footer">
          <ShieldCheck size={14} style={{ color: '#65A30D', flexShrink: 0 }} />
          <span>
            {lang === 'ta'
              ? 'நேரடி Username & Password உள்நுழைவு — உங்கள் குறிப்புகளும் முன்னேற்றமும் பாதுகாப்பானவை.'
              : 'By signing in, you agree to the NITHYA Wellness Terms & Privacy Policy.'}
          </span>
        </div>
      </div>
    </div>
  );
}

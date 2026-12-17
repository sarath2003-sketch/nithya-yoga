import React, { useState, useRef } from 'react';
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
  Globe
} from 'lucide-react';
import { loginUserAccount, registerUserAccount } from '../utils/accounts';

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

export default function AuthGateScreen({ onAuthenticated, lang = 'en', setLang }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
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
  const fileRef = useRef(null);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressAvatarFile(file);
    if (compressed) setAvatar(compressed);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setErrorMsg(lang === 'ta' ? 'கடவுச்சொற்கள் பொருந்தவில்லை.' : 'Passwords do not match.');
        return;
      }
      setIsLoading(true);
      try {
        const res = await registerUserAccount({
          username,
          name: fullName,
          email,
          phone,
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
    } else {
      setIsLoading(true);
      try {
        const res = await loginUserAccount({
          identifier,
          password
        });
        if (res?.user && onAuthenticated) {
          onAuthenticated(res.user);
        }
      } catch (err) {
        setErrorMsg(err.message || 'Sign in failed.');
      } finally {
        setIsLoading(false);
      }
    }
  };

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

        {/* Mode Switch Tabs (Instagram-Style Sign In vs Create Account) */}
        <div className="auth-gate-tabs" role="tablist">
          <button
            type="button"
            className={`auth-gate-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => { setMode('login'); setErrorMsg(''); }}
          >
            <LogIn size={15} />
            <span>{lang === 'ta' ? 'உள்நுழைய (Sign In)' : 'Sign In'}</span>
          </button>
          <button
            type="button"
            className={`auth-gate-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => { setMode('register'); setErrorMsg(''); }}
          >
            <UserPlus size={15} />
            <span>{lang === 'ta' ? 'புதிய கணக்கு (Sign Up)' : 'Create Account'}</span>
          </button>
        </div>

        <p className="auth-gate-desc">
          {mode === 'login'
            ? (lang === 'ta'
                ? 'உங்கள் Username அல்லது Gmail மற்றும் Password மூலம் உள்ளே செல்லுங்கள்.'
                : 'Enter with your Username or Gmail ID & Password.')
            : (lang === 'ta'
                ? 'உங்களுக்கான தனி Username, Profile Photo மற்றும் Proof ID-உடன் புதிய கணக்கை உருவாக்குங்கள்.'
                : 'Create your private Yoga account with Username, Profile Photo & verified Proof ID.')}
        </p>

        {errorMsg && (
          <div className="auth-gate-error">
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-gate-form">
          {mode === 'register' && (
            <>
              {/* Circular Profile Photo Upload */}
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
                  {lang === 'ta' ? 'மொபைல் எண் (10 இலக்கம்)' : 'Mobile Number (10 Digits)'} *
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
            </>
          )}

          {mode === 'login' && (
            <div className="auth-gate-field">
              <label className="auth-gate-label">
                {lang === 'ta' ? 'யூசர் நேம் அல்லது ஜிமெயில்' : 'Username or Gmail ID'} *
              </label>
              <div className="auth-gate-input-wrap">
                <AtSign size={16} className="auth-gate-input-icon" />
                <input
                  type="text"
                  className="auth-gate-input"
                  placeholder="username or name@gmail.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="auth-gate-field">
            <label className="auth-gate-label">
              {lang === 'ta' ? 'கடவுச்சொல் (Password)' : 'Password'} *
            </label>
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

          {mode === 'register' && (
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
                <RefreshCw size={16} />
                <span>{lang === 'ta' ? 'செயல்படுகிறது...' : 'Please wait...'}</span>
              </>
            ) : mode === 'login' ? (
              <>
                <LogIn size={16} />
                <span>{lang === 'ta' ? 'ஆப்பிற்குள் செல்லவும்' : 'Sign In & Enter App'}</span>
              </>
            ) : (
              <>
                <ShieldCheck size={16} />
                <span>{lang === 'ta' ? 'கணக்கு உருவாக்கி தொடங்குக' : 'Create Account & Start'}</span>
              </>
            )}
          </button>
        </form>

        <div className="auth-gate-footer-note">
          <ShieldCheck size={14} style={{ color: '#34D399', flexShrink: 0 }} />
          <span>
            {lang === 'ta'
              ? 'கணக்கு உள்நுழைவு கட்டாயம் — உங்கள் தனிப்பட்ட நினைவூட்டல்கள் & வீடியோ கால் லிங்க் பாதுகாக்கப்படும்.'
              : 'Account verification required — keeps your profile photo, personal reminders & video call links private.'}
          </span>
        </div>
      </div>
    </div>
  );
}

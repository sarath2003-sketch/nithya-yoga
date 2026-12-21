import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { 
  User, 
  Edit3, 
  Flower2, 
  Mail, 
  Calendar, 
  Target, 
  Heart, 
  Camera, 
  Check, 
  X, 
  Trash2, 
  RefreshCw, 
  Download, 
  Sparkles, 
  ShieldCheck,
  LogOut,
  Key,
  Lock,
  AlertTriangle,
  ArrowRight,
  Palette,
  Clock
} from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';
import { CURRENT_APP_VERSION, CURRENT_BUILD_NUMBER, triggerApkDownload } from './InAppUpdateBanner';
import { TimedUndoAction } from './TimedUndoAction';
import { deliverOtpNotification } from '../utils/notificationScheduler';
import { FloatingInput } from './FloatingInput';
import { apiFetch } from '../utils/api';
import { DEFAULT_USER } from '../utils/storage';
import {
  getCurrentAccount,
  clearActiveSession,
  updateAccountProfile,
  deleteUserAccount,
  verifyPasswordForDeletion,
  requestAccountOtp,
  verifyAccountOtp,
  resetAccountPassword,
  getEmailJsConfig,
  saveEmailJsConfig
} from '../utils/accounts';

export default function ProfileSection({ 
  user, 
  onUpdateUser, 
  onNavigateAdmin, 
  onNavigateHome,
  onNavigateHistory,
  theme,
  setTheme,
  showToast, 
  lang = 'en' 
}) {
  const [activeTab, setActiveTab] = useState('Personal Info');
  const [isEditing, setIsEditing] = useState(false);
  const editSnapshotRef = React.useRef(null);
  const [remoteUpdate, setRemoteUpdate] = useState(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [isUpdatingApp, setIsUpdatingApp] = useState(false);

  // Account Management & Deletion States
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [countdownActive, setCountdownActive] = useState(false);

  // Preference Toggle State (Wi-Fi Only)
  const [wifiOnly, setWifiOnly] = useState(() => {
    try {
      return localStorage.getItem('nithya_wifi_only') !== 'false';
    } catch (_) {
      return true;
    }
  });

  // In-Settings Forgot / Reset Password via OTP + Optional EmailJS Config
  const [showResetBox, setShowResetBox] = useState(false);
  const [resetOtpStep, setResetOtpStep] = useState(1);
  const [resetChannel, setResetChannel] = useState('sms');
  const [resetOtpCode, setResetOtpCode] = useState('');
  const [resetPreviewOtp, setResetPreviewOtp] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [resetErr, setResetErr] = useState('');

  const [emailJsCfg, setEmailJsCfg] = useState(() => getEmailJsConfig() || { serviceId: '', templateId: '', publicKey: '' });
  const [showEmailJsConfig, setShowEmailJsConfig] = useState(false);

  const handleToggleWifiOnly = () => {
    const next = !wifiOnly;
    setWifiOnly(next);
    try {
      localStorage.setItem('nithya_wifi_only', String(next));
    } catch (_) {}
    if (showToast) {
      showToast(
        next 
          ? (lang === 'ta' ? 'Wi-Fi மட்டும் விருப்பம் இயக்கப்பட்டது ✓' : 'Wi-Fi Only Uploads Enabled ✓') 
          : (lang === 'ta' ? 'மொபைல் டேட்டாவும் அனுமதிக்கப்பட்டது' : 'Mobile Data & Wi-Fi Allowed'),
        '',
        'info'
      );
    }
  };

  const currentAccount = getCurrentAccount();

  const [formData, setFormData] = useState({
    name: currentAccount?.name || user?.name || (user?.role === 'trainer' ? 'NITHYA Master' : 'Yoga Student'),
    username: currentAccount?.username || user?.username || '',
    email: currentAccount?.email || user?.email || 'student@nithyayoga.com',
    phone: currentAccount?.phone || user?.phone || '',
    proofId: currentAccount?.proofId || user?.proofId || '',
    age: user?.age || 28,
    goal: user?.goal || 'Better Health & Peace',
    joined: user?.joined || 'Oct 1, 2026',
    avatar: currentAccount?.avatar || user?.avatar || ''
  });

  const profileTabs = ['Personal Info', 'Preferences', 'Settings'];

  // Silently refresh available version badge when visiting Settings without noisy loading/toast
  useEffect(() => {
    if (activeTab === 'Settings') {
      handleCheckUpdates(true);
    }
  }, [activeTab]);

  const handleCheckUpdates = async (silent = false) => {
    if (!silent) setIsCheckingUpdate(true);
    try {
      let data = null;
      // 1. Try local / current domain version.json
      try {
        const localRes = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (localRes.ok) data = await localRes.json();
      } catch (_) {}

      // 2. Fallback to production GitHub Pages version.json
      if (!data) {
        const res = await fetch(`https://sarath2003-sketch.github.io/nithya-yoga/version.json?t=${Date.now()}`, {
          cache: 'no-store'
        });
        if (res.ok) data = await res.json();
      }

      if (data) {
        setRemoteUpdate(data);
        if (!silent && showToast) {
          showToast(
            lang === 'ta' ? 'அப்டேட் சரிபார்க்கப்பட்டது ✓' : 'Update Check Completed ✓',
            lang === 'ta' ? `கிடைக்கக்கூடிய பதிப்பு: v${data.version}` : `Available Version: v${data.version}`,
            'info'
          );
        }
      }
    } catch (e) {
      console.warn('Update check failed:', e);
    } finally {
      if (!silent) setIsCheckingUpdate(false);
    }
  };

  const handleTriggerUpdate = async () => {
    setIsUpdatingApp(true);
    const apkDownloadUrl = remoteUpdate?.apkUrl || 'https://sarath2003-sketch.github.io/nithya-yoga/NITHYA-Yoga-v1.0.apk';
    try {
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map(name => caches.delete(name)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const reg of regs) {
          await reg.unregister();
        }
      }
      if (remoteUpdate?.version) {
        localStorage.setItem('nithya_installed_version', remoteUpdate.version);
        if (remoteUpdate?.versionCode) {
          localStorage.setItem('nithya_installed_build', remoteUpdate.versionCode.toString());
        }
      }
      // Trigger Chrome APK download via Android Native Bridge & external intent
      triggerApkDownload(apkDownloadUrl);

      if (showToast) {
        showToast(
          lang === 'ta' ? 'ஆப் புதுப்பிக்கப்பட்டு மறுதொடக்கம் செய்யப்படுகிறது ✓' : 'App Updated & Refreshing ✓',
          lang === 'ta' ? 'புதிய மாற்றங்கள் பயன்படுத்தப்படுகின்றன...' : 'Applying latest improvements...',
          'success'
        );
      }

      // Automatically reload/refresh to apply the update immediately on screen!
      setTimeout(() => {
        if (typeof window !== 'undefined') {
          const isCapacitorOrLocal = 
            window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1' ||
            window.location.protocol === 'capacitor:' ||
            window.location.protocol === 'file:';
          if (isCapacitorOrLocal) {
            window.location.reload();
          } else {
            window.location.replace(`${window.location.origin}${window.location.pathname}?updated=${Date.now()}`);
          }
        }
      }, 700);
    } catch (_) {
      triggerApkDownload(apkDownloadUrl);
      setTimeout(() => window.location.reload(), 700);
    } finally {
      setTimeout(() => {
        setIsUpdatingApp(false);
      }, 1000);
    }
  };

  const handleClearCache = async () => {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        await reg.unregister();
      }
    }
    if (showToast) {
      showToast(
        lang === 'ta' ? 'கேச் நீக்கப்பட்டது ✓' : 'Cache Cleared ✓',
        lang === 'ta' ? 'சமீபத்திய மாற்றங்கள் புதுப்பிக்கப்படுகின்றன...' : 'Refreshing latest assets...',
        'info'
      );
    }
    setTimeout(() => {
      if (typeof window !== 'undefined') {
        const isCapacitorOrLocal = 
          window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1' ||
          window.location.protocol === 'capacitor:' ||
          window.location.protocol === 'file:';
        if (isCapacitorOrLocal) {
          window.location.reload();
        } else {
          window.location.replace(`${window.location.origin}${window.location.pathname}?live_sync=${Date.now()}`);
        }
      }
    }, 500);
  };

  // Log Out and Redirect to Auth Gate
  const handleLogout = () => {
    clearActiveSession();
    try {
      localStorage.removeItem('nithya_member');
      localStorage.removeItem('nithya_trainer_id');
      localStorage.removeItem('nithya_trainer_profile');
      localStorage.setItem('nithya_active_tab', 'home');
    } catch (_) {}

    if (onUpdateUser) {
      onUpdateUser({
        ...DEFAULT_USER,
        name: 'Yoga Student',
        role: 'student',
        isInstructor: false
      });
    }
    try {
      window.dispatchEvent(new Event('nithya-auth-changed'));
    } catch (_) {}

    if (showToast) {
      showToast(
        lang === 'ta' ? 'வெளியேறியாச்சு ✓' : 'Logged Out Successfully ✓',
        lang === 'ta' ? 'அனைத்து அமர்வுகளும் முடிக்கப்பட்டன. முகப்பிற்குச் செல்கிறது...' : 'Session ended. Navigating to Home...',
        'info'
      );
    }

    setTimeout(() => {
      if (onNavigateHome) {
        onNavigateHome();
      } else if (typeof window !== 'undefined') {
        window.location.hash = '';
        window.location.reload();
      }
    }, 300);
  };

  const handleStartDeleteCountdown = (e) => {
    if (e) e.preventDefault();
    setDeleteError('');
    const targetEmail = currentAccount?.email || formData.email || user?.email || '';
    const check = verifyPasswordForDeletion({
      identifier: targetEmail,
      email: targetEmail,
      password: deletePassword
    });
    if (!check.ok) {
      setDeleteError(
        lang === 'ta'
          ? 'கடவுச்சொல் தவறானது அல்லது 6 எழுத்துகளுக்குக் குறைவாக உள்ளது.'
          : check.error
      );
      return;
    }

    setCountdownActive(true);
  };

  const handleExecuteAccountDeletion = async () => {
    setIsDeleting(true);
    setDeleteError('');

    try {
      const targetEmail = currentAccount?.email || formData.email || user?.email || '';
      await deleteUserAccount({
        identifier: targetEmail,
        email: targetEmail,
        password: deletePassword.trim()
      });

      if (onUpdateUser) {
        onUpdateUser({
          ...DEFAULT_USER,
          name: 'Yoga Student',
          role: 'student',
          isInstructor: false
        });
      }

      setShowDeleteModal(false);
      setCountdownActive(false);
      setDeletePassword('');

      if (showToast) {
        showToast(
          lang === 'ta' ? 'கணக்கு நிரந்தரமாக நீக்கப்பட்டது ✓' : 'Account Permanently Deleted ✓',
          lang === 'ta' ? 'மீண்டும் புதிய கணக்கை உருவாக்கலாம் அல்லது உள்நுழையலாம்.' : 'Returned to Sign In / Create Account screen.',
          'success'
        );
      }
    } catch (err) {
      setDeleteError(err.message || (lang === 'ta' ? 'கணக்கை நீக்குவதில் பிழை ஏற்பட்டது.' : 'Failed to delete account.'));
      setCountdownActive(false);
    } finally {
      setIsDeleting(false);
    }
  };

  // Keep form data synced if prop changes
  React.useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: user.name || prev.name,
        username: user.username || prev.username,
        email: user.email || prev.email,
        phone: user.phone || prev.phone,
        proofId: user.proofId || prev.proofId,
        age: user.age || prev.age,
        goal: user.goal || prev.goal,
        joined: user.joined || prev.joined,
        avatar: user.avatar !== undefined ? user.avatar : prev.avatar
      }));
    }
  }, [user]);

  const handleImageUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert(lang === 'ta' ? 'படத்தின் அளவு 2MB-க்கு குறைவாக இருக்க வேண்டும்' : 'Image size must be less than 2MB');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64Img = event.target.result;
        setFormData(prev => ({ ...prev, avatar: base64Img }));
        updateAccountProfile({ avatar: base64Img });
        if (onUpdateUser) {
          onUpdateUser({ avatar: base64Img }, { silent: true });
        }
        if (showToast) {
          showToast(
            lang === 'ta' ? 'புகைப்படம் சேமிக்கப்பட்டது ✓' : 'Profile Photo Saved ✓',
            '',
            'success'
          );
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Quietly persist actual text edits without firing false "Profile Updated" toasts when idle
  React.useEffect(() => {
    if (!isEditing) return;
    const snap = editSnapshotRef.current;
    const hasChanged = snap && (
      snap.name !== formData.name ||
      snap.username !== formData.username ||
      snap.email !== formData.email ||
      Number(snap.age) !== Number(formData.age) ||
      snap.goal !== formData.goal
    );
    if (!hasChanged) return;
    const timer = setTimeout(() => {
      updateAccountProfile({
        name: formData.name,
        username: formData.username,
        age: formData.age,
        goal: formData.goal
      });
      if (onUpdateUser) onUpdateUser(formData, { silent: true });
    }, 600);
    return () => clearTimeout(timer);
  }, [isEditing, formData.name, formData.username, formData.email, formData.age, formData.goal]);

  const handleSettingsSendResetOtp = async () => {
    setResetErr('');
    setResetMsg('');
    setResetBusy(true);
    try {
      const targetId = formData.email || formData.username || formData.phone;
      const res = await requestAccountOtp({
        channel: resetChannel,
        identifier: targetId,
        email: formData.email,
        phone: formData.phone,
        purpose: 'reset'
      });
      setResetPreviewOtp('');
      setResetOtpStep(2);
      if (res?.deliveredVia === 'preview' && res?.previewCode) {
        await deliverOtpNotification({
          code: res.previewCode,
          channel: resetChannel,
          target: res.maskedTarget || targetId,
          purpose: 'reset',
          lang
        });
      }
      setResetMsg(
        lang === 'ta'
          ? `🔔 OTP அறிவிப்பு / மெசேஜ்-க்கு அனுப்பப்பட்டது: ${res.maskedTarget || targetId}`
          : `🔔 OTP sent via notification for ${res.maskedTarget || targetId}`
      );
    } catch (err) {
      setResetErr(err.message || 'Could not send reset OTP.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleSettingsCompletePasswordReset = async (e) => {
    e.preventDefault();
    setResetErr('');
    setResetBusy(true);
    try {
      const targetId = formData.email || formData.username || formData.phone;
      const v = await verifyAccountOtp({
        channel: resetChannel,
        identifier: targetId,
        purpose: 'reset',
        code: resetOtpCode
      });
      await resetAccountPassword({
        identifier: targetId,
        channel: resetChannel,
        otpCode: resetOtpCode,
        otpVerificationToken: v.otpVerificationToken,
        newPassword: resetNewPass
      });
      setResetMsg(lang === 'ta' ? 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது ✓' : 'Password updated securely ✓');
      setResetOtpStep(1);
      setResetOtpCode('');
      setResetPreviewOtp('');
      setResetNewPass('');
      if (showToast) {
        showToast(lang === 'ta' ? 'கடவுச்சொல் மாற்றப்பட்டது ✓' : 'Password Updated ✓', '', 'success');
      }
    } catch (err) {
      setResetErr(err.message || 'Failed to update password.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleRemovePhoto = () => {
    setFormData(prev => ({ ...prev, avatar: '' }));
    updateAccountProfile({ avatar: '' });
    if (onUpdateUser) {
      onUpdateUser({ avatar: '' }, { silent: true });
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const snap = editSnapshotRef.current;
    const hasChanged = !snap || (
      snap.name !== formData.name ||
      snap.username !== formData.username ||
      snap.email !== formData.email ||
      Number(snap.age) !== Number(formData.age) ||
      snap.goal !== formData.goal
    );
    if (hasChanged) {
      updateAccountProfile(formData);
      if (onUpdateUser) onUpdateUser(formData);
    }
    editSnapshotRef.current = null;
    setIsEditing(false);
  };

  return (
    <div className="dashboard-card profile-dashboard-card">
      {/* Header */}
      <div className="card-header-row">
        <h3 className="card-title-main">
          <User size={18} className="text-violet" />
          <span>{lang === 'ta' ? 'சுயவிவரம்' : 'Profile'}</span>
        </h3>
        <div className="flex items-center gap-2 flex-wrap">
          {onNavigateHistory && (
            <button
              type="button"
              className="btn-edit-profile-pill"
              onClick={onNavigateHistory}
              title={lang === 'ta' ? 'வகுப்பு & நேரலை வரலாறு' : 'Class & Live History'}
            >
              <Clock size={13} />
              <span>{lang === 'ta' ? 'வரலாறு' : 'History'}</span>
            </button>
          )}
          <button 
            type="button" 
            className="btn-edit-profile-pill"
            onClick={() => {
              if (!isEditing) {
                editSnapshotRef.current = {
                  name: formData.name,
                  username: formData.username,
                  email: formData.email,
                  age: formData.age,
                  goal: formData.goal
                };
                setIsEditing(true);
              } else {
                editSnapshotRef.current = null;
                setIsEditing(false);
              }
            }}
          >
            {isEditing ? <X size={13} /> : <Edit3 size={13} />}
            <span>
              {isEditing 
                ? (lang === 'ta' ? 'ரத்து செய்' : 'Cancel') 
                : (lang === 'ta' ? 'சுயவிவரம் திருத்து' : 'Edit Profile')}
            </span>
          </button>
        </div>
      </div>

      {/* User Header Strip */}
      <div className="profile-user-strip">
        <div className="profile-round-avatar relative-avatar-wrap">
          {formData.avatar ? (
            <img src={formData.avatar} alt={formData.name} className="profile-img-fit" />
          ) : (
            <img src="assets/images/pastel/nithya_3d_avatar.png" alt={formData.name} className="profile-img-fit" />
          )}

          {/* Quick Upload Button on Avatar */}
          <label className="avatar-camera-overlay-badge" title="Upload Profile Picture">
            <Camera size={13} />
            <input 
              type="file" 
              accept="image/*" 
              className="hidden-file-input" 
              onChange={handleImageUpload} 
            />
          </label>
        </div>

        <div className="profile-user-names">
          <h4 className="profile-name-bold">{formData.name}</h4>
          <span className="profile-role-sub">
            {lang === 'ta' ? 'யோகா ஆர்வலர்' : 'Yoga Enthusiast'}
          </span>
          {formData.avatar && (
            <button 
              type="button" 
              onClick={handleRemovePhoto} 
              className="text-xs text-muted hover-red flex items-center gap-1 mt-1 btn-plain-link"
              title="Remove profile image"
            >
              <Trash2 size={11} />
              <span>{lang === 'ta' ? 'புகைப்படம் நீக்கு' : 'Remove photo'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="profile-tabs-strip">
        {profileTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-strip-btn ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Inline Edit Form when isEditing is True */}
      {isEditing ? (
        <form onSubmit={handleSave} className="profile-edit-form-block flex flex-col gap-3 p-3 bg-subtle/40 rounded-2xl border border-subtle">
          <FloatingInput
            label={lang === 'ta' ? 'பெயர்' : 'Full Name'}
            id="profile-name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            icon={<User size={15} />}
            required
          />

          <FloatingInput
            label={lang === 'ta' ? 'மின்னஞ்சல்' : 'Email Address'}
            id="profile-email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            icon={<Mail size={15} />}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <FloatingInput
              label={lang === 'ta' ? 'வயது' : 'Age'}
              id="profile-age"
              type="number"
              value={formData.age}
              onChange={(e) => setFormData({ ...formData, age: Number(e.target.value) })}
              icon={<Calendar size={15} />}
            />

            <FloatingInput
              label={lang === 'ta' ? 'யோகா இலக்கு' : 'Wellness Goal'}
              id="profile-goal"
              value={formData.goal}
              onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
              icon={<Target size={15} />}
            />
          </div>

          <div className="profile-edit-actions-row flex items-center justify-end gap-2 pt-2">
            <button type="button" className="ya-btn ya-btn--soft text-xs px-3.5 py-2 cursor-pointer font-bold rounded-xl" onClick={() => setIsEditing(false)}>
              {lang === 'ta' ? 'ரத்து' : 'Cancel'}
            </button>
            <button type="submit" className="ya-btn ya-btn--primary text-xs px-4 py-2 cursor-pointer font-bold rounded-xl flex items-center gap-1.5 shadow-md shadow-primary/20">
              <Check size={14} />
              <span>{lang === 'ta' ? 'சுயவிவரம் சேமிக்க' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      ) : (
        /* Tab Content Switching */
        activeTab === 'Settings' ? (
          <div className="profile-settings-view">
            {/* Appearance & Wellness Theme Selector inside Settings */}
            <div className="profile-settings-box is-portal" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
              <div style={{ minWidth: 0 }}>
                <strong className="profile-settings-heading" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Palette size={16} style={{ color: '#C084FC' }} />
                  <span>{lang === 'ta' ? 'ஆப் தோற்றம் & வண்ண தீம்' : 'App Appearance & Color Theme'}</span>
                </strong>
                <span className="profile-settings-sub">
                  {lang === 'ta' ? 'உங்களுக்குப் பிடித்த யோகா வண்ண அமைப்பைத் தேர்ந்தெடுக்கவும்' : 'Choose your visual theme (Lavender, Emerald, Sunset, Astral, Obsidian)'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'light', label: '🌸 Lavender' },
                  { id: 'emerald', label: '🌿 Emerald' },
                  { id: 'sunset', label: '🌅 Sunset' },
                  { id: 'midnight', label: '🌌 Astral' },
                  { id: 'dark', label: '🌑 Obsidian' }
                ].map((opt) => {
                  const currentTheme = theme || (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') : 'light') || 'light';
                  const active = currentTheme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`ya-btn text-xs ${active ? 'ya-btn--primary' : 'ya-btn--soft'}`}
                      onClick={() => {
                        if (setTheme) setTheme(opt.id);
                        try {
                          localStorage.setItem('nithya_theme', JSON.stringify(opt.id));
                          document.documentElement.setAttribute('data-theme', opt.id);
                        } catch (_) {}
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {onNavigateHistory && (
              <div className="profile-settings-box is-portal">
                <div style={{ minWidth: 0 }}>
                  <strong className="profile-settings-heading" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={16} style={{ color: '#38BDF8' }} />
                    <span>{lang === 'ta' ? 'வகுப்பு & நேரலை கால் வரலாறு' : 'Class & Live Call History'}</span>
                  </strong>
                  <span className="profile-settings-sub">
                    {lang === 'ta' ? 'கலந்து கொண்ட வகுப்புகள், நேரம் மற்றும் கால அளவைப் பார்க்கவும்' : 'Review attended classes, start/end timestamps & duration'}
                  </span>
                </div>
                <button
                  type="button"
                  className="ya-btn ya-btn--soft"
                  onClick={onNavigateHistory}
                >
                  {lang === 'ta' ? 'வரலாறு காண்க →' : 'View History →'}
                </button>
              </div>
            )}

            {/* App Version & In-App Updater Box */}
            <div className="profile-settings-box is-updater">
              <div className="profile-settings-row-top">
                <div className="profile-settings-brand">
                  <div className="profile-settings-emoji-box">🚀</div>
                  <div style={{ minWidth: 0 }}>
                    <h4 className="profile-settings-heading">
                      {lang === 'ta' ? 'ஆப் பதிப்பு & நேரடி அப்டேட்' : 'App Version & In-App Updates'}
                    </h4>
                    <span className="profile-settings-sub">
                      {lang === 'ta' ? 'தற்போதைய பதிப்பு:' : 'Installed Version:'} <strong>v{CURRENT_APP_VERSION}</strong>
                    </span>
                  </div>
                </div>

                <span className="profile-version-badge">
                  {remoteUpdate?.version && (remoteUpdate.versionCode > CURRENT_BUILD_NUMBER || remoteUpdate.version !== CURRENT_APP_VERSION)
                    ? (lang === 'ta' ? `புதிய பதிப்பு v${remoteUpdate.version} தயார்!` : `New v${remoteUpdate.version} Ready!`)
                    : (lang === 'ta' ? 'லேட்டஸ்ட் பதிப்பு ✓' : 'Latest Release ✓')}
                </span>
              </div>

              {remoteUpdate?.notesTa && (
                <div className="profile-update-notes-card">
                  <strong>{lang === 'ta' ? 'அப்டேட் குறிப்புகள்:' : 'Update Notes:'}</strong>{' '}
                  {lang === 'ta' ? remoteUpdate.notesTa : remoteUpdate.notes}
                </div>
              )}

              <div className="profile-update-actions-row">
                <button
                  type="button"
                  className="ya-btn ya-btn--soft"
                  onClick={() => handleCheckUpdates(false)}
                  disabled={isCheckingUpdate}
                >
                  <RefreshCw size={13} className={isCheckingUpdate ? 'animate-spin' : ''} />
                  <span>
                    {isCheckingUpdate
                      ? (lang === 'ta' ? 'சரிபார்க்கிறது...' : 'Checking...')
                      : (lang === 'ta' ? 'அப்டேட் சரிபார்' : 'Check Updates')}
                  </span>
                </button>

                <button
                  type="button"
                  className="ya-btn ya-btn--primary"
                  onClick={handleTriggerUpdate}
                  disabled={isUpdatingApp}
                >
                  <RefreshCw size={13} className={isUpdatingApp ? 'animate-spin' : ''} />
                  <span>
                    {isUpdatingApp
                      ? (lang === 'ta' ? 'அப்டேட் ஆகிறது...' : 'Updating...')
                      : (lang === 'ta' ? 'அப்டேட் நவ்' : 'Update Now')}
                  </span>
                </button>

                <button
                  type="button"
                  className="ya-btn ya-btn--soft"
                  onClick={() => {
                    triggerApkDownload(remoteUpdate?.apkUrl);
                    if (showToast) {
                      showToast(
                        lang === 'ta' ? 'குரோமில் APK பதிவிறக்கம் தொடங்கியது ✓' : 'APK Download Started in Chrome ✓',
                        lang === 'ta' ? 'பதிவிறக்கம் முடிந்ததும் Notification-ஐ திறந்து Install செய்யவும்.' : 'Open Downloads notification once complete to Install.',
                        'success'
                      );
                    }
                  }}
                  title={lang === 'ta' ? 'நேரடியாக APK டவுன்லோட் செய்க' : 'Download Full APK'}
                >
                  <Download size={13} />
                  <span>{lang === 'ta' ? 'APK டவுன்லோட்' : 'Download APK'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearCache}
                  className="ya-btn ya-btn--soft"
                >
                  <RefreshCw size={13} />
                  <span>{lang === 'ta' ? 'லைவ் சிங்க்' : 'Live Sync'}</span>
                </button>
              </div>
            </div>

            {/* Password Recovery (Forgot Password via OTP) & OTP Delivery Settings */}
            <div className="profile-settings-box is-recovery">
              <div className="profile-settings-row-top">
                <div style={{ minWidth: 0 }}>
                  <strong className="profile-settings-heading" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Key size={15} style={{ color: '#A78BFA' }} />
                    <span>{lang === 'ta' ? 'கடவுச்சொல் மீட்பு & OTP அமைப்புகள்' : 'Forgot / Reset Password & OTP Delivery'}</span>
                  </strong>
                  <span className="profile-settings-sub">
                    {lang === 'ta'
                      ? 'OTP சரிபார்ப்பு மூலம் கடவுச்சொல்லை உடனே மாற்றலாம்.'
                      : 'Reset your password via 6-digit OTP right inside Settings.'}
                  </span>
                </div>
                <div className="profile-update-actions-row">
                  <button
                    type="button"
                    className="ya-btn ya-btn--soft"
                    onClick={() => { setShowResetBox(prev => !prev); setResetErr(''); setResetMsg(''); }}
                  >
                    <Lock size={13} />
                    <span>{showResetBox ? (lang === 'ta' ? 'மூடு' : 'Close') : (lang === 'ta' ? 'கடவுச்சொல் மாற்று' : 'Reset Password')}</span>
                  </button>
                  <button
                    type="button"
                    className="ya-btn ya-btn--soft"
                    onClick={() => setShowEmailJsConfig(prev => !prev)}
                  >
                    <Mail size={13} />
                    <span>{lang === 'ta' ? 'EmailJS OTP' : 'OTP Email Gateway'}</span>
                  </button>
                </div>
              </div>

              {showResetBox && (
                <div className="profile-reset-panel">
                  {resetErr && <div className="auth-gate-error">{resetErr}</div>}
                  {resetMsg && <div className="auth-gate-success">{resetMsg}</div>}
                  {resetOtpStep === 1 ? (
                    <div className="profile-update-actions-row">
                      <button
                        type="button"
                        className={`auth-otp-channel-pill ${resetChannel === 'sms' ? 'active' : ''}`}
                        onClick={() => setResetChannel('sms')}
                      >
                        {lang === 'ta' ? 'மொபைல் OTP' : 'Mobile OTP'}
                      </button>
                      <button
                        type="button"
                        className={`auth-otp-channel-pill ${resetChannel === 'email' ? 'active' : ''}`}
                        onClick={() => setResetChannel('email')}
                      >
                        {lang === 'ta' ? 'ஜிமெயில் OTP' : 'Gmail OTP'}
                      </button>
                      <button
                        type="button"
                        className="ya-btn ya-btn--primary"
                        onClick={handleSettingsSendResetOtp}
                        disabled={resetBusy}
                      >
                        {resetBusy ? '...' : (lang === 'ta' ? 'OTP அனுப்பு' : 'Send Reset OTP')}
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSettingsCompletePasswordReset} className="profile-reset-form">
                      {resetPreviewOtp && (
                        <div className="auth-otp-preview-box">
                          <span>{lang === 'ta' ? 'சோதனை OTP குறியீடு:' : 'Preview OTP:'} <strong>{resetPreviewOtp}</strong></span>
                          <button type="button" className="auth-otp-fill-btn" onClick={() => setResetOtpCode(resetPreviewOtp)}>
                            Auto-Fill
                          </button>
                        </div>
                      )}
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        className="profile-reset-input"
                        placeholder={lang === 'ta' ? '6-இலக்க OTP' : 'Enter 6-digit OTP'}
                        value={resetOtpCode}
                        onChange={(e) => setResetOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        required
                      />
                      <input
                        type="password"
                        className="profile-reset-input"
                        placeholder={lang === 'ta' ? 'புதிய கடவுச்சொல் (6+ எழுத்துகள்)' : 'New password (min 6 chars)'}
                        value={resetNewPass}
                        onChange={(e) => setResetNewPass(e.target.value)}
                        required
                      />
                      <div className="profile-update-actions-row">
                        <button type="submit" className="ya-btn ya-btn--primary" disabled={resetBusy}>
                          {lang === 'ta' ? 'கடவுச்சொல் சேமி' : 'Save New Password'}
                        </button>
                        <button type="button" className="ya-btn ya-btn--soft" onClick={() => setResetOtpStep(1)}>
                          {lang === 'ta' ? 'பின்செல்' : 'Back'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {showEmailJsConfig && (
                <div className="profile-reset-panel">
                  <p className="profile-settings-sub" style={{ margin: '0 0 8px' }}>
                    {lang === 'ta'
                      ? 'இலவச EmailJS விவரங்களைச் சேர்த்தால் உங்கள் Gmail-க்கு நேரடியாக OTP அனுப்பப்படும்.'
                      : 'Optional: add your EmailJS Service ID, Template ID & Public Key to send live Gmail OTPs directly.'}
                  </p>
                  <div className="profile-emailjs-grid">
                    <input
                      type="text"
                      className="profile-reset-input"
                      placeholder="EmailJS Service ID"
                      value={emailJsCfg.serviceId}
                      onChange={(e) => setEmailJsCfg({ ...emailJsCfg, serviceId: e.target.value })}
                    />
                    <input
                      type="text"
                      className="profile-reset-input"
                      placeholder="EmailJS Template ID"
                      value={emailJsCfg.templateId}
                      onChange={(e) => setEmailJsCfg({ ...emailJsCfg, templateId: e.target.value })}
                    />
                    <input
                      type="text"
                      className="profile-reset-input"
                      placeholder="EmailJS Public Key"
                      value={emailJsCfg.publicKey}
                      onChange={(e) => setEmailJsCfg({ ...emailJsCfg, publicKey: e.target.value })}
                    />
                  </div>
                  <div className="profile-update-actions-row" style={{ marginTop: '8px' }}>
                    <button
                      type="button"
                      className="ya-btn ya-btn--primary"
                      onClick={() => {
                        saveEmailJsConfig(emailJsCfg);
                        setShowEmailJsConfig(false);
                        if (showToast) showToast('OTP Email Gateway Saved ✓', '', 'success');
                      }}
                    >
                      {lang === 'ta' ? 'சேமி' : 'Save Gateway'}
                    </button>
                    <button
                      type="button"
                      className="ya-btn ya-btn--soft"
                      onClick={() => {
                        saveEmailJsConfig(null);
                        setEmailJsCfg({ serviceId: '', templateId: '', publicKey: '' });
                        setShowEmailJsConfig(false);
                      }}
                    >
                      {lang === 'ta' ? 'நீக்கு' : 'Clear'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Actions & Cache Clear */}
            <div className="profile-quick-actions-grid">
              <div className="profile-quick-action-tile">
                <div>
                  <strong className="profile-settings-heading">{lang === 'ta' ? 'ஆப் கேச் (Cache) ரீசெட்' : 'Reset Web Cache'}</strong>
                  <span className="profile-settings-sub">{lang === 'ta' ? 'சமீபத்திய மாற்றங்களைப் பெற' : 'Fetch freshest assets immediately'}</span>
                </div>
                <button type="button" className="ya-btn ya-btn--soft" onClick={handleClearCache}>
                  {lang === 'ta' ? 'ரீசெட்' : 'Clear'}
                </button>
              </div>

              <div className="profile-quick-action-tile">
                <div>
                  <strong className="profile-settings-heading">{lang === 'ta' ? 'அலாரம் ஒலி சோதனை' : 'Test Reminder Sound'}</strong>
                  <span className="profile-settings-sub">{lang === 'ta' ? 'அலாரம் சத்தத்தைச் சோதிக்க' : 'Check if bell chime rings'}</span>
                </div>
                <button type="button" className="ya-btn ya-btn--soft" onClick={() => audioEngine.playAlarmChime()}>
                  🔔 {lang === 'ta' ? 'ஒலி எழுப்பு' : 'Play Bell'}
                </button>
              </div>
            </div>

            {/* Instructor & Admin Portal Card */}
            <div className="profile-settings-box is-portal">
              <div style={{ minWidth: 0 }}>
                <strong className="profile-settings-heading" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={16} style={{ color: '#A78BFA' }} />
                  <span>{lang === 'ta' ? 'யோகா பயிற்றுநர் & அட்மின் போர்ட்டல்' : 'Instructor & Admin Portal'}</span>
                </strong>
                <span className="profile-settings-sub">
                  {lang === 'ta' ? 'புதிய நேரலை வகுப்பை உருவாக்க மற்றும் நிர்வகிக்க உள்நுழையவும்' : 'Sign in or manage live rooms & registered accounts'}
                </span>
              </div>
              <button
                type="button"
                className="ya-btn ya-btn--primary"
                onClick={() => {
                  if (onNavigateAdmin) {
                    onNavigateAdmin();
                  } else {
                    try {
                      localStorage.setItem('nithya_active_tab', 'admin');
                      window.location.reload();
                    } catch (_) {}
                  }
                }}
              >
                {lang === 'ta' ? 'அட்மின் போர்ட்டல் →' : 'Open Admin Portal →'}
              </button>
            </div>

            {/* Account Management & Security Zone */}
            <div className="profile-settings-box is-danger">
              <div className="profile-settings-row-top">
                <div style={{ minWidth: 0 }}>
                  <strong className="profile-settings-heading" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#FB7185' }}>
                    <User size={16} />
                    <span>{lang === 'ta' ? 'கணக்கு மேலாண்மை & பாதுகாப்பு' : 'Account Management & Security'}</span>
                  </strong>
                  <span className="profile-settings-sub">
                    {lang === 'ta'
                      ? 'கணக்கிலிருந்து வெளியேறலாம் அல்லது கணக்கை நீக்கலாம்'
                      : 'Sign out of your session or permanently delete your account'}
                  </span>
                </div>

                <div className="profile-update-actions-row">
                  <button
                    type="button"
                    onClick={() => setShowLogoutModal(true)}
                    className="ya-btn ya-btn--soft"
                  >
                    <LogOut size={14} />
                    <span>{lang === 'ta' ? 'லாக் அவுட்' : 'Log Out'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDeletePassword('');
                      setDeleteError('');
                      setCountdownActive(false);
                      setShowDeleteModal(true);
                    }}
                    className="ya-btn profile-btn-danger"
                  >
                    <Trash2 size={14} />
                    <span>{lang === 'ta' ? 'கணக்கை நீக்கு' : 'Delete Account'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'Preferences' ? (
          <div className="profile-preferences-view p-3 flex flex-col gap-3">
            {/* Upload Preferences (Wi-Fi Only) - Reference Image 3 */}
            <div className="p-3.5 rounded-xl border border-subtle bg-card flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <strong className="text-xs text-heading block">
                  {lang === 'ta' ? 'பதிவேற்ற விருப்பம் (Wi-Fi மட்டும்)' : 'Upload Preferences (Wi-Fi Only)'}
                </strong>
                <span className="text-[11px] text-muted block mt-0.5">
                  {lang === 'ta' ? 'மொபைல் டேட்டாவைச் சேமிக்க Wi-Fi-ல் மட்டுமே மீடியா மற்றும் வருகைப் பதிவுகள் பதிவேற்றப்படும்' : 'Only upload logs, attendance and media when connected to Wi-Fi'}
                </span>
              </div>
              <button
                type="button"
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${wifiOnly ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-700'}`}
                role="switch"
                aria-checked={wifiOnly}
                onClick={handleToggleWifiOnly}
                title="Toggle Wi-Fi Only Uploads"
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${wifiOnly ? 'translate-x-5' : 'translate-x-0'}`}
                />
              </button>
            </div>

            {/* Auto Update Notification */}
            <div className="p-3.5 rounded-xl border border-subtle bg-card flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <strong className="text-xs text-heading block">
                  {lang === 'ta' ? 'தானியங்கி அப்டேட் அறிவிப்பு' : 'Auto Update Notification'}
                </strong>
                <span className="text-[11px] text-muted block mt-0.5">
                  {lang === 'ta' ? 'புதிய மாற்றங்கள் வந்தால் திரையில் உடனடியாகத் தெரிவிக்கும்' : 'Notify when a new version is pushed to GitHub'}
                </span>
              </div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 shrink-0">
                {lang === 'ta' ? 'இயக்கப்பட்டுள்ளது ✓' : 'Enabled ✓'}
              </span>
            </div>
          </div>
        ) : (
          /* Profile Details & Quote Box Flex Row (Personal Info) */
          <div className="profile-content-split">
            {/* Left: Info Key-Values & Verified Proof */}
            <div className="profile-details-list">
              <div className="detail-field-row">
                <span className="field-key-label">{lang === 'ta' ? 'பெயர்:' : 'Name:'}</span>
                <strong className="field-val-text">{formData.name}</strong>
              </div>

              {formData.username && (
                <div className="detail-field-row">
                  <span className="field-key-label">{lang === 'ta' ? 'பயனர் பெயர்:' : 'Username:'}</span>
                  <strong className="field-val-text font-mono">@{formData.username}</strong>
                </div>
              )}

              <div className="detail-field-row">
                <span className="field-key-label">{lang === 'ta' ? 'ஜிமெயில்:' : 'Gmail / Email:'}</span>
                <span className="field-val-text email-val">{formData.email}</span>
              </div>

              <div className="detail-field-row">
                <span className="field-key-label">{lang === 'ta' ? 'மொபைல் எண்:' : 'Mobile No:'}</span>
                <span className="field-val-text font-mono">
                  {formData.phone || (lang === 'ta' ? 'பதிவு செய்யப்படவில்லை' : 'Not linked yet')}
                </span>
              </div>

              {formData.proofId && (
                <div className="detail-field-row">
                  <span className="field-key-label">{lang === 'ta' ? 'கணக்கு சான்று (Proof):' : 'Account Proof ID:'}</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 font-mono text-[11px] font-bold">
                    <ShieldCheck size={12} />
                    {formData.proofId}
                  </span>
                </div>
              )}

              <div className="detail-field-row">
                <span className="field-key-label">{lang === 'ta' ? 'வயது:' : 'Age:'}</span>
                <span className="field-val-text">{formData.age}</span>
              </div>

              <div className="detail-field-row">
                <span className="field-key-label">{lang === 'ta' ? 'இலக்கு:' : 'Goal:'}</span>
                <span className="field-val-text">{formData.goal}</span>
              </div>

              <div className="detail-field-row">
                <span className="field-key-label">{lang === 'ta' ? 'இணைந்தது:' : 'Joined:'}</span>
                <span className="field-val-text">{formData.joined}</span>
              </div>
            </div>

            {/* Right: Lotus Quote Card Box */}
            <div className="profile-quote-card-box">
              <div className="quote-lotus-wrap">
                <svg viewBox="0 0 24 24" className="quote-lotus-icon">
                  <path d="M12 2C12 2 15 7 15 11C15 12.7 13.7 14 12 14C10.3 14 9 12.7 9 11C9 7 12 2 12 2ZM6.5 7.5C6.5 7.5 10 10.5 10.5 13C11 15 9.5 16.5 7.5 16.5C5.5 16.5 4.5 14.5 4.5 13C4.5 10 6.5 7.5 6.5 7.5ZM17.5 7.5C17.5 7.5 19.5 10 19.5 13C19.5 14.5 18.5 16.5 16.5 16.5C14.5 16.5 13 15 13.5 13C14 10.5 17.5 7.5 17.5 7.5ZM12 15C13.5 15 18 16.5 19.5 19C19.5 19 16 20.5 12 20.5C8 20.5 4.5 19 4.5 19C6 16.5 10.5 15 12 15Z" />
                </svg>
              </div>
              <p className="quote-mind-body">
                {lang === 'ta' ? '"ஆரோக்கியமான மனமே மகிழ்ச்சியான வாழ்க்கைக்கு வழிவகுக்கும்."' : '"A healthy mind leads to a happy life."'}
              </p>
            </div>
          </div>
        )
      )}

      {/* Account Deletion Confirmation Modal via Portal */}
      {showDeleteModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div
          className="profile-confirm-overlay ya-reveal"
          onClick={() => {
            if (!countdownActive && !isDeleting) {
              setShowDeleteModal(false);
              setDeletePassword('');
              setDeleteError('');
            }
          }}
        >
          <div
            className="profile-confirm-card is-danger"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="profile-confirm-header is-danger">
              <div className="profile-confirm-title-row">
                <div className="profile-confirm-icon is-danger">
                  <Trash2 size={18} />
                </div>
                <div>
                  <h3 className="profile-confirm-title">
                    {lang === 'ta' ? 'கணக்கை நிரந்தரமாக நீக்கு' : 'Permanently Delete Account'}
                  </h3>
                  <span className="profile-confirm-sub">
                    {lang === 'ta' ? 'அனைத்து தரவுகளும் நிரந்தரமாக அழிக்கப்படும்' : 'Irreversible permanent account purge'}
                  </span>
                </div>
              </div>
              {!countdownActive && !isDeleting && (
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeletePassword('');
                    setDeleteError('');
                  }}
                  className="profile-confirm-close"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {/* Error Message */}
            {deleteError && (
              <div className="profile-confirm-error">
                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>{deleteError}</span>
              </div>
            )}

            {!countdownActive ? (
              <form onSubmit={handleStartDeleteCountdown} className="profile-confirm-form">
                <p className="profile-confirm-body">
                  {lang === 'ta'
                    ? 'எச்சரிக்கை: இந்தச் செயல் உங்கள் வகுப்புகள், குறிப்புகள், வருகைப் பதிவுகள் மற்றும் சுயவிவரத் தரவுகள் அனைத்தையும் தரவுத்தளத்திலிருந்து நிரந்தரமாக அழிக்கும். இதை மீட்டெடுக்க முடியாது.'
                    : 'Warning: This action will permanently wipe all your hosted classes, attendance logs, and profile records from the database. This cannot be undone.'}
                </p>

                <div>
                  <label className="auth-gate-label" style={{ marginBottom: '6px', display: 'block' }}>
                    {lang === 'ta' ? 'கடவுச்சொல்லை உள்ளிடவும் (Verify Password):' : 'Enter Password to Confirm:'}
                  </label>
                  <FloatingInput
                    type="password"
                    label={lang === 'ta' ? 'கடவுச்சொல் (Password)' : 'Account Password'}
                    value={deletePassword}
                    onChange={(e) => {
                      setDeletePassword(e.target.value);
                      if (deleteError) setDeleteError('');
                    }}
                    icon={<Lock size={15} />}
                    required
                    placeholder="••••••••"
                  />
                </div>

                <div className="profile-confirm-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteModal(false);
                      setDeletePassword('');
                      setDeleteError('');
                    }}
                    className="profile-confirm-btn is-cancel"
                  >
                    {lang === 'ta' ? 'ரத்து செய்' : 'Cancel'}
                  </button>

                  <button
                    type="submit"
                    className="profile-confirm-btn is-danger"
                  >
                    <Trash2 size={14} />
                    <span>{lang === 'ta' ? 'தொடரவும் (10s Countdown)' : 'Proceed to Delete'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '16px 0', textAlign: 'center', gap: '12px' }}>
                <div style={{ width: '100%' }}>
                  <TimedUndoAction
                    initialSeconds={10}
                    autoStart={true}
                    deleteLabel={lang === 'ta' ? 'கணக்கை நீக்கு (Delete)' : 'Delete Account'}
                    undoLabel={lang === 'ta' ? 'நீக்குதலை ரத்து செய்' : 'Cancel Delete'}
                    onDelete={handleExecuteAccountDeletion}
                    onCancel={() => {
                      setCountdownActive(false);
                      setDeleteError(lang === 'ta' ? 'நீக்குதல் ரத்து செய்யப்பட்டது.' : 'Deletion cancelled.');
                    }}
                  />
                </div>
                <p className="profile-confirm-sub">
                  {lang === 'ta'
                    ? '10 விநாடிகளுக்குள் "Cancel Delete" அழுத்தினால் கணக்கு நீக்கப்படாது; நேரம் முடிந்ததும் தானாகவே கணக்கு நீங்கி முதல் பக்கத்திற்குச் செல்லும்.'
                    : 'Tap Cancel Delete within 10s to stop deletion, or wait for automatic permanent deletion & return to Sign In.'}
                </p>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Logout Confirmation Dialog Modal (Portaled) */}
      {showLogoutModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div
          className="profile-confirm-overlay ya-reveal"
          onClick={() => setShowLogoutModal(false)}
        >
          <div
            className="profile-confirm-card is-warning"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="profile-confirm-header">
              <div className="profile-confirm-title-row">
                <div className="profile-confirm-icon is-warning">
                  <LogOut size={19} />
                </div>
                <div>
                  <h3 className="profile-confirm-title">
                    {lang === 'ta' ? 'வெளியேறுவதை உறுதிப்படுத்தவும்' : 'Confirm Sign Out'}
                  </h3>
                  <span className="profile-confirm-sub">
                    {lang === 'ta' ? 'அமர்வு பாதுகாப்பு' : 'Session Security & Sign Out'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="profile-confirm-close"
              >
                <X size={18} />
              </button>
            </div>

            <p className="profile-confirm-body">
              {lang === 'ta'
                ? 'உங்கள் தற்போதைய அமர்விலிருந்து வெளியேற விரும்புகிறீர்களா? உங்கள் கணக்குத் தரவுகள் அனைத்தும் பாதுகாப்பாக இருக்கும், நீங்கள் எப்போது வேண்டுமானாலும் மீண்டும் உள்நுழையலாம்.'
                : 'Are you sure you want to log out of your session? Your profile and class data remain safe, and you can sign in anytime.'}
            </p>

            <div className="profile-confirm-actions">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="profile-confirm-btn is-cancel"
              >
                {lang === 'ta' ? 'ரத்து செய்' : 'Cancel'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLogoutModal(false);
                  handleLogout();
                }}
                className="profile-confirm-btn is-warning"
              >
                <LogOut size={14} />
                <span>{lang === 'ta' ? 'ஆம், வெளியேறு' : 'Yes, Sign Out'}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

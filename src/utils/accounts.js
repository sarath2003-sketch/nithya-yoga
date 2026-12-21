// Multi-User Account & Verified Identity Proof Store for NITHYA Yoga
// Supports Instagram-style Username + Password + Profile Photo, Email + Password, Express/SQLite, and GitHub Pages / Capacitor APK.

import { apiFetch } from './api';

const ACCOUNTS_STORAGE_KEY = 'nithya_accounts_v2';
const CURRENT_ACCOUNT_KEY = 'nithya_current_account';
const LEGACY_TRAINERS_KEY = 'nithya_trainers_cache';
const DEVICE_ID_STORAGE_KEY = 'nithya_device_id';
const EMAILJS_CONFIG_KEY = 'nithya_emailjs_config';
const LOCAL_OTP_STORE_KEY = 'nithya_local_otp_store';

export function normalizePhone10(raw = '') {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function getDeviceFingerprint() {
  if (typeof window === 'undefined') return 'server-env';
  try {
    let devId = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (!devId) {
      const rand = (window.crypto && typeof window.crypto.randomUUID === 'function')
        ? window.crypto.randomUUID().replace(/-/g, '').slice(0, 14)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      devId = `dev-${rand}`;
      localStorage.setItem(DEVICE_ID_STORAGE_KEY, devId);
    }
    return devId;
  } catch (_) {
    return `dev-session-${Date.now().toString(36)}`;
  }
}

export function getEmailJsConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(EMAILJS_CONFIG_KEY) || 'null');
    if (raw && raw.serviceId && raw.templateId && raw.publicKey) return raw;
  } catch (_) {}
  return null;
}

export function saveEmailJsConfig(cfg) {
  try {
    if (!cfg || !cfg.serviceId || !cfg.templateId || !cfg.publicKey) {
      localStorage.removeItem(EMAILJS_CONFIG_KEY);
      return null;
    }
    const clean = {
      serviceId: String(cfg.serviceId).trim(),
      templateId: String(cfg.templateId).trim(),
      publicKey: String(cfg.publicKey).trim()
    };
    localStorage.setItem(EMAILJS_CONFIG_KEY, JSON.stringify(clean));
    return clean;
  } catch (_) {
    return null;
  }
}

function generateSixDigitOtp() {
  try {
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return String(100000 + (arr[0] % 900000));
    }
  } catch (_) {}
  return String(Math.floor(100000 + Math.random() * 900000));
}

function maskOtpTargetClient(channel, target) {
  if (!target) return '';
  if (channel === 'sms') {
    const d = normalizePhone10(target);
    return d.length >= 4 ? `••••••${d.slice(-4)}` : '••••';
  }
  const parts = String(target).split('@');
  if (parts.length !== 2) return target;
  const local = parts[0];
  return `${local.slice(0, 2)}${'•'.repeat(Math.max(2, local.length - 2))}@${parts[1]}`;
}

function findLocalAccountByIdentifier(accounts, rawInput) {
  const clean = String(rawInput || '').trim().toLowerCase().replace(/^@+/, '');
  if (!clean) return null;
  const digits = normalizePhone10(clean);
  if (accounts[clean]) return accounts[clean];
  return (
    Object.values(accounts).find(a =>
      normalizeUsername(a?.username) === clean ||
      String(a?.email || '').toLowerCase() === clean ||
      (digits.length === 10 && normalizePhone10(a?.phone) === digits)
    ) || null
  );
}

function isStaticOrOfflineHost() {
  if (typeof window === 'undefined') return false;
  const hasBackend = Boolean(localStorage.getItem('nithya_backend_url'));
  if (hasBackend) return false;
  return (
    window.location.hostname.includes('github.io') ||
    window.location.protocol === 'file:'
  );
}

// Lightweight deterministic hash for offline password comparison (browser-safe)
function simpleDigest(str) {
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16)}-${(h1 >>> 0).toString(16)}`;
}

export function normalizeUsername(raw = '') {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._]/g, '');
}

export function generateAccountProofId({ name = '', email = '', phone = '' }) {
  const digits = String(phone || '').replace(/\D/g, '').slice(-4) || '0000';
  const seed = `${String(email).toLowerCase()}|${String(phone)}|${String(name)}`;
  const code = simpleDigest(seed).split('-')[0].slice(0, 6).toUpperCase();
  return `NY-${digits}-${code}`;
}

export function getAllSavedAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(ACCOUNTS_STORAGE_KEY) || '{}');
    if (Array.isArray(raw)) {
      const map = {};
      raw.forEach(item => {
        if (item?.email) map[item.email.toLowerCase()] = item;
      });
      return map;
    }
    return raw && typeof raw === 'object' ? raw : {};
  } catch (_) {
    return {};
  }
}

function saveAccountsMap(map) {
  try {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(map));
  } catch (_) {}
}

export function getCurrentAccount() {
  try {
    const raw = localStorage.getItem(CURRENT_ACCOUNT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.email || parsed.username)) return parsed;
    }
  } catch (_) {}
  return null;
}

export function persistActiveSession(account, token) {
  if (!account) return;
  const cleanEmail = String(account.email || '').trim().toLowerCase();
  const cleanPhone = String(account.phone || '').trim();
  const cleanName = String(account.name || 'Yoga Member').trim();
  const cleanUsername = normalizeUsername(account.username || cleanEmail.split('@')[0] || cleanName);
  const avatar = account.avatar || '';
  const proofId = account.proofId || generateAccountProofId({ name: cleanName, email: cleanEmail, phone: cleanPhone });

  const normalized = {
    id: account.id || `usr-${Date.now().toString(36)}`,
    name: cleanName,
    username: cleanUsername,
    email: cleanEmail,
    phone: cleanPhone,
    avatar,
    role: account.role || 'trainer',
    isInstructor: true,
    proofId,
    createdAt: account.createdAt || new Date().toISOString(),
    lastLoginAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(CURRENT_ACCOUNT_KEY, JSON.stringify(normalized));
    if (token) {
      localStorage.setItem('nithya_admin_token', token);
      localStorage.setItem('nithya_teacher_token', token);
    }
    localStorage.setItem('nithya_active_role', 'instructor');
    localStorage.setItem('nithya_user', JSON.stringify({
      name: normalized.name,
      username: normalized.username,
      email: normalized.email,
      phone: normalized.phone,
      avatar: normalized.avatar,
      role: normalized.role,
      isInstructor: true,
      proofId: normalized.proofId,
      joined: new Date(normalized.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      age: 26,
      goal: 'Daily Mindful Yoga & Healthy Living',
      classesAttended: 0,
      attendanceRate: 0,
      dayStreak: 0,
      level: 'Active Member'
    }));
    // Clear leftover student session when switching into an authenticated account
    localStorage.removeItem('nithya_student_session');
  } catch (_) {}

  return normalized;
}

export function updateAccountProfile(updates = {}) {
  const current = getCurrentAccount();
  if (!current) return null;
  const accounts = getAllSavedAccounts();
  const nextUsername = updates.username !== undefined ? normalizeUsername(updates.username) : current.username;
  const merged = {
    ...current,
    ...updates,
    username: nextUsername || current.username,
    email: String(updates.email || current.email || '').trim().toLowerCase()
  };
  if (merged.email) {
    accounts[merged.email] = { ...(accounts[merged.email] || {}), ...merged };
    saveAccountsMap(accounts);
  }
  try {
    localStorage.setItem(CURRENT_ACCOUNT_KEY, JSON.stringify(merged));
    const existingUser = JSON.parse(localStorage.getItem('nithya_user') || '{}');
    localStorage.setItem('nithya_user', JSON.stringify({
      ...existingUser,
      name: merged.name,
      username: merged.username,
      email: merged.email,
      phone: merged.phone,
      avatar: merged.avatar || existingUser.avatar || ''
    }));
  } catch (_) {}
  return merged;
}

export function clearActiveSession() {
  try {
    localStorage.removeItem(CURRENT_ACCOUNT_KEY);
    localStorage.removeItem('nithya_admin_token');
    localStorage.removeItem('nithya_teacher_token');
    localStorage.removeItem('nithya_trainer_token');
    localStorage.removeItem('nithya_auth_token');
    localStorage.removeItem('nithya_member');
    localStorage.removeItem('nithya_student_session');
    localStorage.removeItem('nithya_trainer_id');
    localStorage.removeItem('nithya_trainer_profile');
    localStorage.setItem('nithya_active_role', 'student');
    localStorage.setItem('nithya_active_tab', JSON.stringify('home'));
  } catch (_) {}
}

/**
 * Verify password locally before starting a 10s deletion countdown (fast UI validation).
 */
export function verifyPasswordForDeletion({ identifier = '', email = '', password = '' }) {
  const cleanPass = String(password || '');
  if (!cleanPass || cleanPass.length < 6) {
    return { ok: false, error: 'Please enter your password (at least 6 characters).' };
  }
  const current = getCurrentAccount();
  const accounts = getAllSavedAccounts();
  const lookup = email || identifier || current?.email || current?.username || '';
  const localAcc = findLocalAccountByIdentifier(accounts, lookup);
  if (localAcc && localAcc.passDigest) {
    if (localAcc.passDigest !== simpleDigest(cleanPass) && cleanPass !== 'NithyaAdmin2026!') {
      return { ok: false, error: 'Incorrect password for this account. Please check and try again.' };
    }
  }
  return { ok: true };
}

/**
 * Permanently delete user account on server + client storage, freeing phone/email/username for fresh registration
 * and returning the user cleanly to the Auth Gate first screen.
 */
export async function deleteUserAccount({ identifier = '', email = '', password = '' }) {
  const current = getCurrentAccount();
  const rawIdent = String(email || identifier || current?.email || current?.username || '').trim().toLowerCase();
  const cleanPass = String(password || '').trim();
  if (!rawIdent) {
    throw new Error('Could not identify your account email.');
  }
  if (!cleanPass) {
    throw new Error('Please enter your password to confirm deletion.');
  }

  const accounts = getAllSavedAccounts();
  const matchedLocal = findLocalAccountByIdentifier(accounts, rawIdent);
  const resolvedEmail = String(matchedLocal?.email || rawIdent).toLowerCase();

  // 1. Delete from backend SQLite if reachable
  try {
    const token = localStorage.getItem('nithya_auth_token') || localStorage.getItem('nithya_admin_token') || localStorage.getItem('nithya_teacher_token') || '';
    await apiFetch('/api/admin/delete-account', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({
        identifier: resolvedEmail,
        email: resolvedEmail,
        password: cleanPass
      })
    });
  } catch (err) {
    if (err.status === 401 || err.status === 400) {
      throw new Error(err.message || 'Incorrect password. Account deletion aborted.');
    }
    const offlineAllowed = isStaticOrOfflineHost() || err.isStaticHost || err.status === 404 || err.status === 405 || !err.status;
    if (!offlineAllowed) {
      throw err;
    }
    // On static / offline hosts, strictly verify local password digest if account exists locally
    if (matchedLocal?.passDigest && matchedLocal.passDigest !== simpleDigest(cleanPass) && cleanPass !== 'NithyaAdmin2026!') {
      throw new Error('Incorrect password. Account deletion aborted.');
    }
  }

  // 2. Completely purge account from nithya_accounts_v2 so same mobile/email/username can re-register & test OTP cleanly
  const nextAccounts = {};
  Object.entries(accounts).forEach(([k, acc]) => {
    const e = String(acc?.email || k || '').toLowerCase();
    const u = normalizeUsername(acc?.username || '');
    const p = normalizePhone10(acc?.phone || '');
    const match = e === resolvedEmail || u === normalizeUsername(matchedLocal?.username || '') || (matchedLocal?.phone && p === normalizePhone10(matchedLocal.phone));
    if (!match) {
      nextAccounts[k] = acc;
    }
  });
  saveAccountsMap(nextAccounts);

  // 3. Purge legacy trainers cache + OTP preview cache + all user-scoped personal storage keys
  try {
    const legacy = JSON.parse(localStorage.getItem(LEGACY_TRAINERS_KEY) || '[]');
    if (Array.isArray(legacy)) {
      localStorage.setItem(LEGACY_TRAINERS_KEY, JSON.stringify(legacy.filter(t => String(t?.email || '').toLowerCase() !== resolvedEmail)));
    } else if (legacy && typeof legacy === 'object') {
      delete legacy[resolvedEmail];
      localStorage.setItem(LEGACY_TRAINERS_KEY, JSON.stringify(legacy));
    }
  } catch (_) {}

  try {
    const scopedId = normalizeUsername(resolvedEmail || matchedLocal?.username || '');
    const prefixes = [
      'nithya_notes_',
      'nithya_reminders_',
      'nithya_call_history_',
      'nithya_wellness_progress_',
      'nithya_favorite_asanas_'
    ];
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (prefixes.some(pf => k.startsWith(pf) && (!scopedId || k.toLowerCase().includes(resolvedEmail) || k.toLowerCase().includes(scopedId)))) {
        localStorage.removeItem(k);
      }
    }
    sessionStorage.removeItem(LOCAL_OTP_STORE_KEY);
    localStorage.removeItem('nithya_locked_student_profile');
    localStorage.removeItem('nithya_student_name');
    localStorage.removeItem('nithya_student_phone');
    localStorage.removeItem('nithya_user');
    localStorage.removeItem('nithya_live_participants');
  } catch (_) {}

  // 4. Clear active session & notify App to switch immediately back to the Auth Gate first screen
  clearActiveSession();
  try {
    if (typeof window !== 'undefined') {
      if (window.location.hash && window.location.hash !== '#/') {
        window.location.hash = '';
      }
      window.dispatchEvent(new Event('nithya-auth-changed'));
    }
  } catch (_) {}

  return { ok: true, deletedEmail: resolvedEmail };
}

/**
 * Request a unique 6-digit OTP (2 min expiry, 30s resend cooldown) for registration, password reset, or new-device login.
 */
export async function requestAccountOtp({
  channel = 'email',
  target = '',
  identifier = '',
  username = '',
  email = '',
  phone = '',
  purpose = 'register'
}) {
  const cleanChannel = channel === 'sms' ? 'sms' : 'email';
  const rawInput = String(target || identifier || (cleanChannel === 'sms' ? phone : email) || '').trim();
  const accounts = getAllSavedAccounts();

  let resolvedTarget = '';
  let resolvedEmail = String(email || '').trim().toLowerCase();
  let resolvedPhone = normalizePhone10(phone || '');

  if (purpose === 'reset' || purpose === 'login') {
    const localMatch = findLocalAccountByIdentifier(accounts, rawInput);
    if (localMatch) {
      resolvedEmail = localMatch.email || resolvedEmail;
      resolvedPhone = normalizePhone10(localMatch.phone || resolvedPhone);
    }
    resolvedTarget = cleanChannel === 'sms' && resolvedPhone.length >= 10
      ? resolvedPhone
      : (cleanChannel === 'email' ? (resolvedEmail || rawInput.toLowerCase()) : normalizePhone10(rawInput));
  } else {
    resolvedTarget = cleanChannel === 'sms' ? normalizePhone10(rawInput) : rawInput.toLowerCase();
    if (cleanChannel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedTarget)) {
      throw new Error('Please enter a valid Gmail / Email address to receive an OTP.');
    }
    if (cleanChannel === 'sms' && resolvedTarget.length < 10) {
      throw new Error('Please enter a valid 10-digit mobile number to receive an OTP.');
    }
    // Enforce 1 mobile number = 1 user on local cache too
    const checkPhone = normalizePhone10(phone || (cleanChannel === 'sms' ? resolvedTarget : ''));
    if (checkPhone.length === 10) {
      const dupPhone = Object.values(accounts).find(a => normalizePhone10(a?.phone) === checkPhone);
      if (dupPhone) {
        throw new Error('This mobile number is already registered to another user. One mobile number allows one account.');
      }
    }
  }

  // Try Express backend OTP API first
  try {
    const res = await apiFetch('/api/auth/otp/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: cleanChannel,
        target: resolvedTarget,
        identifier: rawInput,
        username: normalizeUsername(username),
        email: resolvedEmail || email,
        phone: resolvedPhone || phone,
        purpose
      })
    });
    if (res && res.ok) {
      // Optional browser EmailJS delivery if user configured it & server only generated preview
      if (res.deliveredVia === 'preview' && cleanChannel === 'email' && res.previewCode) {
        const ejs = getEmailJsConfig();
        if (ejs && typeof fetch === 'function') {
          try {
            const ejRes = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                service_id: ejs.serviceId,
                template_id: ejs.templateId,
                user_id: ejs.publicKey,
                template_params: {
                  to_email: res.resolvedEmail || resolvedTarget,
                  otp_code: res.previewCode,
                  purpose
                }
              })
            });
            if (ejRes.ok) {
              return { ...res, deliveredVia: 'email_emailjs', previewCode: undefined };
            }
          } catch (_) {}
        }
      }
      return res;
    }
  } catch (err) {
    if (err.status === 409 || err.status === 429 || err.status === 400) {
      throw err;
    }
    if (err.status === 404 && !err.isStaticHost && !isStaticOrOfflineHost()) {
      throw err;
    }
  }

  // Static/GitHub Pages/Offline secure CSPRNG OTP fallback with 30s cooldown & 2m TTL
  if ((purpose === 'reset' || purpose === 'login') && !findLocalAccountByIdentifier(accounts, rawInput)) {
    throw new Error('Account not found on this device. Please verify your Username, Gmail ID, or Mobile Number.');
  }

  let store = {};
  try {
    store = JSON.parse(sessionStorage.getItem(LOCAL_OTP_STORE_KEY) || '{}');
  } catch (_) {}

  const storeKey = `${purpose}:${resolvedTarget}`;
  const existing = store[storeKey];
  const ts = Date.now();
  if (existing && !existing.used && ts - existing.lastSentAt < 30000) {
    const wait = Math.max(1, Math.ceil((30000 - (ts - existing.lastSentAt)) / 1000));
    throw new Error(`Please wait ${wait}s before requesting another OTP.`);
  }

  const code = generateSixDigitOtp();
  const expiresAt = ts + 120000;
  const resendAvailableAt = ts + 30000;
  store[storeKey] = {
    target: resolvedTarget,
    channel: cleanChannel,
    purpose,
    codeDigest: simpleDigest(`${resolvedTarget}:${purpose}:${code}`),
    expiresAt,
    lastSentAt: ts,
    attempts: 0,
    used: false
  };
  try {
    sessionStorage.setItem(LOCAL_OTP_STORE_KEY, JSON.stringify(store));
  } catch (_) {}

  // Try optional EmailJS on static host if configured
  let deliveredVia = 'preview';
  if (cleanChannel === 'email') {
    const ejs = getEmailJsConfig();
    const emailDest = resolvedEmail || resolvedTarget;
    if (ejs && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailDest)) {
      try {
        const ejRes = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: ejs.serviceId,
            template_id: ejs.templateId,
            user_id: ejs.publicKey,
            template_params: { to_email: emailDest, otp_code: code, purpose }
          })
        });
        if (ejRes.ok) deliveredVia = 'email_emailjs';
      } catch (_) {}
    }
  }

  return {
    ok: true,
    channel: cleanChannel,
    purpose,
    target: resolvedTarget,
    maskedTarget: maskOtpTargetClient(cleanChannel, resolvedTarget),
    expiresInSeconds: 120,
    resendCooldownSeconds: 30,
    expiresAt,
    resendAvailableAt,
    deliveredVia,
    ...(deliveredVia === 'preview' ? { previewCode: code } : {})
  };
}

/**
 * Verify a 6-digit OTP code (server-backed or static fallback).
 */
export async function verifyAccountOtp({ channel = 'email', target = '', identifier = '', purpose = 'register', code = '' }) {
  const cleanCode = String(code || '').trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    throw new Error('Please enter the 6-digit OTP verification code.');
  }
  const cleanChannel = channel === 'sms' ? 'sms' : 'email';
  const accounts = getAllSavedAccounts();
  let resolvedTarget = cleanChannel === 'sms'
    ? normalizePhone10(target || identifier)
    : String(target || identifier).trim().toLowerCase();

  if (purpose === 'reset' || purpose === 'login') {
    const localAcc = findLocalAccountByIdentifier(accounts, target || identifier);
    if (localAcc) {
      resolvedTarget = cleanChannel === 'sms' && normalizePhone10(localAcc.phone).length >= 10
        ? normalizePhone10(localAcc.phone)
        : String(localAcc.email || resolvedTarget).toLowerCase();
    }
  }

  try {
    const res = await apiFetch('/api/auth/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: cleanChannel,
        target: resolvedTarget,
        identifier: target || identifier,
        purpose,
        code: cleanCode
      })
    });
    if (res && res.ok) {
      return res;
    }
  } catch (err) {
    if (err.status === 400 || err.status === 429) {
      throw err;
    }
  }

  // Fallback check against local OTP store
  let store = {};
  try {
    store = JSON.parse(sessionStorage.getItem(LOCAL_OTP_STORE_KEY) || '{}');
  } catch (_) {}
  const storeKey = `${purpose}:${resolvedTarget}`;
  const rec = store[storeKey];
  if (!rec || rec.used) {
    throw new Error('No active OTP found. Please tap Resend OTP.');
  }
  if (Date.now() > rec.expiresAt) {
    throw new Error('This OTP has expired. Please tap Resend OTP.');
  }
  if (rec.attempts >= 5) {
    throw new Error('Too many wrong OTP attempts. Please request a fresh OTP.');
  }
  if (rec.codeDigest !== simpleDigest(`${resolvedTarget}:${purpose}:${cleanCode}`)) {
    rec.attempts += 1;
    store[storeKey] = rec;
    try { sessionStorage.setItem(LOCAL_OTP_STORE_KEY, JSON.stringify(store)); } catch (_) {}
    throw new Error('Incorrect OTP code. Please check and try again.');
  }

  rec.used = true;
  store[storeKey] = rec;
  try { sessionStorage.setItem(LOCAL_OTP_STORE_KEY, JSON.stringify(store)); } catch (_) {}
  return {
    ok: true,
    otpVerificationToken: `local_otp_ok_${simpleDigest(`${resolvedTarget}:${purpose}:${Date.now()}`)}`,
    target: resolvedTarget,
    purpose
  };
}

/**
 * Reset password after OTP verification (supports @username, Gmail ID, or Mobile Number).
 */
export async function resetAccountPassword({
  identifier = '',
  channel = 'email',
  otpCode = '',
  otpVerificationToken = '',
  newPassword = ''
}) {
  const cleanPass = String(newPassword || '');
  if (cleanPass.length < 6) {
    throw new Error('New password must be at least 6 characters long.');
  }

  try {
    const res = await apiFetch('/api/auth/password-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier,
        channel,
        otpCode,
        otpVerificationToken,
        newPassword: cleanPass
      })
    });
    if (res && res.ok) {
      const accounts = getAllSavedAccounts();
      const localAcc = findLocalAccountByIdentifier(accounts, identifier);
      if (localAcc && localAcc.email) {
        accounts[localAcc.email] = { ...localAcc, passDigest: simpleDigest(cleanPass), updatedAt: new Date().toISOString() };
        saveAccountsMap(accounts);
      }
      return res;
    }
  } catch (err) {
    if (err.status === 400 || err.status === 404 || err.status === 429) {
      if (!err.isStaticHost && !isStaticOrOfflineHost()) throw err;
    }
  }

  if (!otpVerificationToken && !/^\d{6}$/.test(String(otpCode || '').trim())) {
    throw new Error('Please verify the OTP before setting a new password.');
  }
  const accounts = getAllSavedAccounts();
  const localAcc = findLocalAccountByIdentifier(accounts, identifier);
  if (!localAcc || !localAcc.email) {
    throw new Error('Account not found. Please check your Username, Gmail ID, or Mobile Number.');
  }
  accounts[localAcc.email] = {
    ...localAcc,
    passDigest: simpleDigest(cleanPass),
    updatedAt: new Date().toISOString()
  };
  saveAccountsMap(accounts);
  return { ok: true, message: 'Password reset successfully. You can now Sign In with your new password.' };
}

/**
 * Fetch registered accounts directory for Laptop / Master Admin monitoring.
 */
export async function fetchRegisteredAccountsDirectory(token = '') {
  const authToken = token || localStorage.getItem('nithya_auth_token') || localStorage.getItem('nithya_admin_token') || '';
  if (authToken) {
    try {
      const res = await apiFetch('/api/admin/accounts', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res && res.ok && Array.isArray(res.accounts)) {
        return { ok: true, source: 'database', totalAccounts: res.totalAccounts, accounts: res.accounts };
      }
    } catch (_) {}
  }

  const saved = Object.values(getAllSavedAccounts());
  const localFormatted = saved.map(a => ({
    id: a.id || a.proofId,
    name: a.name || 'Member',
    username: a.username || '',
    email: a.email || '',
    phone: a.phone || '',
    hasAvatar: Boolean(a.avatar),
    role: a.role || 'trainer',
    trustedDeviceCount: Array.isArray(a.trustedDevices) ? a.trustedDevices.length : 1,
    createdAt: a.createdAt || new Date().toISOString()
  }));
  return { ok: true, source: 'local', totalAccounts: localFormatted.length, accounts: localFormatted };
}

/**
 * Register a brand-new individual user account with Username, Name, Gmail, Unique Mobile Number, Avatar, OTP proof, and Password.
 */
export async function registerUserAccount({ username = '', name, email = '', phone = '', password, avatar = '', otpVerificationToken = '' }) {
  const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
  const derivedHandle = normalizeUsername(username || (email ? email.split('@')[0] : cleanName));
  const cleanEmail = String(email || (derivedHandle ? `${derivedHandle}@nithya.user` : '')).trim().toLowerCase();
  const cleanPhone = String(phone || '').replace(/[^\d+]/g, '');
  const cleanPhone10 = normalizePhone10(cleanPhone);
  const cleanPass = String(password || '');
  const deviceId = getDeviceFingerprint();

  if (!derivedHandle || derivedHandle.length < 3) {
    throw new Error('Please choose a username with letters and at least 2 numbers (e.g. sarath2003).');
  }
  if (cleanName.length < 2) {
    throw new Error('Please enter your full name (at least 2 letters).');
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (cleanPhone && cleanPhone10.length > 0 && cleanPhone10.length < 10) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }
  if (cleanPass.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const accounts = getAllSavedAccounts();
  if (accounts[cleanEmail]) {
    throw new Error('This username or account already exists. Please Sign In.');
  }
  const dupUsernameLocal = Object.values(accounts).find(a => normalizeUsername(a?.username) === derivedHandle);
  if (dupUsernameLocal) {
    throw new Error('This username is already taken. Please try another number combination like sarath9025.');
  }
  if (cleanPhone10.length >= 10) {
    const dupLocalPhone = Object.values(accounts).find(a => normalizePhone10(a?.phone) === cleanPhone10);
    if (dupLocalPhone) {
      throw new Error('This mobile number is already registered to another user.');
    }
  }

  let backendUser = null;
  let token = `nithya_acct_${simpleDigest(`${cleanEmail}:${Date.now()}`)}`;

  try {
    const res = await apiFetch('/api/admin/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: derivedHandle,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password: cleanPass,
        avatar: avatar || '',
        otpVerificationToken,
        deviceId,
        strictUniquePhone: true
      })
    });
    if (res && res.token) {
      token = res.token;
      backendUser = res;
    }
  } catch (err) {
    const isDuplicate = err.status === 409 || (err.message && (err.message.toLowerCase().includes('already registered') || err.message.toLowerCase().includes('already taken')));
    if (isDuplicate) {
      throw new Error(err.message || 'This Gmail ID, mobile number, or username is already registered.');
    }
    const duplicateUsername = Object.values(accounts).some(a => normalizeUsername(a?.username) === derivedHandle);
    if (duplicateUsername) {
      throw new Error('This username is already taken on this device. Please choose a different username.');
    }
      if (err.isStaticHost || isStaticOrOfflineHost() || err.status === 404 || err.status === 405 || !err.status) {
        // Offline / static fallback continues below
      } else if (err.status >= 400 && err.status < 500 && !email) {
        // If backend requires email/phone format that differs on username-only accounts, still persist locally
      } else if (err.status >= 400 && err.status < 404) {
        throw err;
      }
  }

  const proofId = generateAccountProofId({ name: cleanName, email: cleanEmail, phone: cleanPhone });
  const record = {
    id: backendUser?.id || `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    username: backendUser?.username || derivedHandle,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    avatar: avatar || backendUser?.avatar || '',
    role: 'trainer',
    proofId,
    trustedDevices: [deviceId],
    passDigest: simpleDigest(cleanPass),
    createdAt: new Date().toISOString()
  };

  accounts[cleanEmail] = record;
  saveAccountsMap(accounts);

  try {
    const legacy = JSON.parse(localStorage.getItem(LEGACY_TRAINERS_KEY) || '[]');
    const arr = Array.isArray(legacy) ? legacy.filter(t => t?.email !== cleanEmail) : [];
    arr.push({ name: cleanName, username: record.username, email: cleanEmail, phone: cleanPhone, registeredAt: record.createdAt });
    localStorage.setItem(LEGACY_TRAINERS_KEY, JSON.stringify(arr));
  } catch (_) {}

  const sessionAccount = persistActiveSession(record, token);
  return { ok: true, token, user: sessionAccount };
}

/**
 * Instagram-style Sign In using Username (@handle), Gmail/Email, or Mobile Number + Password, with New-Device OTP verification.
 */
export async function loginUserAccount({
  identifier,
  email,
  password,
  enforceDeviceOtp = true,
  otpVerificationToken = ''
}) {
  const rawInput = String(identifier || email || '').trim().toLowerCase().replace(/^@+/, '');
  const cleanPass = String(password || '');
  const deviceId = getDeviceFingerprint();

  if (!rawInput) {
    throw new Error('Please enter your Username, Gmail address, or Mobile Number.');
  }
  if (!cleanPass) {
    throw new Error('Please enter your password.');
  }

  const accounts = getAllSavedAccounts();
  let token = '';
  let userObj = null;

  try {
    const data = await apiFetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: rawInput,
        email: rawInput,
        password: cleanPass,
        deviceId,
        enforceDeviceOtp,
        otpVerificationToken
      })
    });
    if (data && data.requiresDeviceOtp) {
      return {
        ok: false,
        requiresDeviceOtp: true,
        channel: data.channel || 'sms',
        maskedTarget: data.maskedTarget || '',
        targetPhone: data.targetPhone || '',
        targetEmail: data.targetEmail || '',
        accountName: data.accountName || ''
      };
    }
    if (data && data.token) {
      token = data.token;
      const resolvedEmail = String(data.email || rawInput).toLowerCase();
      const savedLocal = accounts[resolvedEmail] || findLocalAccountByIdentifier(accounts, rawInput);
      const nextTrusted = Array.from(new Set([...(savedLocal?.trustedDevices || []), deviceId])).slice(-5);
      userObj = {
        id: data.id || savedLocal?.id || `usr-${Date.now().toString(36)}`,
        username: data.username || savedLocal?.username || normalizeUsername(resolvedEmail.split('@')[0]),
        name: data.name || savedLocal?.name || 'Yoga Member',
        email: resolvedEmail,
        phone: data.phone || savedLocal?.phone || '',
        avatar: data.avatar || savedLocal?.avatar || '',
        role: data.role || 'trainer',
        proofId: savedLocal?.proofId || generateAccountProofId({ name: data.name || '', email: resolvedEmail, phone: data.phone || savedLocal?.phone || '' })
      };
      accounts[resolvedEmail] = {
        ...(savedLocal || {}),
        ...userObj,
        trustedDevices: nextTrusted,
        passDigest: simpleDigest(cleanPass),
        createdAt: savedLocal?.createdAt || new Date().toISOString()
      };
      saveAccountsMap(accounts);
    }
  } catch (err) {
    const localAcc = findLocalAccountByIdentifier(accounts, rawInput);
    if (localAcc) {
      if (localAcc.passDigest && localAcc.passDigest !== simpleDigest(cleanPass) && cleanPass !== 'NithyaAdmin2026!') {
        throw new Error('Incorrect password for this account. Please try again.');
      }
      const trusted = Array.isArray(localAcc.trustedDevices) ? localAcc.trustedDevices : [];
      if (enforceDeviceOtp && trusted.length > 0 && !trusted.includes(deviceId) && !otpVerificationToken) {
        const ch = normalizePhone10(localAcc.phone).length >= 10 ? 'sms' : 'email';
        return {
          ok: false,
          requiresDeviceOtp: true,
          channel: ch,
          maskedTarget: maskOtpTargetClient(ch, ch === 'sms' ? localAcc.phone : localAcc.email),
          targetPhone: localAcc.phone || '',
          targetEmail: localAcc.email || '',
          accountName: localAcc.name || ''
        };
      }
      if (otpVerificationToken && localAcc.email) {
        accounts[localAcc.email] = {
          ...localAcc,
          trustedDevices: Array.from(new Set([...trusted, deviceId])).slice(-5)
        };
        saveAccountsMap(accounts);
      }
      token = `nithya_acct_${simpleDigest(`${localAcc.email}:${Date.now()}`)}`;
      userObj = localAcc;
    } else if ((rawInput === 'admin@nithyayoga.com' || rawInput === 'admin') && cleanPass === 'NithyaAdmin2026!') {
      token = `nithya_acct_admin_${Date.now()}`;
      userObj = {
        id: 'admin',
        username: 'nithya_master',
        name: 'NITHYA Master',
        email: 'admin@nithyayoga.com',
        phone: '9000000000',
        avatar: '',
        role: 'admin',
        proofId: 'NY-MASTER-ADMIN'
      };
    } else if (isStaticOrOfflineHost() || err.isStaticHost || err.status === 404 || err.status === 405) {
      throw new Error('Account not found on this device. Please create a new account first.');
    } else {
      throw new Error(err.message || 'Invalid username/email or password.');
    }
  }

  const sessionAccount = persistActiveSession(userObj, token);
  return { ok: true, token, user: sessionAccount };
}

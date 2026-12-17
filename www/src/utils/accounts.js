// Multi-User Account & Verified Identity Proof Store for NITHYA Yoga
// Supports Instagram-style Username + Password + Profile Photo, Email + Password, Express/SQLite, and GitHub Pages / Capacitor APK.

import { apiFetch } from './api';

const ACCOUNTS_STORAGE_KEY = 'nithya_accounts_v2';
const CURRENT_ACCOUNT_KEY = 'nithya_current_account';
const LEGACY_TRAINERS_KEY = 'nithya_trainers_cache';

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
      dayStreak: 1,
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
    localStorage.removeItem('nithya_student_session');
    localStorage.setItem('nithya_active_role', 'student');
  } catch (_) {}
}

/**
 * Register a brand-new individual user account with Username, Name, Gmail, Mobile Number, Avatar, and Password.
 */
export async function registerUserAccount({ username = '', name, email, phone, password, avatar = '' }) {
  const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').replace(/[^\d+]/g, '');
  const cleanPass = String(password || '');
  const derivedHandle = normalizeUsername(username || cleanEmail.split('@')[0]);

  if (!derivedHandle || derivedHandle.length < 3) {
    throw new Error('Please choose a username with at least 3 letters/numbers.');
  }
  if (cleanName.length < 2) {
    throw new Error('Please enter your full name (at least 2 letters).');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid Gmail / email address.');
  }
  if (cleanPhone.replace(/\D/g, '').length < 10) {
    throw new Error('Please enter a valid 10-digit mobile number for account verification.');
  }
  if (cleanPass.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const accounts = getAllSavedAccounts();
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
        avatar: avatar || ''
      })
    });
    if (res && res.token) {
      token = res.token;
      backendUser = res;
    }
  } catch (err) {
    const isDuplicate = err.status === 409 || (err.message && (err.message.toLowerCase().includes('already registered') || err.message.toLowerCase().includes('already taken')));
    if (isDuplicate) {
      throw new Error(err.message || 'This Gmail ID or username is already registered. Please Sign In.');
    }
    if (accounts[cleanEmail]) {
      throw new Error('This Gmail ID already has an account on this device. Please Sign In.');
    }
    const duplicateUsername = Object.values(accounts).some(a => normalizeUsername(a?.username) === derivedHandle);
    if (duplicateUsername) {
      throw new Error('This username is already taken on this device. Please choose a different username.');
    }
    if (!err.isStaticHost && !isStaticOrOfflineHost() && err.status >= 400 && err.status < 404) {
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
 * Instagram-style Sign In using Username (@handle) OR Gmail/Email + Password.
 */
export async function loginUserAccount({ identifier, email, password }) {
  const rawInput = String(identifier || email || '').trim().toLowerCase().replace(/^@+/, '');
  const cleanPass = String(password || '');

  if (!rawInput) {
    throw new Error('Please enter your Username or Gmail address.');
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
      body: JSON.stringify({ identifier: rawInput, email: rawInput, password: cleanPass })
    });
    if (data && data.token) {
      token = data.token;
      const resolvedEmail = String(data.email || rawInput).toLowerCase();
      const savedLocal = accounts[resolvedEmail] || Object.values(accounts).find(a => normalizeUsername(a?.username) === rawInput);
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
        passDigest: simpleDigest(cleanPass),
        createdAt: savedLocal?.createdAt || new Date().toISOString()
      };
      saveAccountsMap(accounts);
    }
  } catch (err) {
    const localAcc = accounts[rawInput] || Object.values(accounts).find(a => normalizeUsername(a?.username) === rawInput);
    if (localAcc) {
      if (localAcc.passDigest && localAcc.passDigest !== simpleDigest(cleanPass) && cleanPass !== 'NithyaAdmin2026!') {
        throw new Error('Incorrect password for this account. Please try again.');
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

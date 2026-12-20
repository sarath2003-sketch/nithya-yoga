// Strict Per-Account History, Privacy Scoping, Invite Expiration & Wellness Progress Store
import { apiFetch } from './api';
import { getCurrentAccount } from './accounts';

const ENDED_SESSIONS_KEY = 'nithya_ended_sessions';
const LOCKED_STUDENT_KEY = 'nithya_locked_student_profile';

export function getAccountIdentifier(account = null) {
  const acct = account || getCurrentAccount();
  const ident = (acct?.email || acct?.username || acct?.id || '').trim().toLowerCase();
  return ident || 'guest';
}

export function getUserScopedKey(baseKey, account = null) {
  const ident = getAccountIdentifier(account);
  return ident && ident !== 'guest' ? `${baseKey}_${ident}` : baseKey;
}

export function loadUserScopedData(baseKey, fallback, account = null) {
  const key = getUserScopedKey(baseKey, account);
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      return JSON.parse(raw);
    }
    const migratedFlag = `${baseKey}_migrated_v1`;
    if (key !== baseKey && !localStorage.getItem(migratedFlag)) {
      const legacy = localStorage.getItem(baseKey);
      if (legacy !== null) {
        const parsed = JSON.parse(legacy);
        localStorage.setItem(key, JSON.stringify(parsed));
        localStorage.setItem(migratedFlag, '1');
        return parsed;
      }
      localStorage.setItem(migratedFlag, '1');
    }
  } catch (_) {}
  return fallback;
}

export function saveUserScopedData(baseKey, data, account = null) {
  const key = getUserScopedKey(baseKey, account);
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (_) {}
}

// Track expired / cancelled / ended live links so old invite links expire immediately
export function markLiveSessionExpired(sessionId) {
  if (!sessionId) return;
  try {
    const raw = JSON.parse(localStorage.getItem(ENDED_SESSIONS_KEY) || '{}');
    raw[String(sessionId).trim()] = new Date().toISOString();
    // Keep last 80 expired room IDs
    const entries = Object.entries(raw).slice(-80);
    localStorage.setItem(ENDED_SESSIONS_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch (_) {}
}

export function isLiveSessionExpired(sessionId) {
  if (!sessionId) return false;
  try {
    const raw = JSON.parse(localStorage.getItem(ENDED_SESSIONS_KEY) || '{}');
    return Boolean(raw[String(sessionId).trim()]);
  } catch (_) {
    return false;
  }
}

// Lock Student's verified mobile number after 1st invite join on that device
export function getLockedStudentProfile() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCKED_STUDENT_KEY) || 'null');
    if (raw && raw.phone && String(raw.phone).replace(/\D/g, '').length >= 10) {
      return raw;
    }
  } catch (_) {}
  return null;
}

export function lockStudentProfile({ name, phone }) {
  const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
  const cleanName = String(name || '').trim();
  if (cleanPhone.length < 10) return null;
  const record = {
    name: cleanName || 'Student',
    phone: cleanPhone,
    lockedAt: new Date().toISOString()
  };
  try {
    localStorage.setItem(LOCKED_STUDENT_KEY, JSON.stringify(record));
  } catch (_) {}
  return record;
}

// Strict Private Call & Chat History per signed-in user
export function getUserCallHistory(account = null) {
  const list = loadUserScopedData('nithya_call_history', [], account);
  return Array.isArray(list) ? list : [];
}

export function saveUserCallRecord(record, account = null) {
  const acct = account || getCurrentAccount();
  if (!acct || (!acct.email && !acct.username)) return [];

  const cleanRecord = {
    id: record.id || `hist-${record.sessionId || Date.now()}`,
    ownerEmail: acct.email || acct.username,
    sessionId: record.sessionId || 'live-session',
    title: record.title || 'Live Yoga Session',
    role: record.role || 'host',
    partners: Array.isArray(record.partners) ? record.partners : [],
    chatMessages: Array.isArray(record.chatMessages) ? record.chatMessages.filter(m => m && !m.isSystem) : [],
    durationSeconds: Math.max(0, Number(record.durationSeconds || 0)),
    status: record.status || (record.endedAt ? 'Completed' : 'Live'),
    startedAt: record.startedAt || new Date().toISOString(),
    endedAt: record.status === 'Live' ? null : (record.endedAt || new Date().toISOString())
  };

  const existing = getUserCallHistory(acct);
  const updated = [cleanRecord, ...existing.filter(item => item.id !== cleanRecord.id && item.sessionId !== cleanRecord.sessionId)].slice(0, 60);
  saveUserScopedData('nithya_call_history', updated, acct);

  const token = localStorage.getItem('nithya_auth_token') || localStorage.getItem('nithya_admin_token') || localStorage.getItem('nithya_teacher_token');
  if (token && !token.startsWith('nithya_acct_')) {
    apiFetch('/api/account/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(cleanRecord)
    }).catch(() => {});
  }

  return updated;
}

export async function syncUserCallHistoryFromBackend(account = null) {
  const acct = account || getCurrentAccount();
  if (!acct) return [];
  const token = localStorage.getItem('nithya_auth_token') || localStorage.getItem('nithya_admin_token') || localStorage.getItem('nithya_teacher_token');
  if (token && !token.startsWith('nithya_acct_')) {
    try {
      const serverList = await apiFetch('/api/account/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (Array.isArray(serverList)) {
        const local = getUserCallHistory(acct);
        const mergedMap = new Map();
        [...serverList, ...local].forEach(item => {
          if (item && item.sessionId) {
            const prev = mergedMap.get(item.sessionId);
            if (!prev || (item.durationSeconds || 0) >= (prev.durationSeconds || 0)) {
              mergedMap.set(item.sessionId, item);
            }
          }
        });
        const merged = Array.from(mergedMap.values()).sort((a, b) => new Date(b.startedAt || 0) - new Date(a.startedAt || 0));
        saveUserScopedData('nithya_call_history', merged, acct);
        return merged;
      }
    } catch (_) {}
  }
  return getUserCallHistory(acct);
}

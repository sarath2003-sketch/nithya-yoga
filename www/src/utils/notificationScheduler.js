import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { audioEngine } from './audioEngine';

const CHANNEL_ID = 'nithya_yoga_reminders';
const CHANNEL_NAME = 'NITHYA Yoga Reminders';
const CHANNEL_ID_SOUND = 'nithya_yoga_reminders_sound_v2';
const CHANNEL_ID_SILENT = 'nithya_yoga_reminders_silent';

// Return YYYY-MM-DD in local device timezone
export function getLocalDateStr(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Check if reminder is completed for the relevant day (recurring reminders reset automatically every new day)
export function isReminderCompletedForDate(reminder, dateStr = getLocalDateStr()) {
  if (!reminder) return false;
  const repeat = reminder.repeat || 'Daily';
  if (repeat === 'Once') {
    return Boolean(reminder.completed);
  }
  return reminder.completedDate === dateStr;
}

// Hash string id (e.g. 'rem-1') to a 32-bit positive integer safe for Android Notification IDs
export function getNotificationId(reminderId, suffix = 0) {
  if (!reminderId) return 1001 + suffix;
  if (typeof reminderId === 'number') return (Math.abs(reminderId) + suffix) % 2147483640 + 1;
  const key = suffix ? `${reminderId}::${suffix}` : reminderId;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = ((hash << 5) - hash) + key.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 2147483640 + 1;
}

// Parse reminder time string ("06:00 PM", "6:00 AM", "18:00") into { hours, minutes }
export function parseTimeString(timeStr, rawTime) {
  if (rawTime && rawTime.includes(':')) {
    const parts = rawTime.trim().split(':');
    return {
      hours: parseInt(parts[0], 10) || 0,
      minutes: parseInt(parts[1], 10) || 0
    };
  }

  if (!timeStr) return { hours: 8, minutes: 0 };

  const str = timeStr.trim();
  if (str.toUpperCase().includes('AM') || str.toUpperCase().includes('PM')) {
    const parts = str.split(/\s+/);
    const [hStr, mStr] = (parts[0] || '08:00').split(':');
    let h = parseInt(hStr, 10) || 0;
    const m = parseInt(mStr || '0', 10) || 0;
    const isPM = (parts[1] || '').toUpperCase() === 'PM';
    if (isPM && h < 12) h += 12;
    if (!isPM && h === 12) h = 0;
    return { hours: h, minutes: m };
  }

  const [hStr, mStr] = str.split(':');
  return {
    hours: parseInt(hStr, 10) || 0,
    minutes: parseInt(mStr, 10) || 0
  };
}

// Calculate the next Date object when the reminder should trigger
export function calculateNextTriggerDate(hours, minutes, specificDateStr = null) {
  const now = new Date();
  const target = new Date();

  if (specificDateStr) {
    const [y, m, d] = specificDateStr.split('-').map(Number);
    if (y && m && d) {
      target.setFullYear(y, m - 1, d);
    }
  }

  target.setHours(hours, minutes, 0, 0);

  // If target time has already passed today and no specific future date is given, schedule for tomorrow
  if (!specificDateStr && target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }

  return target;
}

/**
 * Initialize native Android notification channel and request permissions
 */
export async function initNotificationSystem() {
  const isNative = Capacitor.isNativePlatform();

  if (isNative) {
    try {
      // 1. Create High-Priority Android Notification Channels (Legacy + v2 Sound Bell + Silent)
      await LocalNotifications.createChannel({
        id: CHANNEL_ID,
        name: CHANNEL_NAME,
        description: 'Daily yoga practice & mindful habit alerts',
        importance: 5, // IMPORTANCE_HIGH (banner + heads-up + sound)
        visibility: 1, // VISIBILITY_PUBLIC (shows on lock screen)
        sound: 'beep.wav',
        vibration: true,
        lights: true,
        lightColor: '#7c3aed'
      });

      await LocalNotifications.createChannel({
        id: CHANNEL_ID_SOUND,
        name: 'NITHYA Yoga Alarms (With Ringtone)',
        description: 'Loud chime alerts for scheduled yoga reminders',
        importance: 5,
        visibility: 1,
        sound: 'beep.wav',
        vibration: true,
        lights: true,
        lightColor: '#7c3aed'
      });

      await LocalNotifications.createChannel({
        id: CHANNEL_ID_SILENT,
        name: 'NITHYA Yoga Alerts (Silent Banner)',
        description: 'Silent banner-only yoga notifications without sound',
        importance: 3,
        visibility: 1,
        vibration: false,
        lights: true,
        lightColor: '#7c3aed'
      });

      // 2. Request native permissions (Android 13+ POST_NOTIFICATIONS & SCHEDULE_EXACT_ALARM)
      const permStatus = await LocalNotifications.checkPermissions();
      if (permStatus.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }

      // Immediately re-sync stored reminders after permissions check so alarms register without reopening app
      try {
        const curAcctRaw = localStorage.getItem('nithya_current_account');
        const curAcct = curAcctRaw ? JSON.parse(curAcctRaw) : null;
        const acctKey = curAcct?.email ? `nithya_reminders_${String(curAcct.email).toLowerCase()}` : null;
        const storedRaw = (acctKey && localStorage.getItem(acctKey)) || localStorage.getItem('nithya_reminders');
        if (storedRaw) {
          const parsedReminders = JSON.parse(storedRaw);
          if (Array.isArray(parsedReminders) && parsedReminders.length > 0) {
            const langStored = (localStorage.getItem('nithya_lang') || 'en').replace(/"/g, '');
            syncAllRemindersWithSystem(parsedReminders, langStored).catch(() => {});
          }
        }
      } catch (_) {}

      // 3. Register tap listener: when user taps notification outside app
      LocalNotifications.removeAllListeners();
      LocalNotifications.addListener('localNotificationActionPerformed', (notificationAction) => {
        console.log('[Notification] Action performed outside app:', notificationAction);
        try {
          if (typeof window !== 'undefined') {
            window.focus();
          }
        } catch (_) {}
      });
    } catch (err) {
      console.warn('[Notification] Native init error:', err);
    }
  } else {
    // Web / PWA browser environment
    try {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    } catch (_) {}
  }
}

/**
 * Request notification permissions explicitly with user prompt
 */
export async function requestSystemNotificationPermission() {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.requestPermissions();
      return res.display === 'granted';
    } catch (e) {
      console.warn('[Notification] requestPermissions native error:', e);
      return false;
    }
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      const res = await Notification.requestPermission();
      return res === 'granted';
    } catch (e) {
      return false;
    }
  }

  return false;
}

/**
 * Check native notification & exact alarm permission state
 */
export async function checkReminderPermissionsStatus() {
  if (Capacitor.isNativePlatform()) {
    try {
      const displayPerm = await LocalNotifications.checkPermissions();
      let exactAlarm = 'granted';
      if (typeof LocalNotifications.checkExactNotificationSetting === 'function') {
        const exactRes = await LocalNotifications.checkExactNotificationSetting();
        exactAlarm = exactRes?.exact_alarm || 'granted';
      }
      return {
        isNative: true,
        notifications: displayPerm?.display || 'prompt',
        exactAlarm,
        supportsBackground: displayPerm?.display === 'granted' && exactAlarm === 'granted'
      };
    } catch (e) {
      return { isNative: true, notifications: 'prompt', exactAlarm: 'prompt', supportsBackground: false };
    }
  }

  const webPerm = typeof window !== 'undefined' && 'Notification' in window
    ? Notification.permission
    : 'unsupported';

  return {
    isNative: false,
    notifications: webPerm,
    exactAlarm: webPerm === 'granted' ? 'granted' : 'prompt',
    supportsBackground: webPerm === 'granted' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator
  };
}

export async function getNotificationStatus() {
  const status = await checkReminderPermissionsStatus();
  let reason = '';
  if (status.isNative) {
    if (status.notifications !== 'granted') {
      reason = 'Notification permission not granted in Android Settings.';
    } else if (status.exactAlarm !== 'granted') {
      reason = 'Alarms & Reminders (Exact Alarm) permission needed for locked-screen wakeup.';
    }
  } else {
    if (status.notifications === 'unsupported') {
      reason = 'Web Notification API is not supported in this browser.';
    } else if (status.notifications !== 'granted') {
      reason = 'Browser Notification permission is not granted yet.';
    } else {
      reason = 'Browser alerts work while the browser/PWA tab or Service Worker stays permitted by the OS.';
    }
  }
  return { ...status, reason };
}

/**
 * Open Android Settings -> Alarms & Reminders if exact alarm permission is denied on Android 12+
 */
export async function openExactAlarmPermissionSettings() {
  if (Capacitor.isNativePlatform()) {
    try {
      if (typeof window !== 'undefined' && window.AndroidNativeUpdater && typeof window.AndroidNativeUpdater.openNotificationSettings === 'function') {
        window.AndroidNativeUpdater.openNotificationSettings();
      }
      await LocalNotifications.requestPermissions();
      if (typeof LocalNotifications.changeExactNotificationSetting === 'function') {
        const res = await LocalNotifications.changeExactNotificationSetting();
        return res?.exact_alarm === 'granted';
      }
    } catch (e) {
      console.warn('[Notification] Exact alarm settings prompt error:', e);
    }
  }
  return await requestSystemNotificationPermission();
}

export const openExactAlarmOrNotificationSettings = openExactAlarmPermissionSettings;

// Compute all Capacitor notification entries for a single reminder
// Uses schedule.on ({ hour, minute, weekday }) for recurring reminders so Android uses
// setExactAndAllowWhileIdle(RTC_WAKEUP) instead of inexact non-waking AlarmManager.setRepeating(RTC).
function buildNativeEntriesForReminder(r, lang) {
  const { hours, minutes } = parseTimeString(r.time, r.rawTime);
  const repeat = r.repeat || 'Daily';
  const title = lang === 'ta'
    ? `🧘‍♀️ NITHYA யோகா: ${r.titleTa || r.title}`
    : `🧘‍♀️ NITHYA Yoga: ${r.title}`;
  const body = lang === 'ta'
    ? (r.messageTa || r.message || 'நினைவூட்டல் நேரம்! உங்கள் யோகா மற்றும் ஆரோக்கியத்தைக் கவனியுங்கள் 💜')
    : (r.message || 'Time for your healthy yoga habit! 💜');

  const isSilent = Boolean(r.silent || r.sound === 'Silent' || r.sound === 'None');
  const basePayload = {
    title,
    body,
    channelId: isSilent ? CHANNEL_ID_SILENT : CHANNEL_ID_SOUND,
    smallIcon: 'ic_launcher',
    iconColor: '#7c3aed',
    ...(isSilent ? {} : { sound: 'beep.wav' }),
    foreground: true,
    autoCancel: true,
    isExactNotification: true,
    extra: {
      reminderId: r.id,
      title: r.title,
      category: r.category,
      repeat,
      silent: isSilent
    }
  };

  if (repeat === 'Once') {
    const targetDate = calculateNextTriggerDate(hours, minutes, r.date || null);
    if (targetDate.getTime() <= Date.now()) {
      return [];
    }
    return [{
      ...basePayload,
      id: getNotificationId(r.id),
      schedule: {
        at: targetDate,
        allowWhileIdle: true
      }
    }];
  }

  if (repeat === 'Weekdays') {
    // Capacitor Weekday enum: Sunday=1, Monday=2..Friday=6, Saturday=7
    return [2, 3, 4, 5, 6].map((weekday) => ({
      ...basePayload,
      id: getNotificationId(r.id, `wd-${weekday}`),
      schedule: {
        on: { weekday, hour: hours, minute: minutes, second: 0 },
        allowWhileIdle: true
      }
    }));
  }

  if (repeat === 'Weekends') {
    return [1, 7].map((weekday) => ({
      ...basePayload,
      id: getNotificationId(r.id, `we-${weekday}`),
      schedule: {
        on: { weekday, hour: hours, minute: minutes, second: 0 },
        allowWhileIdle: true
      }
    }));
  }

  if (repeat === 'Weekly') {
    let jsDay = new Date().getDay();
    if (r.date) {
      const parsed = new Date(`${r.date}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) jsDay = parsed.getDay();
    }
    const weekday = jsDay + 1;
    return [{
      ...basePayload,
      id: getNotificationId(r.id),
      schedule: {
        on: { weekday, hour: hours, minute: minutes, second: 0 },
        allowWhileIdle: true
      }
    }];
  }

  // Default: Daily (Everyday) — exact RTC_WAKEUP alarm every single day at HH:MM
  return [{
    ...basePayload,
    id: getNotificationId(r.id),
    schedule: {
      on: { hour: hours, minute: minutes, second: 0 },
      allowWhileIdle: true
    }
  }];
}

/**
 * Sync reminders to the PWA Service Worker so background / tab-restore checks work cleanly
 */
export function syncRemindersWithServiceWorker(reminders, lang = 'en') {
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'SYNC_REMINDERS',
        reminders: (reminders || []).map(r => ({
          id: r.id,
          title: r.title,
          titleTa: r.titleTa,
          message: r.message,
          messageTa: r.messageTa,
          time: r.time,
          rawTime: r.rawTime,
          date: r.date,
          repeat: r.repeat || 'Daily',
          enabled: r.enabled !== false,
          completed: Boolean(r.completed),
          completedDate: r.completedDate || ''
        })),
        lang
      });
    }
  } catch (_) {}
}

/**
 * Synchronize all enabled reminders with native Android AlarmManager / LocalNotifications
 * This ensures notifications trigger in the system status bar and lock screen even when
 * the app is completely closed or screen is turned off!
 */
export async function syncAllRemindersWithSystem(reminders, lang = 'en') {
  if (!reminders || !Array.isArray(reminders)) return;

  // Always keep Service Worker updated with latest reminders
  syncRemindersWithServiceWorker(reminders, lang);

  const isNative = Capacitor.isNativePlatform();
  if (!isNative) {
    // Web / PWA: Only sync with backend /api/reminders when running against an actual backend (skip static GitHub Pages)
    const isStaticHost = typeof window !== 'undefined' && (
      window.location.hostname.includes('github.io') ||
      window.location.protocol === 'file:'
    ) && !localStorage.getItem('nithya_backend_url');

    if (!isStaticHost) {
      try {
        const enabledReminders = reminders.filter(r => r.enabled !== false && !((r.repeat || 'Daily') === 'Once' && r.completed));
        for (const r of enabledReminders.slice(0, 10)) {
          fetch('./api/reminders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: r.id,
              title: r.title,
              message: r.message || '',
              time: r.time,
              rawTime: r.rawTime || '',
              date: r.date || '',
              repeat: r.repeat || 'Daily',
              sound: r.sound || 'Soft Bell',
              enabled: r.enabled !== false
            })
          }).catch(() => {});
        }
      } catch (_) {}
    }
    return;
  }

  try {
    // 1. Build target native notifications for all enabled reminders
    // Note: for recurring reminders we ALWAYS keep them scheduled even if completed today,
    // so tomorrow's alarm still fires automatically without re-setting!
    const notificationsToSchedule = [];
    for (const r of reminders) {
      if (r.enabled === false) continue;
      if ((r.repeat || 'Daily') === 'Once' && r.completed) continue;
      const entries = buildNativeEntriesForReminder(r, lang);
      notificationsToSchedule.push(...entries);
    }

    // 2. Cancel obsolete pending notifications that were disabled/deleted/modified
    const pending = await LocalNotifications.getPending();
    const activeEnabledIds = new Set(notificationsToSchedule.map(n => n.id));
    const toCancel = (pending.notifications || [])
      .filter(p => !activeEnabledIds.has(p.id))
      .map(p => ({ id: p.id }));

    if (toCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: toCancel });
    }

    // 3. Schedule exact RTC_WAKEUP alarms with Android OS (do not block if exact-alarm setting prompt isn't granted)
    if (notificationsToSchedule.length > 0) {
      const exactStatus = typeof LocalNotifications.checkExactNotificationSetting === 'function'
        ? await LocalNotifications.checkExactNotificationSetting().catch(() => ({ exact_alarm: 'granted' }))
        : { exact_alarm: 'granted' };
      const allowExact = exactStatus?.exact_alarm === 'granted';

      const prepared = notificationsToSchedule.map(n => ({
        ...n,
        isExactNotification: allowExact
      }));
      await LocalNotifications.schedule({ notifications: prepared });
      console.log(`[Notification] Successfully scheduled ${prepared.length} native ${allowExact ? 'exact' : 'inexact'} alarms with Android OS.`);
    }
  } catch (err) {
    console.warn('[Notification] Failed to sync reminders with Android OS:', err);
  }
}

/**
 * Trigger an immediate native or system status bar notification
 * Useful when an alarm rings, so it pops up in the Android notification tray immediately
 */
export async function triggerImmediateSystemNotification(reminder, lang = 'en') {
  if (!reminder) return { delivered: false, reason: 'missing_reminder' };

  const isSilent = Boolean(reminder.silent || reminder.sound === 'Silent' || reminder.sound === 'None');
  const notifId = (Date.now() + Math.floor(Math.random() * 1000)) % 2147483640 + 1;
  const title = lang === 'ta'
    ? `${isSilent ? '🧘' : '🔔'} NITHYA யோகா: ${reminder.titleTa || reminder.title}`
    : `${isSilent ? '🧘' : '🔔'} NITHYA Yoga: ${reminder.title}`;

  const body = lang === 'ta'
    ? (reminder.messageTa || reminder.message || 'நினைவூட்டல் நேரம்! 💜')
    : (reminder.message || 'Time for your healthy habit! 💜');

  if (!isSilent) {
    try {
      if (reminder.customAudioUrl) {
        audioEngine.playAudioFile(reminder.customAudioUrl);
      } else {
        audioEngine.playSoundByName(reminder.sound || 'Soft Bell');
      }
    } catch (_) {}
  }

  // Direct Android Native JavascriptInterface Trigger (Heads-up Status Bar Popup)
  if (!isSilent && typeof window !== 'undefined' && window.AndroidNativeUpdater && typeof window.AndroidNativeUpdater.showNativePopupNotification === 'function') {
    try {
      window.AndroidNativeUpdater.showNativePopupNotification(title, body);
      return { delivered: true, method: 'android-native-bridge' };
    } catch (_) {}
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm?.display !== 'granted') {
        return { delivered: false, reason: 'native_permission_denied' };
      }
      await LocalNotifications.schedule({
        notifications: [
          {
            id: notifId,
            title,
            body,
            channelId: isSilent ? CHANNEL_ID_SILENT : CHANNEL_ID_SOUND,
            smallIcon: 'ic_launcher',
            iconColor: '#7c3aed',
            ...(isSilent ? {} : { sound: 'beep.wav' }),
            schedule: {
              at: new Date(Date.now() + 200),
              allowWhileIdle: true
            },
            extra: {
              reminderId: reminder.id,
              silent: isSilent
            }
          }
        ]
      });
      return { delivered: true, method: 'capacitor-local-notifications' };
    } catch (e) {
      console.warn('[Notification] Native immediate schedule error:', e);
      return { delivered: false, reason: 'native_schedule_error' };
    }
  }

  // Web fallback with ServiceWorker or Notification API
  if (typeof window !== 'undefined' && 'Notification' in window) {
    let perm = Notification.permission;
    if (perm === 'default') {
      try { perm = await Notification.requestPermission(); } catch (_) {}
    }
    if (perm !== 'granted') {
      return { delivered: false, reason: `web_permission_${perm || 'denied'}` };
    }
    if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
      try {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, rej) => setTimeout(() => rej(new Error('sw-timeout')), 800))
        ]);
        await reg.showNotification(title, {
          body,
          icon: 'assets/images/logo.png',
          badge: 'assets/images/logo.png',
          silent: isSilent,
          vibrate: isSilent ? undefined : [300, 150, 300],
          tag: `rem-${reminder.id}-${Date.now()}`,
          renotify: true
        });
        return { delivered: true, method: 'service-worker' };
      } catch (_) {}
    }
    try {
      new Notification(title, { body, icon: 'assets/images/logo.png', silent: isSilent });
      return { delivered: true, method: 'web-notification-api' };
    } catch (_) {
      return { delivered: false, reason: 'web_notification_error' };
    }
  }

  return { delivered: false, reason: 'notifications_unsupported' };
}

/**
 * Deliver 6-digit OTP via Android System Notification / Browser Web Notification / Top-Bar Messages Alert
 * Never displays raw OTP inline inside the login/signup card.
 */
export async function deliverOtpNotification({ code, channel = 'sms', target = '', purpose = 'register', lang = 'en' }) {
  const cleanCode = String(code || '').trim();
  if (!cleanCode) return { osNotified: false };

  const notifId = (Date.now() + Math.floor(Math.random() * 1000)) % 2147483640 + 1;
  const title = lang === 'ta'
    ? '📩 மெசேஜஸ் • NITHYA யோகா OTP'
    : '📩 Messages • NITHYA Yoga OTP';
  const body = lang === 'ta'
    ? `உங்கள் 6-இலக்க OTP குறியீடு: ${cleanCode} (2 நிமிடங்கள் செல்லுபடியாகும்). யாருடனும் பகிர வேண்டாம்.`
    : `Your NITHYA Yoga verification OTP is ${cleanCode} (valid 2 mins). Do not share this code.`;

  let osNotified = false;
  let permissionState = typeof window !== 'undefined' && 'Notification' in window
    ? Notification.permission
    : 'unsupported';

  try { audioEngine.playSoftBell(); } catch (_) {}

  // 1. Direct Android WebView JavascriptInterface heads-up notification (if present)
  if (typeof window !== 'undefined' && window.AndroidNativeUpdater && typeof window.AndroidNativeUpdater.showNativePopupNotification === 'function') {
    try {
      window.AndroidNativeUpdater.showNativePopupNotification(title, body);
      osNotified = true;
    } catch (_) {}
  }

  // 2. Capacitor Native LocalNotifications (real Android status bar & heads-up message shade)
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }
      await LocalNotifications.createChannel({
        id: 'nithya_yoga_otp_sms',
        name: 'OTP Security Messages',
        description: 'Immediate heads-up delivery for verification codes',
        importance: 5,
        visibility: 1,
        sound: 'beep.wav',
        vibration: true
      }).catch(() => {});
      await LocalNotifications.schedule({
        notifications: [{
          id: notifId,
          title,
          body,
          channelId: 'nithya_yoga_otp_sms',
          smallIcon: 'ic_launcher',
          iconColor: '#7c3aed',
          schedule: { at: new Date(Date.now() + 150), allowWhileIdle: true },
          extra: { type: 'otp', purpose }
        }]
      });
      osNotified = true;
    } catch (e) {
      console.warn('[OTP Notification] Native schedule error:', e);
    }
  }

  // 3. Web Browser System Notification (Desktop & Mobile Chrome / PWA)
  if (!osNotified && typeof window !== 'undefined' && 'Notification' in window) {
    try {
      if (Notification.permission === 'default') {
        permissionState = await Notification.requestPermission();
      } else {
        permissionState = Notification.permission;
      }
      if (permissionState === 'granted') {
        if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
          try {
            const reg = await Promise.race([
              navigator.serviceWorker.ready,
              new Promise((_, rej) => setTimeout(() => rej(new Error('sw-timeout')), 800))
            ]);
            await reg.showNotification(title, {
              body,
              icon: 'assets/images/logo.png',
              badge: 'assets/images/logo.png',
              vibrate: [250, 120, 250],
              tag: `nithya-otp-${purpose}`,
              renotify: true,
              requireInteraction: true
            });
            osNotified = true;
          } catch (_) {
            new Notification(title, { body, icon: 'assets/images/logo.png', tag: `nithya-otp-${purpose}` });
            osNotified = true;
          }
        } else {
          new Notification(title, { body, icon: 'assets/images/logo.png', tag: `nithya-otp-${purpose}` });
          osNotified = true;
        }
      }
    } catch (_) {}
  }

  // 4. Emit window notification event for transient top-of-screen Messages Banner when OS notification permission isn't granted
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('nithya-otp-notification', {
        detail: { code: cleanCode, channel, target, purpose, lang, osNotified, permission: permissionState, title, body }
      }));
    } catch (_) {}
  }

  return { osNotified, permission: permissionState };
}

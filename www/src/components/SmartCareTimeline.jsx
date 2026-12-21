import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Check, 
  Trash2, 
  Clock,
  Edit3,
  Volume2,
  Sparkles,
  Bell,
  ShieldAlert,
  CheckCircle2
} from 'lucide-react';
import { 
  ThreeDWater, 
  ThreeDBell, 
  ThreeDMeal, 
  ThreeDHeart, 
  ThreeDPhone, 
  ThreeDLotus,
  KitBell
} from './ThreeDIcons';
import { audioEngine } from '../utils/audioEngine';
import { getNotificationStatus, openExactAlarmOrNotificationSettings } from '../utils/notificationScheduler';

export default function SmartCareTimeline({
  reminders,
  onToggleComplete,
  onToggleEnable,
  onDeleteReminder,
  onEditReminder,
  onTestSystemNotification,
  onShowAll,
  lang = 'en'
}) {
  const [notifStatus, setNotifStatus] = useState({ platform: 'web', permissionGranted: false, exactAlarmGranted: false });

  const refreshNotifStatus = async () => {
    try {
      const s = await getNotificationStatus();
      setNotifStatus(s);
    } catch (_) {}
  };

  useEffect(() => {
    refreshNotifStatus();
    const onFocus = () => refreshNotifStatus();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const allCards = Array.isArray(reminders) && reminders.length > 0
    ? reminders.slice(0, 5).map((r, idx) => ({
        ...r,
        themeClass: idx === 0 ? 'care-card-purple'
                  : idx === 1 ? 'care-card-cyan'
                  : idx === 2 ? 'care-card-yellow'
                  : idx === 3 ? 'care-card-green' : 'care-card-pink'
      }))
    : [];

  const get3DBadge = (category) => {
    switch (category) {
      case 'Water': return <ThreeDWater size={38} />;
      case 'Meal': return <ThreeDMeal size={38} />;
      case 'Call': return <ThreeDPhone size={38} />;
      case 'Personal Care': return <ThreeDHeart size={38} />;
      case 'Yoga':
      default:
        return <ThreeDLotus size={38} />;
    }
  };

  const handlePlayCardSound = (e, sound) => {
    e.stopPropagation();
    audioEngine.playSoundByName(sound || 'Soft Bell');
  };

  return (
    <section className="dashboard-section today-reminders-section">
      <div className="section-title-bar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="shrink-0">
            <ThreeDBell size={28} />
          </div>
          <div className="min-w-0">
            <h3 className="section-heading-with-icon m-0 font-bold text-base leading-tight truncate">
              <span>{lang === 'ta' ? 'இன்றைய ஸ்மார்ட் நினைவூட்டல்கள்' : "Today's Smart Reminders"}</span>
            </h3>
            <span className="text-xs text-muted block mt-0.5 truncate">
              {lang === 'ta' ? 'உங்கள் தினசரி ஆரோக்கிய வழக்கத்தைக் கண்காணிக்கவும்' : 'Mindful reminders with 3D audio chimes'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
          {onTestSystemNotification && (
            <button
              type="button"
              className="test-system-notif-btn modern-pill-action text-xs font-semibold px-3.5 py-2 rounded-full bg-violet-500/10 hover:bg-violet-500/20 text-violet-600 dark:text-violet-300 border border-violet-500/30 cursor-pointer flex items-center gap-1.5 transition-all shadow-sm min-h-[38px]"
              onClick={onTestSystemNotification}
              title={lang === 'ta' ? 'மொபைல் திரை மற்றும் ஸ்டேட்டஸ் பாரில் தோன்றும் அறிவிப்பை உடனே சோதிக்க' : 'Test system notification outside app'}
            >
              <Bell size={13} className="text-violet-500 animate-pulse" />
              <span>{lang === 'ta' ? 'அறிவிப்பைச் சோதி' : 'Test Alert'}</span>
            </button>
          )}

          <button 
            type="button" 
            className="link-view-all modern-pill-action text-xs font-semibold px-3.5 py-2 rounded-full bg-subtle hover-accent cursor-pointer flex items-center gap-1 min-h-[38px]" 
            onClick={onShowAll}
          >
            <span>{lang === 'ta' ? 'அனைத்தும் பார்க்க' : 'Manage All'}</span>
            <span>→</span>
          </button>
        </div>
      </div>

      {/* Cards Row with 3D Badges OR Clean Slate Empty State */}
      {allCards.length === 0 ? (
        <div className="dashboard-card p-6 rounded-2xl border border-dashed border-subtle bg-card text-center flex flex-col items-center justify-center gap-2.5 my-1">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Bell size={22} />
          </div>
          <h4 className="text-sm font-bold text-heading m-0">
            {lang === 'ta' ? 'இன்னும் நினைவூட்டல்கள் எதுவும் இல்லை' : 'No reminders scheduled yet'}
          </h4>
          <p className="text-xs text-muted m-0 max-w-md leading-relaxed">
            {lang === 'ta'
              ? 'உங்கள் யோகா, தண்ணீர் அல்லது தியான நினைவூட்டல்களை உருவாக்கும்போது இங்கே தோன்றும்.'
              : 'Your reminder schedule starts clean. Add your first yoga, hydration, or meditation reminder whenever you are ready.'}
          </p>
          {onShowAll && (
            <button
              type="button"
              className="ya-btn ya-btn--primary text-xs px-4 py-2 rounded-full font-bold cursor-pointer mt-1"
              onClick={onShowAll}
            >
              + {lang === 'ta' ? 'நினைவூட்டல் சேர்க்க' : 'Add Your First Reminder'}
            </button>
          )}
        </div>
      ) : (
        <div className="reminders-carousel-row">
          {allCards.map((card) => (
          <div 
            key={card.id} 
            className={`reminder-pastel-card modern-3d-card ${card.themeClass} ${card.completed ? 'is-completed' : ''} ${card.enabled === false ? 'opacity-60 grayscale-[0.2]' : ''}`}
            onClick={() => onToggleComplete && onToggleComplete(card.id)}
            role="button"
            tabIndex={0}
            title={lang === 'ta' ? 'முடிந்தது என மாற்ற கிளிக் செய்யவும்' : 'Click to toggle done / undo'}
          >
            <div className="card-top-header-flex flex items-center justify-between w-full mb-1">
              {/* 3D Animated Icon Badge */}
              <div className="card-3d-badge-container">
                {get3DBadge(card.category)}
              </div>

              {/* Modern Action Cluster */}
              <div className="card-action-mini-cluster flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="card-mini-action-btn ya-icon-btn"
                  onClick={(e) => handlePlayCardSound(e, card.sound)}
                  title={`Chime sound: ${card.sound || 'Soft Bell'}`}
                >
                  <Volume2 size={13} />
                </button>
                {onToggleEnable && (
                  <button
                    type="button"
                    className={`card-mini-action-btn ya-icon-btn ${card.enabled === false ? 'opacity-40 text-muted' : 'text-primary'}`}
                    onClick={() => onToggleEnable(card.id)}
                    title={card.enabled === false ? (lang === 'ta' ? 'இயக்குக' : 'Enable reminder') : (lang === 'ta' ? 'இடைநிறுத்துக' : 'Pause reminder')}
                  >
                    <Bell size={13} />
                  </button>
                )}
                {onEditReminder && (
                  <button
                    type="button"
                    className="card-mini-action-btn ya-icon-btn"
                    onClick={() => onEditReminder(card)}
                    title="Edit reminder"
                  >
                    <Edit3 size={13} />
                  </button>
                )}
                {onDeleteReminder && (
                  <button
                    type="button"
                    className="card-mini-action-btn ya-icon-btn hover-red"
                    onClick={() => onDeleteReminder(card.id)}
                    title="Delete reminder"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="card-inner-info mt-1">
              <h4 className="care-card-title text-sm font-bold m-0">
                {lang === 'ta' && card.titleTa ? card.titleTa : card.title}
              </h4>
              
              <div className="care-card-time-row flex items-center gap-2 my-1">
                <span className="care-time-text font-bold text-xs">{card.time}</span>
                {card.enabled === false ? (
                  <span className="care-sound-badge text-[10px] px-1.5 py-0.5 rounded-full font-semibold">
                    {lang === 'ta' ? 'இடைநிறுத்தப்பட்டது' : 'Paused'}
                  </span>
                ) : card.sound ? (
                  <span className="care-sound-badge text-[10px] px-1.5 py-0.5 rounded-full font-medium inline-flex items-center gap-1">
                    <KitBell size={10} />
                    <span>{card.sound}</span>
                  </span>
                ) : null}
              </div>

              <p className="care-card-quote-text text-xs m-0 line-clamp-2">
                {lang === 'ta' && card.messageTa ? card.messageTa : card.message}
              </p>
            </div>

            {/* Completed Badge */}
            {card.completed && (
              <div className="completed-check-tag flex items-center gap-1">
                <Check size={12} strokeWidth={3} />
                <span>Done</span>
              </div>
            )}
          </div>
        ))}
        </div>
      )}

      {/* Honest Platform Background Notification Status & 1-Tap Permission Action */}
      <div className="reminder-info-hint-banner p-3 rounded-xl bg-subtle text-[11px] text-muted flex flex-wrap items-center justify-between gap-2 mt-2 border border-subtle">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {notifStatus.platform === 'android' && notifStatus.permissionGranted && notifStatus.exactAlarmGranted ? (
            <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
          ) : (
            <ShieldAlert size={15} className="text-amber-500 shrink-0" />
          )}
          <span className="leading-snug">
            {notifStatus.platform === 'android' ? (
              notifStatus.permissionGranted && notifStatus.exactAlarmGranted
                ? (lang === 'ta'
                    ? 'பின்னணி & லாக்-ஸ்கிரீன் அலாரம் தயார் நிலையில் உள்ளது ✓'
                    : 'Android background & lock-screen exact alarms active ✓')
                : (lang === 'ta'
                    ? 'ஆப்பிற்கு வெளியே அறிவிப்புகள் வர Notification & Exact Alarm அனுமதியை இயக்கவும்.'
                    : 'Enable Android Notification & Exact Alarm permission so alerts ring outside the app.')
            ) : (
              notifStatus.permissionGranted
                ? (lang === 'ta'
                    ? 'உலவி அறிவிப்புகள் அனுமதிக்கப்பட்டுள்ளன. திரை பூட்டிய பின்னணியிலும் வர Android APK பயன்படுத்தவும்.'
                    : 'Browser alerts allowed while open. Note: mobile browsers pause timers when closed — use Android APK for lock-screen alarms.')
                : (lang === 'ta'
                    ? 'நினைவூட்டல் அறிவிப்புகளைப் பெற Browser Notification அனுமதியை இயக்கவும்.'
                    : 'Allow browser notifications for reminders while open (use Android APK for locked-screen background alarms).')
            )}
          </span>
        </div>

        {(notifStatus.platform === 'android'
          ? (!notifStatus.permissionGranted || !notifStatus.exactAlarmGranted)
          : !notifStatus.permissionGranted) && (
          <button
            type="button"
            className="ya-btn ya-btn--primary text-[11px] px-3 py-1.5 rounded-full font-bold cursor-pointer shrink-0"
            onClick={async () => {
              await openExactAlarmOrNotificationSettings();
              setTimeout(refreshNotifStatus, 600);
            }}
          >
            {notifStatus.platform === 'android'
              ? (lang === 'ta' ? 'அனுமதி இயக்கு' : 'Allow Background Alarms')
              : (lang === 'ta' ? 'அறிவிப்பை இயக்கு' : 'Enable Alerts')}
          </button>
        )}
      </div>
    </section>
  );
}

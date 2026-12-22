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
  CheckCircle2,
  Search,
  Repeat,
  ShieldCheck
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
import {
  isReminderCompletedForDate,
  getLocalDateStr,
  getNotificationStatus,
  openExactAlarmOrNotificationSettings
} from '../utils/notificationScheduler';

export default function SmartCareTimeline({
  reminders,
  onToggleComplete,
  onToggleEnable,
  onSnoozeReminder,
  onDeleteReminder,
  onEditReminder,
  onTestSystemNotification,
  onShowAll,
  lang = 'en'
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' (Recent) | 'today' | 'upcoming'
  const [permState, setPermState] = useState({ notifications: 'default', exactAlarm: 'prompt', isNative: false, reason: '' });

  const refreshNotifStatus = async () => {
    try {
      const s = await getNotificationStatus();
      setPermState(s);
    } catch (_) {}
  };

  useEffect(() => {
    refreshNotifStatus();
    const onFocus = () => refreshNotifStatus();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const handleEnableAlarmPermissions = async () => {
    await openExactAlarmOrNotificationSettings();
    setTimeout(refreshNotifStatus, 500);
  };

  const todayStr = getLocalDateStr();
  const themeClasses = ['care-card-purple', 'care-card-cyan', 'care-card-yellow', 'care-card-green', 'care-card-pink'];
  const allCards = Array.isArray(reminders) && reminders.length > 0
    ? reminders.map((r, idx) => ({
        ...r,
        isDoneToday: isReminderCompletedForDate(r, todayStr),
        themeClass: themeClasses[idx % themeClasses.length]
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

  const filteredCards = allCards.filter(card => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (card.title || '').toLowerCase().includes(q) || (card.titleTa || '').toLowerCase().includes(q);
      const matchCat = (card.category || '').toLowerCase().includes(q);
      const matchTime = (card.time || '').toLowerCase().includes(q);
      const matchDesc = (card.message || '').toLowerCase().includes(q) || (card.messageTa || '').toLowerCase().includes(q);
      if (!matchTitle && !matchCat && !matchTime && !matchDesc) return false;
    }
    if (activeFilter === 'upcoming') {
      return !card.isDoneToday && card.enabled !== false;
    }
    if (activeFilter === 'today') {
      return (card.repeat || 'Daily') !== 'Once' || card.date === todayStr;
    }
    return true;
  });

  return (
    <section className="dashboard-section today-reminders-section">
      {/* Responsive Header Layout (Purple-Editorial Minimal Logo & Actions) */}
      <div className="reminders-header-bar reminders-editorial-header">
        <div className="reminders-header-title-wrap">
          <div className="reminders-crescent-logo" aria-hidden="true">
            <ThreeDBell size={22} />
          </div>
          <div>
            <h3 className="reminders-main-heading">
              {lang === 'ta' ? 'என் நினைவூட்டல்கள் & அட்டவணை' : "Today's Smart Reminders"}
            </h3>
            <span className="reminders-sub-caption">
              {lang === 'ta' ? 'தினசரி யோகா & ஆரோக்கிய அட்டவணை' : 'Daily yoga & wellness schedule'}
            </span>
          </div>
        </div>

        <div className="reminders-header-actions">
          {onTestSystemNotification && (
            <button
              type="button"
              className="reminder-action-pill reminder-action-pill--alert"
              onClick={onTestSystemNotification}
              title={lang === 'ta' ? 'மொபைல் திரை மற்றும் ஸ்டேட்டஸ் பாரில் தோன்றும் அறிவிப்பை உடனே சோதிக்க' : 'Test system notification outside app'}
            >
              <Bell size={13} />
              <span>{lang === 'ta' ? 'அறிவிப்பைச் சோதி' : 'Test Alert'}</span>
            </button>
          )}

          <button
            type="button"
            className="reminder-action-pill"
            onClick={onShowAll}
          >
            <span>{lang === 'ta' ? 'அனைத்தும் பார்க்க' : 'Manage All'}</span>
            <span>→</span>
          </button>
        </div>
      </div>

      {/* 5-Day Schedule Strip & Real Progress Track (Inspired by Purple Schedule Mockup) */}
      {(() => {
        const dayOffsets = [-2, -1, 0, 1, 2];
        const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
        const totalToday = allCards.filter(c => (c.repeat || 'Daily') !== 'Once' || c.date === todayStr).length;
        const doneToday = allCards.filter(c => c.isDoneToday).length;
        const progressPct = totalToday > 0 ? Math.min(100, Math.round((doneToday / totalToday) * 100)) : 0;
        const activeCount = allCards.filter(c => c.enabled !== false).length;

        return (
          <div className="reminders-schedule-card">
            <div className="reminders-schedule-top-meta">
              <span className="reminders-schedule-label">
                {lang === 'ta' ? 'வாராந்திர அட்டவணை' : 'Schedule'}
              </span>
              <span className="reminders-schedule-date">
                {new Date().toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-US', { month: 'short', year: 'numeric' })}
              </span>
            </div>

            <div className="reminders-week-strip">
              {dayOffsets.map((offset) => {
                const d = new Date();
                d.setDate(d.getDate() + offset);
                const isToday = offset === 0;
                return (
                  <div
                    key={offset}
                    className={`reminders-day-pill ${isToday ? 'is-today' : ''}`}
                  >
                    <span className="reminders-day-num">{d.getDate()}</span>
                    <span className="reminders-day-char">{dayLetters[d.getDay()]}</span>
                    {isToday && activeCount > 0 && <span className="reminders-day-dot" />}
                  </div>
                );
              })}
            </div>

            <div className="reminders-progress-block">
              <div className="reminders-progress-head">
                <span className="reminders-progress-title">
                  {lang === 'ta' ? 'இன்றைய முன்னேற்றம்' : 'Your Progress'}
                </span>
                <span className="reminders-progress-count">
                  {doneToday} / {totalToday} {lang === 'ta' ? 'முடிந்தது' : 'done'}
                </span>
              </div>
              <div className="reminders-progress-track">
                <div className="reminders-progress-fill" style={{ width: `${progressPct}%` }} />
                <div className="reminders-progress-knob" style={{ left: `${progressPct}%` }} />
              </div>
            </div>
          </div>
        );
      })()}

      {/* Search & Filter Bar (when reminders exist) */}
      {allCards.length > 0 && (
        <div className="reminders-controls-bar">
          <div className="reminder-search-wrap">
            <Search size={14} className="reminder-search-icon" />
            <input
              type="text"
              placeholder={lang === 'ta' ? 'நினைவூட்டலைத் தேடுக...' : 'Search Reminder...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="reminder-search-input"
            />
          </div>

        <div className="reminder-filter-pills" role="tablist">
          {[
            { id: 'all', label: lang === 'ta' ? 'சமீபத்தியவை' : 'Recent' },
            { id: 'today', label: lang === 'ta' ? 'இன்று' : 'Today' },
            { id: 'upcoming', label: lang === 'ta' ? 'வரவிருக்கும்' : 'Upcoming' }
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setActiveFilter(pill.id)}
              className={`reminder-filter-chip ${activeFilter === pill.id ? 'active' : ''}`}
            >
              {pill.label}
            </button>
          ))}
          </div>
        </div>
      )}

      {/* Cards Row or Clean Slate Empty State */}
      {allCards.length === 0 ? (
        <div className="reminder-empty-slate-card">
          <div className="reminder-empty-icon-box">
            <Bell size={22} />
          </div>
          <h4 className="care-card-title" style={{ margin: 0 }}>
            {lang === 'ta' ? 'இன்னும் நினைவூட்டல்கள் எதுவும் இல்லை' : 'No reminders scheduled yet'}
          </h4>
          <p className="care-card-quote-text" style={{ maxWidth: '420px', margin: '4px auto 8px' }}>
            {lang === 'ta'
              ? 'உங்கள் யோகா, தண்ணீர் அல்லது தியான நினைவூட்டல்களை உருவாக்கும்போது இங்கே தோன்றும்.'
              : 'Your reminder schedule starts clean. Add your first yoga, hydration, or meditation reminder whenever you are ready.'}
          </p>
          {onShowAll && (
            <button
              type="button"
              className="ya-btn ya-btn--primary"
              onClick={onShowAll}
            >
              + {lang === 'ta' ? 'நினைவூட்டல் சேர்க்க' : 'Add Your First Reminder'}
            </button>
          )}
        </div>
      ) : (
      <div className="reminders-carousel-row reminders-bento-grid">
        {filteredCards.length === 0 ? (
          <div className="reminders-empty-card">
            {lang === 'ta' ? 'பொருந்தும் நினைவூட்டல்கள் எதுவும் இல்லை.' : 'No reminders matching your search.'}
          </div>
        ) : (
          filteredCards.map((card, idx) => (
            <div
              key={card.id}
              className={`reminder-pastel-card modern-3d-card ${card.themeClass} ${idx === 0 && card.enabled !== false && !card.isDoneToday ? 'is-featured-violet' : ''} ${card.isDoneToday ? 'is-completed' : ''} ${card.enabled === false ? 'is-paused' : ''}`}
              onClick={() => onToggleComplete && onToggleComplete(card.id)}
              role="button"
              tabIndex={0}
              title={lang === 'ta' ? 'இன்று முடிந்தது என மாற்ற கிளிக் செய்யவும்' : 'Click to toggle done today'}
            >
              <div className="card-top-header-flex">
                <div className="card-3d-badge-container">
                  {get3DBadge(card.category)}
                </div>

                <div className="card-action-mini-cluster" onClick={(e) => e.stopPropagation()}>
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
                      className={`card-mini-action-btn ya-icon-btn ${card.enabled === false ? 'is-muted' : 'is-active'}`}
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

              <div className="card-inner-info">
                <h4 className="care-card-title">
                  {lang === 'ta' && card.titleTa ? card.titleTa : card.title}
                </h4>

                <div className="care-card-time-row">
                  <span className="care-time-text">{card.time}</span>
                  <span className="reminder-repeat-pill">
                    {(card.repeat || 'Daily') === 'Once' ? (
                      <>
                        <Calendar size={9} />
                        <span>{lang === 'ta' ? 'ஒரு முறை' : 'One Time'}</span>
                      </>
                    ) : (
                      <>
                        <Repeat size={9} />
                        <span>
                          {card.repeat === 'Weekdays' ? (lang === 'ta' ? 'வார நாட்கள்' : 'Weekdays')
                            : card.repeat === 'Weekends' ? (lang === 'ta' ? 'வார இறுதி' : 'Weekends')
                            : card.repeat === 'Weekly' ? (lang === 'ta' ? 'வாரந்தோறும்' : 'Weekly')
                            : (lang === 'ta' ? 'தினமும்' : 'Everyday')}
                        </span>
                      </>
                    )}
                  </span>
                  {card.enabled === false ? (
                    <span className="care-sound-badge">
                      {lang === 'ta' ? 'இடைநிறுத்தப்பட்டது' : 'Paused'}
                    </span>
                  ) : card.sound ? (
                    <span className="care-sound-badge">
                      <KitBell size={10} />
                      <span>{card.sound}</span>
                    </span>
                  ) : null}
                </div>

                <p className="care-card-quote-text">
                  {lang === 'ta' && card.messageTa ? card.messageTa : card.message}
                </p>
              </div>

              <div className="reminder-card-bottom-row" onClick={(e) => e.stopPropagation()}>
                {onSnoozeReminder && (
                  <button
                    type="button"
                    className="reminder-mini-chip"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSnoozeReminder(card.id, 10);
                    }}
                    title={lang === 'ta' ? '10 நிமிடங்களுக்கு ஒத்திவைக்கவும்' : 'Remind me in 10 minutes'}
                  >
                    <Clock size={11} />
                    <span>{lang === 'ta' ? '10 நிமிடம்' : 'Remind in 10'}</span>
                  </button>
                )}

                <button
                  type="button"
                  className={`reminder-mini-chip ${card.isDoneToday ? 'is-done' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleComplete && onToggleComplete(card.id);
                  }}
                  title={lang === 'ta' ? 'இன்று முடிந்தது என மாற்ற' : 'Toggle Done status'}
                >
                  <Check size={11} strokeWidth={card.isDoneToday ? 3 : 2} />
                  <span>{card.isDoneToday ? (lang === 'ta' ? 'முடிந்தது ✓' : 'Done ✓') : (lang === 'ta' ? 'முடிந்தது' : 'Mark Done')}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      )}

      {/* Honest Background & Lock-Screen Notification Status Banner */}
      <div className="reminder-info-hint-banner" style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '12px 14px', borderRadius: '14px', border: '1px solid var(--border-subtle)', fontSize: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 240px', minWidth: 0 }}>
          {(permState.notifications === 'granted' && (!permState.isNative || permState.exactAlarm === 'granted')) ? (
            <CheckCircle2 size={16} style={{ color: '#10b981', flexShrink: 0 }} />
          ) : (
            <ShieldAlert size={16} style={{ color: '#f59e0b', flexShrink: 0 }} />
          )}
          <span style={{ lineHeight: 1.45 }}>
            {permState.isNative ? (
              permState.notifications === 'granted' && permState.exactAlarm === 'granted'
                ? (lang === 'ta'
                    ? 'பின்னணி & லாக்-ஸ்கிரீன் அலாரம் தயார் நிலையில் உள்ளது ✓'
                    : 'Android background & lock-screen exact alarms active ✓')
                : (lang === 'ta'
                    ? 'ஆப்பிற்கு வெளியே அறிவிப்புகள் வர Notification & Exact Alarm அனுமதியை இயக்கவும்.'
                    : 'Enable Android Notification & Exact Alarm permission so alerts ring outside the app.')
            ) : (
              permState.notifications === 'granted'
                ? (lang === 'ta'
                    ? 'உலவி அறிவிப்புகள் அனுமதிக்கப்பட்டுள்ளன. திரை பூட்டிய பின்னணியிலும் வர Android APK பயன்படுத்தவும்.'
                    : 'Browser alerts allowed while open. Note: mobile browsers pause timers when closed — use Android APK for lock-screen alarms.')
                : (lang === 'ta'
                    ? 'நினைவூட்டல் அறிவிப்புகளைப் பெற Browser Notification அனுமதியை இயக்கவும்.'
                    : 'Allow browser notifications for reminders while open (use Android APK for locked-screen background alarms).')
            )}
          </span>
        </div>

        {(permState.notifications !== 'granted' || (permState.isNative && permState.exactAlarm !== 'granted')) && (
          <button
            type="button"
            onClick={handleEnableAlarmPermissions}
            className="reminder-perm-btn"
          >
            <ShieldCheck size={14} />
            <span>
              {permState.isNative
                ? (lang === 'ta' ? 'அனுமதி இயக்கு' : 'Enable Alarms')
                : (lang === 'ta' ? 'அறிவிப்பை இயக்கு' : 'Enable Alerts')}
            </span>
          </button>
        )}
      </div>
    </section>
  );
}

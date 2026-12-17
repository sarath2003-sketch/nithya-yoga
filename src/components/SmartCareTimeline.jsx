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
  checkReminderPermissionsStatus,
  openExactAlarmPermissionSettings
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
  const [permState, setPermState] = useState({ notifications: 'granted', exactAlarm: 'granted', isNative: false });

  useEffect(() => {
    checkReminderPermissionsStatus().then(setPermState).catch(() => {});
  }, []);

  const handleEnableAlarmPermissions = async () => {
    await openExactAlarmPermissionSettings();
    const updated = await checkReminderPermissionsStatus().catch(() => permState);
    setPermState(updated);
  };
  const defaultCareCards = [
    {
      id: 'rem-yoga-1',
      title: 'Next Yoga Class',
      titleTa: 'அடுத்த யோகா வகுப்பு',
      time: '06:00 PM',
      category: 'Yoga',
      message: "Keep going! You're doing great! 💜",
      messageTa: "தொடர்ந்து செய்யுங்கள்! நீங்கள் சிறப்பாக செய்கிறீர்கள்! 💜",
      themeClass: 'care-card-purple',
      sound: 'Soft Bell'
    },
    {
      id: 'rem-water-1',
      title: 'Water Reminder',
      titleTa: 'தண்ணீர் நினைவூட்டல்',
      time: '05:30 PM',
      category: 'Water',
      message: "Drink water... Stay fresh! 💧",
      messageTa: "தண்ணீர் குடியுங்கள்... புத்துணர்ச்சியுடன் இருங்கள்! 💧",
      themeClass: 'care-card-cyan',
      sound: 'Gentle Chime'
    },
    {
      id: 'rem-meal-1',
      title: 'Meal Reminder',
      titleTa: 'உணவு நினைவூட்டல்',
      time: '01:00 PM',
      category: 'Meal',
      message: "Healthy food = Happy you! 🥗",
      messageTa: "ஆரோக்கிய உணவு = மகிழ்ச்சியான நீங்கள்! 🥗",
      themeClass: 'care-card-yellow',
      sound: 'Peaceful Nature'
    },
    {
      id: 'rem-call-1',
      title: 'Call Reminder',
      titleTa: 'அழைப்பு நினைவூட்டல்',
      time: '07:00 PM',
      category: 'Call',
      message: "Don't forget to call your loved ones. 📞",
      messageTa: "உங்கள் அன்புக்குரியவர்களை அழைக்க மறக்காதீர்கள். 📞",
      themeClass: 'care-card-green',
      sound: 'Soft Bell'
    },
    {
      id: 'rem-care-1',
      title: 'Personal Care',
      titleTa: 'சுய பராமரிப்பு',
      time: '09:00 PM',
      category: 'Personal Care',
      message: "Take care of yourself. You matter! 💕",
      messageTa: "உங்களை கவனித்துக் கொள்ளுங்கள். நீங்களும் முக்கியம்! 💕",
      themeClass: 'care-card-pink',
      sound: 'Meditation Tone'
    }
  ];

  const todayStr = getLocalDateStr();
  const themeClasses = ['care-card-purple', 'care-card-cyan', 'care-card-yellow', 'care-card-green', 'care-card-pink'];
  const allCards = reminders && reminders.length > 0 
    ? reminders.map((r, idx) => ({
        ...r,
        isDoneToday: isReminderCompletedForDate(r, todayStr),
        themeClass: themeClasses[idx % themeClasses.length]
      }))
    : defaultCareCards.map(c => ({ ...c, isDoneToday: false }));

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
      {/* Responsive Header Layout */}
      <div className="reminders-header-bar">
        <div className="reminders-header-title-wrap">
          <ThreeDBell size={28} />
          <div>
            <h3 className="reminders-main-heading">
              {lang === 'ta' ? 'இன்றைய ஸ்மார்ட் நினைவூட்டல்கள்' : "Today's Smart Reminders"}
            </h3>
            <span className="reminders-sub-caption">
              {lang === 'ta' ? 'தினமும் அல்லது ஒரு முறை — சரியான நேரத்தில் அலாரம்' : 'Everyday or One-Time alarms with background alerts'}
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

      {/* Search & Filter Bar (Clean explicit CSS, never raw HTML) */}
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

      {/* Cards Row with 3D Badges & Quick Action Buttons */}
      <div className="reminders-carousel-row">
        {filteredCards.length === 0 ? (
          <div className="reminders-empty-card">
            {lang === 'ta' ? 'பொருந்தும் நினைவூட்டல்கள் எதுவும் இல்லை.' : 'No reminders matching your search.'}
          </div>
        ) : (
          filteredCards.map((card) => (
            <div
              key={card.id}
              className={`reminder-pastel-card modern-3d-card ${card.themeClass} ${card.isDoneToday ? 'is-completed' : ''} ${card.enabled === false ? 'is-paused' : ''}`}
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

      {/* Alarm / Background Notification Permission Banner */}
      {(permState.notifications !== 'granted' || permState.exactAlarm !== 'granted') && (
        <div className="reminder-perm-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
            <ShieldCheck size={16} style={{ color: '#F59E0B', flexShrink: 0 }} />
            <span>
              {lang === 'ta'
                ? 'ஆப் திறக்காமல் அலாரம் போல அறிவிப்புகள் வர நோட்டிபிகேஷன் அனுமதியை இயக்கவும்.'
                : 'Enable notification & exact alarm permission so reminders ring outside the app.'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleEnableAlarmPermissions}
            className="reminder-perm-btn"
          >
            {lang === 'ta' ? 'அனுமதி இயக்கு 🔔' : 'Enable Alarms 🔔'}
          </button>
        </div>
      )}

      {/* Browser Timers vs Background Notifications Explanation Hint */}
      <div className="reminder-info-hint-banner p-2.5 rounded-xl bg-subtle text-[11px] text-muted flex items-center justify-between mt-2 border border-subtle">
        <span>
          💡 {lang === 'ta' 
            ? 'தினசரி (Everyday) நினைவூட்டல்களை ஒருமுறை அமைத்தால் போதும் — தானாக தினமும் ஒலிக்கும். மொபைலில் ஆப் மூடியிருந்தாலும் அலாரம் போல வர ஆண்ட்ராய்டு APK / அலாரம் அனுமதியை இயக்கவும்.'
            : 'Everyday reminders stay set permanently once saved. In the Android APK with alarm permission, notifications fire at the exact time even when closed.'}
        </span>
      </div>
    </section>
  );
}

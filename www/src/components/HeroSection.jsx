import React from 'react';
import { Play, Video, Sparkles, BellRing, Headphones, BookOpen } from 'lucide-react';
import { Stat3DMusicNote, Stat3DHeart, Stat3DClock, ThreeDVideoCall } from './ThreeDIcons';

export default function HeroSection({
  user,
  remindersCount = 0,
  onJoinLive,
  onViewSchedule,
  onTabChange,
  lang = 'en'
}) {
  const displayName = user?.name ? user.name.split(' ')[0] : 'Nithya';

  const categoryFolders = [
    {
      id: 'reminders',
      tone: 'card-tone-lavender',
      tagClass: 'tag-lavender',
      tagText: lang === 'ta' ? `${remindersCount} அலாரம்` : `${remindersCount} Set`,
      title: lang === 'ta' ? 'ஸ்மார்ட் அலாரம் & நினைவூட்டல்' : 'Mindful Alarms',
      sub: lang === 'ta' ? 'அலாரம் பட்டியல் & புதியது சேர்க்க' : 'View set alarms & add new',
      ctaColor: 'text-primary',
      cta: lang === 'ta' ? 'அலாரங்களைத் திற ➔' : 'Open Alarms ➔',
      img: null,
      IconComp: Stat3DMusicNote
    },
    {
      id: 'relaxation',
      tone: 'card-tone-pink',
      tagClass: 'tag-pink',
      tagText: lang === 'ta' ? 'இசை & மூச்சு' : 'Audio & Calm',
      title: lang === 'ta' ? 'வழிகாட்டப்பட்ட தியானம் & இசை' : 'Meditation Audio',
      sub: lang === 'ta' ? 'அமைதி இசை & மூச்சுப் பயிற்சி' : 'Ambient Audio & Breathing Orb',
      ctaColor: 'text-pink-500',
      cta: lang === 'ta' ? 'இசையைக் கேள் ➔' : 'Open Music ➔',
      img: 'assets/images/pastel/daily_mix_room_hd.jpg'
    },
    {
      id: 'live',
      tone: 'card-tone-blue',
      tagClass: 'tag-blue',
      tagText: lang === 'ta' ? 'நேரலை' : 'Live Video',
      title: lang === 'ta' ? 'குழு வீடியோ கால்' : 'Group Video Call',
      sub: lang === 'ta' ? 'வகுப்பு தொடங்க அல்லது இணைய' : 'Host or join live room',
      ctaColor: 'text-blue-500',
      cta: lang === 'ta' ? 'வீடியோ கால் திற ➔' : 'Open Video Call ➔',
      img: 'assets/images/nithya-7-chakras-meditation.jpg'
    },
    {
      id: 'yoga',
      tone: 'card-tone-lavender',
      tagClass: 'tag-lavender',
      tagText: lang === 'ta' ? 'ஆசனங்கள்' : 'Yoga Poses',
      title: lang === 'ta' ? 'யோகா வகுப்புகள் & ஆசனங்கள்' : 'Yoga Classes & Asanas',
      sub: lang === 'ta' ? 'நிஜ ஆசனப் படங்கள் & டைமர்' : 'Real pose photos & syllabus',
      ctaColor: 'text-primary',
      cta: lang === 'ta' ? 'ஆசனங்களைப் பார் ➔' : 'Open Classes ➔',
      img: 'assets/yoga-poses/tree-pose.jpg'
    },
    {
      id: 'notes',
      tone: 'card-tone-yellow',
      tagClass: 'tag-yellow',
      tagText: lang === 'ta' ? 'குறிப்புகள்' : 'Journal',
      title: lang === 'ta' ? 'யோகா நாட்குறிப்பு' : 'Yoga Notes & Diary',
      sub: lang === 'ta' ? 'உங்கள் தனிப்பட்ட பயிற்சிக் குறிப்புகள்' : 'Personal private journal',
      ctaColor: 'text-amber-600',
      cta: lang === 'ta' ? 'குறிப்புகளைத் திற ➔' : 'Open Notes ➔',
      img: 'assets/images/class-thumb.jpg'
    },
    {
      id: 'attendance',
      tone: 'card-tone-blue',
      tagClass: 'tag-blue',
      tagText: lang === 'ta' ? 'வரலாறு' : 'History',
      title: lang === 'ta' ? 'கால் & சாட் வரலாறு' : 'Live Call & Chat History',
      sub: lang === 'ta' ? 'கலந்து கொண்ட வகுப்புகள் & உரையாடல்' : 'Private call, chat & attendance',
      ctaColor: 'text-blue-500',
      cta: lang === 'ta' ? 'வரலாறைத் திற ➔' : 'Open History ➔',
      img: 'assets/yoga-poses/lotus-pose.jpg'
    },
    {
      id: 'features',
      tone: 'card-tone-pink',
      tagClass: 'tag-pink',
      tagText: lang === 'ta' ? 'புதியவை' : 'New Features',
      title: lang === 'ta' ? 'சவால்கள், மனநிலை & தியானம்' : 'Wellness Quests & Mood',
      sub: lang === 'ta' ? 'தினசரி சவால்கள், XP & ஸ்பின்' : 'Streaks, Mood Check & Timer',
      ctaColor: 'text-pink-500',
      cta: lang === 'ta' ? 'புதியவற்றைத் திற ➔' : 'Open New Features ➔',
      img: 'assets/images/hero-yoga.jpg'
    },
    {
      id: 'profile',
      tone: 'card-tone-yellow',
      tagClass: 'tag-yellow',
      tagText: lang === 'ta' ? 'சுயவிவரம்' : 'Account',
      title: lang === 'ta' ? 'சுயவிவரம் & அமைப்புகள்' : 'Profile & Settings',
      sub: lang === 'ta' ? 'பெயர், Proof ID, தீம் & பாதுகாப்பு' : 'Profile proof, theme & logout',
      ctaColor: 'text-amber-600',
      cta: lang === 'ta' ? 'கணக்கைத் திற ➔' : 'Open Account ➔',
      img: 'assets/images/pastel/nithya_3d_avatar.png'
    }
  ];

  return (
    <div className="pastel-hero-container">
      {/* 1. Clean Hero Greeting Banner with Full-Card Glowing 7-Chakra Backdrop */}
      <div className="pastel-welcome-banner hero-banner-3d-layout">
        {/* Full-Card Illuminated 7-Chakra Meditating Woman Backdrop */}
        <div className="hero-chakra-card-backdrop" aria-hidden="true">
          <img
            src="./assets/premium-yoga/chakra-glowing-hero.jpg"
            alt=""
            className="hero-chakra-backdrop-img"
            onError={(e) => {
              e.currentTarget.onerror = null;
              if (!e.currentTarget.src.includes('chakra_meditation_woman')) {
                e.currentTarget.src = './assets/images/chakra_meditation_woman.jpg';
              }
            }}
          />
          <div className="hero-chakra-backdrop-overlay" />
        </div>

        <div className="welcome-banner-decor-blob1" aria-hidden="true"></div>
        <div className="welcome-banner-decor-blob2" aria-hidden="true"></div>

        <div className="welcome-banner-content" style={{ position: 'relative', zIndex: 3 }}>
          <div className="floating-music-notes" aria-hidden="true">
            <span className="note-pink note-1">♪</span>
            <span className="note-purple note-2">♫</span>
          </div>

          <h2 className="welcome-banner-title">
            <span className="greeting-main-line">
              {lang === 'ta' ? `வணக்கம், ${displayName}! ☀️` : `Good Morning, ${displayName}! ☀️`}
            </span>
            <span className="welcome-banner-subtitle-line">
              {lang === 'ta'
                ? 'உங்கள் தினசரி யோகாசனம், மூச்சுப் பயிற்சி மற்றும் ஆழ்ந்த தியானப் பயணத்தை இன்று தொடங்குங்கள்.'
                : 'Align your breath, mind, and 7 chakras. Choose an activity folder below or start today’s guided yoga practice.'}
            </span>
          </h2>

          <div className="welcome-banner-actions">
            <button
              type="button"
              className="btn-pastel-cta-primary ya-ripple"
              onClick={() => (onTabChange ? onTabChange('yoga') : onViewSchedule())}
              data-testid="hero-start-yoga-btn"
            >
              <span className="cta-icon-circle">
                <Play size={12} fill="currentColor" />
              </span>
              <span>
                {lang === 'ta' ? 'யோகா பயிற்சி தொடங்கு ▶' : 'Start Yoga Practice ▶'}
              </span>
            </button>
            <button
              type="button"
              className="btn-schedule-ghost-pill ya-ripple"
              onClick={() => (onTabChange ? onTabChange('reminders') : onViewSchedule())}
              data-testid="hero-schedule-btn"
            >
              <span>{lang === 'ta' ? 'அட்டவணை' : 'Schedule'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Flipkart / MyJio Style Distinct Activity Folder Cards Grid */}
      <div className="flipkart-cat-grid">
        {categoryFolders.map((item) => (
          <div
            key={item.id}
            className={`pastel-stat-card flipkart-cat-card ${item.tone} ya-ripple cursor-pointer transition-all hover:scale-[1.02] active:scale-95`}
            onClick={() => {
              if (item.id === 'live' && onJoinLive) {
                onJoinLive();
              } else if (onTabChange) {
                onTabChange(item.id);
              }
            }}
          >
            <div className="stat-card-top-row">
              {item.img ? (
                <div className="flipkart-cat-thumb-wrap">
                  <img src={item.img} alt={item.title} className="flipkart-cat-thumb-img" />
                </div>
              ) : (
                <span className="stat-card-icon-pill icon-lavender icon-3d-wrap">
                  <item.IconComp size={28} />
                </span>
              )}
              <span className={`stat-trend-tag ${item.tagClass} font-bold inline-flex items-center gap-1`}>
                <span>{item.tagText}</span>
              </span>
            </div>
            <div className="stat-card-meta">
              <strong className="stat-card-value text-base">{item.title}</strong>
              <span className="stat-card-title">{item.sub}</span>
              <span className={`stat-card-subtext font-semibold ${item.ctaColor} flex items-center gap-1 mt-1`}>
                {item.cta}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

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
      sub: lang === 'ta' ? '5 அமைதி இசைகள் + மூச்சுப் பயிற்சி' : '5 Tracks & Breathing Orb',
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
      {/* 1. Clean Hero Greeting Banner with 3D Christmas Santa Sleigh, Tree & Starry Snow Backdrop */}
      <div className="pastel-welcome-banner hero-banner-3d-layout xmas-hero-banner">
        <div className="welcome-banner-decor-blob1"></div>
        <div className="welcome-banner-decor-blob2"></div>

        {/* Non-interactive Background Christmas Sky Layer (behind Good Morning text & CTA) */}
        <div className="xmas-hero-backdrop-scene" aria-hidden="true">
          {/* Drifting Snowflakes & Falling Golden Stars */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <span key={`star-${i}`} className={`xmas-star xmas-star-${i}`}>✦</span>
          ))}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <span key={`flake-${i}`} className={`xmas-flake xmas-flake-${i}`}>❄</span>
          ))}

          {/* Frosted Decorated Christmas Tree Silhouette on Lower-Left Horizon */}
          <svg className="xmas-tree-corner" viewBox="0 0 120 150" fill="none">
            <defs>
              <linearGradient id="xmasTreeGrad" x1="60" y1="12" x2="60" y2="132" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#34D399" stopOpacity="0.85" />
                <stop offset="60%" stopColor="#059669" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#064E3B" stopOpacity="0.78" />
              </linearGradient>
            </defs>
            <rect x="52" y="126" width="16" height="18" rx="3" fill="#78350F" opacity="0.85" />
            <polygon points="60,14 26,64 94,64" fill="url(#xmasTreeGrad)" />
            <polygon points="60,38 18,96 102,96" fill="url(#xmasTreeGrad)" />
            <polygon points="60,64 10,128 110,128" fill="url(#xmasTreeGrad)" />
            {/* Snow frosting tips & warm ornaments */}
            <path d="M44 38 Q60 44 76 38 M32 64 Q60 72 88 64 M20 96 Q60 106 100 96" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
            <polygon points="60,2 63,9 71,9 65,14 67,22 60,17 53,22 55,14 49,9 57,9" fill="#FBBF24" />
            <circle cx="48" cy="54" r="3" fill="#F43F5E" />
            <circle cx="72" cy="58" r="3" fill="#FBBF24" />
            <circle cx="40" cy="86" r="3.5" fill="#38BDF8" />
            <circle cx="62" cy="80" r="3" fill="#FDE047" />
            <circle cx="80" cy="90" r="3.5" fill="#F43F5E" />
            <circle cx="34" cy="116" r="3.5" fill="#FBBF24" />
            <circle cx="60" cy="114" r="4" fill="#A78BFA" />
            <circle cx="86" cy="118" r="3.5" fill="#34D399" />
          </svg>

          {/* Realistic Illustrated Santa Claus & Reindeer Sleigh Gliding Smoothly Across Night Sky */}
          <div className="xmas-santa-flight-wrap">
            <div className="xmas-santa-bob-inner">
              <img
                src="assets/images/santa-sleigh-art.png"
                alt=""
                className="xmas-santa-sleigh-img"
              />
            </div>
          </div>
        </div>

        <div className="welcome-banner-content" style={{ position: 'relative', zIndex: 3 }}>
          <div className="floating-music-notes" aria-hidden="true">
            <span className="note-pink note-1">❄️</span>
            <span className="note-purple note-2">🎄</span>
          </div>

          <h2 className="welcome-banner-title">
            <span className="greeting-main-line">
              {lang === 'ta' ? `வணக்கம், ${displayName}! ☀️` : `Good Morning, ${displayName}! ☀️`}
            </span>
            <span className="welcome-banner-subtitle-line">
              {lang === 'ta'
                ? 'உங்கள் பயிற்சிப் பிரிவுகள் கீழே தனித்தனியாக வரிசைப்படுத்தப்பட்டுள்ளன.'
                : 'Choose an activity folder below to open Alarms, Music, Yoga, History, or Live Video.'}
            </span>
          </h2>

          <div className="welcome-banner-actions">
            <button 
              type="button" 
              className="btn-pastel-cta-primary ya-ripple"
              onClick={() => (onTabChange ? onTabChange('yoga') : onViewSchedule())}
            >
              <span className="cta-icon-circle">
                <Play size={12} fill="currentColor" />
              </span>
              <span>
                {lang === 'ta' ? 'இன்றைய யோகா வகுப்புகள் ▶' : 'Start Yoga Practice ▶'}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Featured Chakra Meditation Artwork with Glowing Halo */}
        <div className="welcome-banner-art-wrap hero-right-visual-wrapper">
          <div className="chakra-moon-hero-frame">
            <div className="chakra-hero-halo-ring" aria-hidden="true"></div>
            <img 
              src="assets/images/nithya-7-chakras-meditation.jpg" 
              alt="Nithya Yoga 7 Chakras Lotus Meditation" 
              className="chakra-moon-hero-img" 
              onError={(e) => {
                e.currentTarget.onerror = null;
                if (!e.currentTarget.src.includes('chakra-moon-hero.svg')) {
                  e.currentTarget.src = "assets/premium-yoga/chakra-moon-hero.svg";
                }
              }}
            />
          </div>
          <img 
            src="assets/images/nithya-7-chakras-meditation.jpg" 
            alt="Nithya Yoga 7 Chakras Meditation Visual" 
            className="hero-chakra-visual-img" 
            style={{ display: 'none' }}
          />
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

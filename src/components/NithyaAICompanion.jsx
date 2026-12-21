import React, { useState, useEffect } from 'react';
import { Sparkles, Music2, Sun, Moon, Coffee, Flame } from 'lucide-react';

/**
 * Context-Aware NITHYA AI Wellness Companion (inspired by live One UI-style dynamic character)
 * Adapts mood & animation to: Listening to Music, Active Yoga Tab, Morning, Afternoon, Evening, or Night Sleep.
 */
export default function NithyaAICompanion({ currentTab = 'home', lang = 'en', onAction }) {
  const [isMusicActive, setIsMusicActive] = useState(false);
  const [hour, setHour] = useState(() => new Date().getHours());

  useEffect(() => {
    const timer = setInterval(() => {
      setHour(new Date().getHours());
    }, 60000);

    const onAudioState = (e) => {
      setIsMusicActive(Boolean(e?.detail?.playing));
    };
    window.addEventListener('nithya:audio-state', onAudioState);
    return () => {
      clearInterval(timer);
      window.removeEventListener('nithya:audio-state', onAudioState);
    };
  }, []);

  // Determine contextual mood
  let mood = 'morning';
  if (isMusicActive || currentTab === 'relaxation') {
    mood = 'music';
  } else if (currentTab === 'yoga' || currentTab === 'classes' || currentTab === 'live') {
    mood = 'yoga';
  } else if (hour >= 5 && hour < 12) {
    mood = 'morning';
  } else if (hour >= 12 && hour < 17) {
    mood = 'afternoon';
  } else if (hour >= 17 && hour < 21) {
    mood = 'evening';
  } else {
    mood = 'night';
  }

  const moodMeta = {
    morning: {
      badge: lang === 'ta' ? 'காலை விழிப்பு ☀️' : 'Morning Stretch ☀️',
      line: lang === 'ta' ? 'புத்துணர்ச்சியுடன் எழுந்து சூரிய நமஸ்காரம் செய்வோமா?' : 'Waking up fresh! Ready for gentle Surya Namaskar?',
      cta: lang === 'ta' ? 'காலை யோகா' : 'Start Flow',
      targetTab: 'yoga',
      Icon: Sun,
      animClass: 'companion-anim-wake'
    },
    afternoon: {
      badge: lang === 'ta' ? 'மதிய சுறுசுறுப்பு ⚡' : 'Active Focus ⚡',
      line: lang === 'ta' ? 'உடலைச் சுறுசுறுப்பாக்க ஒரு 1 நிமிட ஆசனம் செய்வோம்!' : 'Midday energy boost! Try a quick 1-min posture break.',
      cta: lang === 'ta' ? 'ஆசனம் செய்' : 'Quick Pose',
      targetTab: 'yoga',
      Icon: Flame,
      animClass: 'companion-anim-active'
    },
    evening: {
      badge: lang === 'ta' ? 'மாலை அமைதி 🌆' : 'Evening Calm 🌆',
      line: lang === 'ta' ? 'நாள் சோர்வைக் குறைக்க ஆழ்ந்த சுவாசப் பயிற்சி செய்யலாம்.' : 'Unwind from the day with calm pranayama breathing.',
      cta: lang === 'ta' ? 'மூச்சுப் பயிற்சி' : 'Breathe',
      targetTab: 'relaxation',
      Icon: Coffee,
      animClass: 'companion-anim-breathe'
    },
    night: {
      badge: lang === 'ta' ? 'இரவு ஓய்வு 🌙' : 'Night Rest Mode 🌙',
      line: lang === 'ta' ? 'அமைதியான தூக்கத்திற்கு ரிலாக்ஸ் இசை & நித்ரா தியானம்...' : 'Time to wind down slowly... cozy sleep sounds ready.',
      cta: lang === 'ta' ? 'தூக்க இசை' : 'Sleep Sounds',
      targetTab: 'relaxation',
      Icon: Moon,
      animClass: 'companion-anim-sleep'
    },
    music: {
      badge: lang === 'ta' ? 'இசை உணர்வு 🎧' : 'Vibing to Music 🎧',
      line: lang === 'ta' ? 'அமைதி இசையில் மனம் லயிக்கிறது... ஆழமாக சுவாசியுங்கள் 🎵' : 'Floating with mindful sound waves... breathe softly 🎵',
      cta: lang === 'ta' ? 'தியான அறை' : 'Audio Zone',
      targetTab: 'relaxation',
      Icon: Music2,
      animClass: 'companion-anim-music'
    },
    yoga: {
      badge: lang === 'ta' ? 'யோகா பயன்முறை 🧘‍♀️' : 'Yoga Practice Mode 🧘‍♀️',
      line: lang === 'ta' ? 'முதலில் AI விளக்கம் பார்த்து, டைமர் செட் பண்ணி அசத்துங்க!' : 'Watch the pose guide first, then lock in your timer!',
      cta: lang === 'ta' ? 'நினைவூட்டல்' : 'Reminders',
      targetTab: 'reminders',
      Icon: Sparkles,
      animClass: 'companion-anim-yoga'
    }
  };

  const current = moodMeta[mood];
  const MoodIcon = current.Icon;

  return (
    <div className={`nithya-companion-pill-card ${current.animClass}`}>
      <div className="companion-avatar-3d-stage" aria-hidden="true">
        <div className="companion-halo-ring"></div>
        <img
          src="assets/images/pastel/nithya_3d_avatar.png"
          alt="Nithya AI Companion"
          className="companion-mascot-img"
        />
        {mood === 'music' && (
          <span className="companion-mood-float companion-float-music">🎧🎵</span>
        )}
        {mood === 'night' && (
          <span className="companion-mood-float companion-float-sleep">💤🌙</span>
        )}
        {mood === 'morning' && (
          <span className="companion-mood-float companion-float-sun">☀️✨</span>
        )}
        {mood === 'afternoon' && (
          <span className="companion-mood-float companion-float-active">⚡🪷</span>
        )}
        {mood === 'yoga' && (
          <span className="companion-mood-float companion-float-yoga">🪷✨</span>
        )}
      </div>

      <div className="companion-text-col min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="companion-mood-chip">
            <MoodIcon size={11} />
            <span>{current.badge}</span>
          </span>
          <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
            NITHYA AI Buddy
          </span>
        </div>
        <p className="companion-mood-line m-0 mt-1">{current.line}</p>
      </div>

      {onAction && (
        <button
          type="button"
          onClick={() => onAction(current.targetTab)}
          className="ya-btn ya-btn--soft text-xs font-bold px-3.5 py-2 rounded-full cursor-pointer shrink-0"
        >
          {current.cta} →
        </button>
      )}
    </div>
  );
}

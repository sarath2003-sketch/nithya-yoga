import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Trophy,
  Timer,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Flame,
  Shuffle,
  Lock
} from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';
import { getCurrentAccount } from '../utils/accounts';
import { getAccountIdentifier, loadUserScopedData, saveUserScopedData } from '../utils/userHistory';

const DAILY_QUESTS = [
  { id: 'q-surya', xp: 20, title: 'Morning Surya Namaskar (5 Rounds)', titleTa: 'காலை சூரிய நமஸ்காரம் (5 சுற்றுகள்)' },
  { id: 'q-breath', xp: 15, title: 'Anulom Vilom Pranayama (3 mins)', titleTa: 'அனுலோம விலோம பிராணாயாமம் (3 நிமிடம்)' },
  { id: 'q-water', xp: 10, title: 'Mindful Hydration & Posture Reset', titleTa: 'தண்ணீர் குடித்தல் & நேர் நிலை பயிற்சி' },
  { id: 'q-dhyana', xp: 25, title: 'Calm Twilight Meditation (5 mins)', titleTa: 'மாலை தியான அமைதி (5 நிமிடம்)' }
];

const QUICK_POSES = [
  { en: 'Vrikshasana (Tree Pose) — 60s Focus', ta: 'விருக்ஷாசனம் (மரம் நிலை) — 60 வினாடிகள்' },
  { en: 'Bhujangasana (Cobra Stretch) — Heart Opener', ta: 'புஜங்காசனம் — நெஞ்சு விரிவு பயிற்சி' },
  { en: 'Balasana (Child Rest Pose) — Stress Relief', ta: 'பாலாசனம் — மன அழுத்த நிவாரணம்' },
  { en: 'Trikonasana (Triangle) — Side Balance', ta: 'திரிகோணாசனம் — உடல் சமநிலை' },
  { en: 'Nadi Shodhana (Alternate Nostril Calm)', ta: 'நாடி சுத்தி மூச்சுப் பயிற்சி' }
];

const SOUND_TRACKS = [
  { id: 'om', label: 'Om Resonance', labelTa: 'ஓம் நாதம்', engine: 'om' },
  { id: 'rain', label: 'Gentle Rain', labelTa: 'மழை ஓசை', engine: 'rain' },
  { id: '432hz', label: '432Hz Healing', labelTa: '432Hz இசை', engine: '432hz' }
];

export default function WellnessStudioCard({ user, lang = 'en' }) {
  const activeAccount = user?.email || user?.username ? user : getCurrentAccount();
  const acctKey = getAccountIdentifier(activeAccount);
  const todayStr = new Date().toISOString().split('T')[0];

  const [progress, setProgress] = useState(() =>
    loadUserScopedData('nithya_wellness_progress', { date: todayStr, completed: [], xp: 40, streak: 3 }, activeAccount)
  );
  const [medDurationMin, setMedDurationMin] = useState(3);
  const [medSecondsLeft, setMedSecondsLeft] = useState(180);
  const [isMeditating, setIsMeditating] = useState(false);
  const [ambientTrack, setAmbientTrack] = useState('om');
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [spunPose, setSpunPose] = useState(QUICK_POSES[0]);
  const [dailyMood, setDailyMood] = useState(() =>
    loadUserScopedData('nithya_daily_mood', 'calm', activeAccount)
  );

  useEffect(() => {
    const saved = loadUserScopedData('nithya_wellness_progress', { date: todayStr, completed: [], xp: 40, streak: 3 }, activeAccount);
    if (saved.date !== todayStr) {
      const rolled = { ...saved, date: todayStr, completed: [] };
      setProgress(rolled);
      saveUserScopedData('nithya_wellness_progress', rolled, activeAccount);
    } else {
      setProgress(saved);
    }
  }, [acctKey, todayStr]);

  useEffect(() => {
    if (!isMeditating) return;
    const tick = setInterval(() => {
      setMedSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(tick);
          setIsMeditating(false);
          setIsMusicPlaying(false);
          audioEngine.stopAmbient();
          audioEngine.playSoftBell();
          setProgress(cur => {
            const next = { ...cur, xp: (cur.xp || 0) + 30 };
            saveUserScopedData('nithya_wellness_progress', next, activeAccount);
            return next;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [isMeditating, acctKey]);

  useEffect(() => () => {
    audioEngine.stopAmbient();
  }, []);

  const toggleQuest = (quest) => {
    setProgress(cur => {
      const done = Array.isArray(cur.completed) ? cur.completed : [];
      const alreadyDone = done.includes(quest.id);
      const nextCompleted = alreadyDone ? done.filter(id => id !== quest.id) : [...done, quest.id];
      const nextXp = Math.max(0, (cur.xp || 0) + (alreadyDone ? -quest.xp : quest.xp));
      const nextStreak = !alreadyDone && nextCompleted.length >= 2 && done.length < 2
        ? (cur.streak || 1) + 1
        : (cur.streak || 3);
      const updated = { date: todayStr, completed: nextCompleted, xp: nextXp, streak: nextStreak };
      saveUserScopedData('nithya_wellness_progress', updated, activeAccount);
      if (!alreadyDone) audioEngine.playGentleChime();
      return updated;
    });
  };

  const handleSelectDuration = (mins) => {
    setIsMeditating(false);
    setMedDurationMin(mins);
    setMedSecondsLeft(mins * 60);
  };

  const handleToggleMeditation = () => {
    if (isMeditating) {
      setIsMeditating(false);
      setIsMusicPlaying(false);
      audioEngine.stopAmbient();
    } else {
      if (medSecondsLeft <= 0) setMedSecondsLeft(medDurationMin * 60);
      setIsMeditating(true);
      setIsMusicPlaying(true);
      audioEngine.startAmbient(ambientTrack);
    }
  };

  const handleToggleAmbient = (trackId) => {
    setAmbientTrack(trackId);
    if (isMusicPlaying || isMeditating) {
      audioEngine.startAmbient(trackId);
    }
  };

  const handleSpinPose = () => {
    const idx = Math.floor(Math.random() * QUICK_POSES.length);
    setSpunPose(QUICK_POSES[idx]);
    audioEngine.playSoftBell();
  };

  const mm = String(Math.floor(medSecondsLeft / 60)).padStart(2, '0');
  const ss = String(medSecondsLeft % 60).padStart(2, '0');
  const completedCount = (progress.completed || []).length;
  const userScore = progress.xp || 0;

  const moodOptions = [
    { id: 'calm', icon: '😊', en: 'Calm', ta: 'அமைதி', tipEn: 'Try Padmasana + 432Hz Om resonance for 5 mins.', tipTa: 'பத்மாசனம் + 432Hz தியான இசை 5 நிமிடம்.' },
    { id: 'tired', icon: '🌙', en: 'Tired', ta: 'சோர்வு', tipEn: 'Try Bhujangasana gently + Deep 4-7-8 Breathing.', tipTa: 'மென்மையான புஜங்காசனம் + 4-7-8 மூச்சுப் பயிற்சி.' },
    { id: 'energized', icon: '⚡', en: 'Energized', ta: 'ஆற்றல்', tipEn: 'Try Warrior II or 5 Surya Namaskar rounds!', tipTa: 'வீரபத்ராசனம் II அல்லது 5 சூரிய நமஸ்காரம்!' },
    { id: 'stressed', icon: '💜', en: 'Stressed', ta: 'மன அழுத்தம்', tipEn: 'Try Child Rest Pose (Balasana) + Rain audio.', tipTa: 'பாலாசனம் + மழை ஓசை தியானம்.' }
  ];
  const activeMoodObj = moodOptions.find(m => m.id === dailyMood) || moodOptions[0];

  const handleSelectMood = (mId) => {
    setDailyMood(mId);
    saveUserScopedData('nithya_daily_mood', mId, activeAccount);
    audioEngine.playSoftBell();
  };

  return (
    <section className="dashboard-card wellness-studio-card">
      <div className="wellness-studio-header">
        <div>
          <h3 className="card-title-main" style={{ margin: 0, flexWrap: 'wrap' }}>
            <Sparkles size={18} style={{ color: '#A78BFA' }} />
            <span>{lang === 'ta' ? '✨ புதிய யோகா & பொழுதுபோக்கு அம்சங்கள்' : '✨ New Wellness & Entertainment Features'}</span>
            <span className="notes-private-badge">
              <Lock size={11} />
              <span>{activeAccount?.username ? `@${activeAccount.username}` : 'Private'}</span>
            </span>
          </h3>
          <p className="card-sub-motto" style={{ marginTop: '4px' }}>
            {lang === 'ta'
              ? 'தினசரி சவால்கள், பதக்கங்கள், வழிகாட்டப்பட்ட தியானம் & அமைதி இசை.'
              : 'Daily yoga challenges, achievement badges, guided meditation timer & ambient soundscapes.'}
          </p>
        </div>

        <div className="wellness-stats-badges">
          <span className="wellness-stat-pill is-streak">
            <Flame size={14} />
            <span>{progress.streak || 3} {lang === 'ta' ? 'நாள் தொடர்' : 'Day Streak'}</span>
          </span>
          <span className="wellness-stat-pill is-xp">
            <Trophy size={14} />
            <span>{userScore} XP</span>
          </span>
        </div>
      </div>

      <div className="wellness-studio-grid">
        {/* Column 1: Daily Yoga Quests & Badges */}
        <div className="wellness-panel-box">
          <div className="wellness-panel-head">
            <h4>{lang === 'ta' ? '🎯 இன்றைய யோகா சவால்கள்' : '🎯 Daily Yoga Challenges'}</h4>
            <span className="wellness-progress-chip">{completedCount}/{DAILY_QUESTS.length}</span>
          </div>

          <div className="wellness-quests-list">
            {DAILY_QUESTS.map(q => {
              const isDone = (progress.completed || []).includes(q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`wellness-quest-item ${isDone ? 'is-done' : ''}`}
                  onClick={() => toggleQuest(q)}
                >
                  <CheckCircle2 size={16} className="wellness-quest-check" />
                  <span className="wellness-quest-title">{lang === 'ta' ? q.titleTa : q.title}</span>
                  <span className="wellness-quest-xp">+{q.xp} XP</span>
                </button>
              );
            })}
          </div>

          <div className="wellness-badges-strip">
            <span className={`wellness-badge-pill ${completedCount >= 1 ? 'earned' : ''}`}>
              🌱 {lang === 'ta' ? 'தொடக்க யோகி' : 'Dawn Yogi'}
            </span>
            <span className={`wellness-badge-pill ${(progress.streak || 0) >= 3 ? 'earned' : ''}`}>
              🔥 {lang === 'ta' ? '3-நாள் சாதனையாளர்' : '3-Day Streak'}
            </span>
            <span className={`wellness-badge-pill ${userScore >= 80 ? 'earned' : ''}`}>
              🪷 {lang === 'ta' ? 'தியான ஒளி' : 'Mindful Lotus'}
            </span>
          </div>
        </div>

        {/* Column 2: Guided Meditation Timer & Calming Background Audio */}
        <div className="wellness-panel-box">
          <div className="wellness-panel-head">
            <h4>{lang === 'ta' ? '🧘 வழிகாட்டப்பட்ட தியானம் & இசை' : '🧘 Guided Meditation & Calm Audio'}</h4>
            <Timer size={15} style={{ color: '#A78BFA' }} />
          </div>

          <div className="wellness-med-durations">
            {[1, 3, 5].map(m => (
              <button
                key={m}
                type="button"
                className={`wellness-dur-pill ${medDurationMin === m ? 'active' : ''}`}
                onClick={() => handleSelectDuration(m)}
              >
                {m} {lang === 'ta' ? 'நிமி' : 'min'}
              </button>
            ))}
          </div>

          <div className="wellness-med-timer-face">{mm}:{ss}</div>

          <div className="wellness-sound-chips">
            {SOUND_TRACKS.map(track => (
              <button
                key={track.id}
                type="button"
                className={`wellness-sound-chip ${ambientTrack === track.id ? 'active' : ''}`}
                onClick={() => handleToggleAmbient(track.id)}
              >
                {isMusicPlaying && ambientTrack === track.id ? <Volume2 size={12} /> : <VolumeX size={12} />}
                <span>{lang === 'ta' ? track.labelTa : track.label}</span>
              </button>
            ))}
          </div>

          <div className="wellness-med-controls">
            <button type="button" className="ya-btn ya-btn--primary" style={{ flex: 1 }} onClick={handleToggleMeditation}>
              {isMeditating ? <Pause size={14} /> : <Play size={14} />}
              <span>{isMeditating ? (lang === 'ta' ? 'நிறுத்து' : 'Pause') : (lang === 'ta' ? 'தியானம் தொடங்கு' : 'Start Meditation')}</span>
            </button>
            <button
              type="button"
              className="ya-btn ya-btn--soft"
              onClick={() => {
                setIsMeditating(false);
                setIsMusicPlaying(false);
                audioEngine.stopAmbient();
                setMedSecondsLeft(medDurationMin * 60);
              }}
              aria-label="Reset meditation timer"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        {/* Column 3: Random Yoga Pose Spinner & Your Weekly Standing */}
        <div className="wellness-panel-box">
          <div className="wellness-panel-head">
            <h4>{lang === 'ta' ? '🎡 உடனடி யோகா ஆசனத் தேர்வு' : '🎡 Quick Pose & Focus Spinner'}</h4>
          </div>

          <div className="wellness-pose-display">
            <span>{lang === 'ta' ? spunPose.ta : spunPose.en}</span>
          </div>

          <button type="button" className="ya-btn ya-btn--soft" style={{ width: '100%' }} onClick={handleSpinPose}>
            <Shuffle size={14} />
            <span>{lang === 'ta' ? 'புதிய ஆசனம் சுழற்று' : 'Spin Next Pose'}</span>
          </button>

          <div className="wellness-leaderboard-mini">
            <div className="wellness-lb-title">
              🏆 {lang === 'ta' ? 'உங்கள் தனிப்பட்ட முன்னேற்றம்' : 'Your Personal Mindfulness Score'}
            </div>
            <div className="wellness-lb-row">
              <span>@{activeAccount?.username || 'you'}</span>
              <strong>{userScore} XP · {progress.streak || 3}🔥</strong>
            </div>
          </div>

          <div className="wellness-mood-box">
            <span className="wellness-mood-label">
              {lang === 'ta' ? '🌸 இன்றைய மனநிலை (Mood Check-In):' : '🌸 Today Mood & Recommendation:'}
            </span>
            <div className="wellness-mood-pills">
              {moodOptions.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectMood(m.id)}
                  className={`wellness-mood-pill ${dailyMood === m.id ? 'active' : ''}`}
                >
                  <span>{m.icon}</span>
                  <span>{lang === 'ta' ? m.ta : m.en}</span>
                </button>
              ))}
            </div>
            <p className="wellness-mood-tip">
              {lang === 'ta' ? activeMoodObj.tipTa : activeMoodObj.tipEn}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

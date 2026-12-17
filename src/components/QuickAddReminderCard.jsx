import React, { useState } from 'react';
import { Plus, Calendar, Clock, Volume2, VolumeX, Bell, Save, Upload, Check, AlertCircle, Music, Sparkles, Repeat, CalendarClock } from 'lucide-react';
import { ThreeDWater, ThreeDLotus, ThreeDMeal, ThreeDPhone, ThreeDHeart, ThreeDBell } from './ThreeDIcons';
import { audioEngine, BUILT_IN_SOUNDS } from '../utils/audioEngine';
import { requestSystemNotificationPermission, openExactAlarmPermissionSettings } from '../utils/notificationScheduler';

export default function QuickAddReminderCard({ onAddReminder, lang = 'en' }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Water');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('08:00');
  const [message, setMessage] = useState('');
  const [repeat, setRepeat] = useState('Daily');
  const [sound, setSound] = useState('Soft Bell');
  const [silentMode, setSilentMode] = useState(false);
  const [customAudioName, setCustomAudioName] = useState('');
  const [customAudioUrl, setCustomAudioUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // 3D Category presets
  const categoryPresets = [
    { id: 'Water', name: 'Water', nameTa: 'தண்ணீர்', Icon: ThreeDWater, defaultTitle: 'Drink Water', defaultTitleTa: 'தண்ணீர் குடிக்கவும்', defaultMsg: 'Drink water... Stay fresh! 💧', defaultMsgTa: 'தண்ணீர் குடியுங்கள்... புத்துணர்ச்சியுடன் இருங்கள்! 💧' },
    { id: 'Yoga', name: 'Yoga', nameTa: 'யோகா', Icon: ThreeDLotus, defaultTitle: 'Daily Yoga Practice', defaultTitleTa: 'தினசரி யோகா பயிற்சி', defaultMsg: "Keep going! You're doing great! 💜", defaultMsgTa: 'தொடர்ந்து செய்யுங்கள்! சிறப்பாக செய்கிறீர்கள்! 💜' },
    { id: 'Meal', name: 'Meal', nameTa: 'உணவு', Icon: ThreeDMeal, defaultTitle: 'Healthy Meal', defaultTitleTa: 'ஆரோக்கிய உணவு', defaultMsg: 'Healthy food = Happy you! 🥗', defaultMsgTa: 'ஆரோக்கிய உணவு = மகிழ்ச்சியான நீங்கள்! 🥗' },
    { id: 'Call', name: 'Call', nameTa: 'அழைப்பு', Icon: ThreeDPhone, defaultTitle: 'Call Loved Ones', defaultTitleTa: 'அன்புக்குரியவரை அழைக்கவும்', defaultMsg: "Don't forget to call your loved ones 📞", defaultMsgTa: 'அன்பானவர்களை அழைக்க மறக்காதீர்கள் 📞' },
    { id: 'Personal Care', name: 'Care', nameTa: 'சுயநலம்', Icon: ThreeDHeart, defaultTitle: 'Personal Care Time', defaultTitleTa: 'சுய பராமரிப்பு நேரம்', defaultMsg: 'Take care of yourself. You matter! 💕', defaultMsgTa: 'உங்களை கவனித்துக் கொள்ளுங்கள்! 💕' },
  ];

  // Quick Time Presets
  const timePresets = [
    { label: 'Morning', labelTa: 'காலை', val: '06:30' },
    { label: 'Noon', labelTa: 'மதியம்', val: '13:00' },
    { label: 'Evening', labelTa: 'மாலை', val: '18:00' },
    { label: 'Night', labelTa: 'இரவு', val: '21:00' },
  ];

  // Format 24-hr time input to clean 12-hr format
  const formatTime12h = (time24) => {
    if (!time24) return '08:00 AM';
    const [h, m] = time24.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hours12 = h % 12 || 12;
    return `${hours12.toString().padStart(2, '0')}:${(m || 0).toString().padStart(2, '0')} ${period}`;
  };

  const handleSelectCategory = (preset) => {
    setCategory(preset.id);
    setTitle(lang === 'ta' ? preset.defaultTitleTa : preset.defaultTitle);
    setMessage(lang === 'ta' ? preset.defaultMsgTa : preset.defaultMsg);
    setErrorMsg('');
  };

  const handleCustomAudioUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target.result;
        setCustomAudioUrl(dataUrl);
        setCustomAudioName(file.name);
        setSound(file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTestSound = () => {
    if (customAudioUrl) {
      audioEngine.playAudioFile(customAudioUrl);
    } else {
      audioEngine.playSoundByName(sound);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg(lang === 'ta' ? 'தயவுசெய்து நினைவூட்டல் தலைப்பை உள்ளிடவும்' : 'Please enter a reminder title');
      return;
    }

    setErrorMsg('');
    const formattedTime = formatTime12h(time);

    // Proactively request notification / alarm permissions on save so background alerts work immediately
    requestSystemNotificationPermission().catch(() => {});

    onAddReminder({
      id: `rem-${Date.now()}`,
      title: title.trim(),
      date: repeat === 'Once' ? date : new Date().toISOString().split('T')[0],
      time: formattedTime,
      rawTime: time,
      message: message.trim() || (lang === 'ta' ? "உடம்பையும் மனசையும் நல்லா கவனிச்சுக்கோங்க ❤️" : "Take care of your health & mind ❤️"),
      repeat,
      silent: silentMode,
      sound: silentMode ? 'Silent' : (customAudioName || sound),
      customAudioUrl: silentMode ? undefined : (customAudioUrl || undefined),
      category,
      enabled: true,
      completed: false,
      completedDate: ''
    });

    setTitle('');
    setMessage('');
    setCustomAudioUrl('');
    setCustomAudioName('');
  };

  return (
    <div className="dashboard-card quick-add-card">
      <div className="card-header-row flex items-center justify-between pb-2 border-b border-subtle">
        <h3 className="card-title-main flex items-center gap-2 m-0 text-base font-bold">
          <ThreeDBell size={22} />
          <span>{lang === 'ta' ? 'ஸ்மார்ட் நினைவூட்டல் சேர்க்க' : 'Quick Add Reminder'}</span>
        </h3>
        <span className="badge-3d-sub text-[11px] px-2 py-0.5 rounded-full bg-teal-subtle text-teal font-semibold">
          3D Smart
        </span>
      </div>

      <form onSubmit={handleSubmit} className="quick-add-form pt-3">
        {errorMsg && (
          <div className="reminder-error-banner text-xs text-red p-2 bg-red-subtle rounded-lg mb-3 flex items-center gap-1.5">
            <AlertCircle size={14} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 3D Category Badges Quick Picker */}
        <div className="form-group-item" style={{ marginBottom: '12px' }}>
          <label className="reminder-field-label">
            {lang === 'ta' ? 'வகை தேர்ந்தெடு (3D பிரிவுகள்)' : 'Quick Category Preset'}
          </label>
          <div className="reminder-category-grid">
            {categoryPresets.map((preset) => {
              const IconComp = preset.Icon;
              const isSelected = category === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`reminder-cat-chip ${isSelected ? 'active' : ''}`}
                  onClick={() => handleSelectCategory(preset)}
                  title={preset.name}
                >
                  <IconComp size={24} />
                  <span>{lang === 'ta' ? preset.nameTa : preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title input */}
        <div className="form-group-item" style={{ marginBottom: '12px' }}>
          <label className="reminder-field-label">
            {lang === 'ta' ? 'நினைவூட்டல் தலைப்பு' : 'Reminder Title'}
          </label>
          <input
            type="text"
            className="input-field-custom"
            style={{ width: '100%', boxSizing: 'border-box' }}
            placeholder={lang === 'ta' ? 'எ.கா. தண்ணீர் குடிக்கவும்' : 'e.g. Drink water / Morning Yoga'}
            value={title}
            onChange={(e) => { setTitle(e.target.value); setErrorMsg(''); }}
            required
          />
        </div>

        {/* Clear 2-Option Schedule Mode: Everyday vs One-Time */}
        <div className="form-group-item" style={{ marginBottom: '12px' }}>
          <label className="reminder-field-label">
            {lang === 'ta' ? 'அலாரம் முறை (ஒரு முறை அமைத்தால் போதும்)' : 'Schedule Type (Auto-Repeat)'}
          </label>
          <div className="reminder-mode-grid">
            <button
              type="button"
              onClick={() => setRepeat(repeat === 'Once' ? 'Daily' : repeat)}
              className={`reminder-mode-btn ${repeat !== 'Once' ? 'is-active-everyday' : ''}`}
            >
              <Repeat size={14} />
              <span>{lang === 'ta' ? 'தினமும் (Everyday)' : 'Everyday (Auto)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setRepeat('Once')}
              className={`reminder-mode-btn ${repeat === 'Once' ? 'is-active-onetime' : ''}`}
            >
              <CalendarClock size={14} />
              <span>{lang === 'ta' ? 'ஒரு முறை (One Time)' : 'One Time'}</span>
            </button>
          </div>
          {repeat !== 'Once' && (
            <div className="reminder-subfreq-row">
              {[
                { val: 'Daily', en: 'Every Day', ta: 'தினமும்' },
                { val: 'Weekdays', en: 'Mon–Fri', ta: 'வார நாட்கள்' },
                { val: 'Weekends', en: 'Sat–Sun', ta: 'வார இறுதி' },
                { val: 'Weekly', en: 'Weekly', ta: 'வாரந்தோறும்' }
              ].map(opt => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setRepeat(opt.val)}
                  className={`reminder-subfreq-chip ${repeat === opt.val ? 'active' : ''}`}
                >
                  {lang === 'ta' ? opt.ta : opt.en}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Time (and Date only when One Time or Weekly) */}
        <div className={`reminder-time-date-grid ${(repeat === 'Once' || repeat === 'Weekly') ? 'two-col' : ''}`}>
          {(repeat === 'Once' || repeat === 'Weekly') && (
            <div className="form-group-item">
              <label className="reminder-field-label">
                {lang === 'ta' ? 'தேதி' : 'Date'}
              </label>
              <input
                type="date"
                className="input-field-custom"
                style={{ width: '100%', boxSizing: 'border-box' }}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group-item">
            <label className="reminder-field-label">
              {lang === 'ta' ? 'அலாரம் நேரம்' : 'Alarm Time'}
            </label>
            <input
              type="time"
              className="input-field-custom"
              style={{ width: '100%', boxSizing: 'border-box' }}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Quick Time Presets Pills */}
        <div className="reminder-preset-chips">
          <span className="reminder-preset-label">{lang === 'ta' ? 'நேரம்:' : 'Presets:'}</span>
          {timePresets.map((tp) => (
            <button
              key={tp.val}
              type="button"
              className={`reminder-preset-chip ${time === tp.val ? 'active' : ''}`}
              onClick={() => setTime(tp.val)}
            >
              {lang === 'ta' ? `${tp.labelTa} (${tp.val})` : `${tp.label} (${tp.val})`}
            </button>
          ))}
        </div>

        {/* Caring Message */}
        <div className="form-group-item" style={{ marginBottom: '12px' }}>
          <label className="reminder-field-label">
            {lang === 'ta' ? 'அக்கறை வாசகம் (விருப்பத்தேர்வு)' : 'Care Message (Optional)'}
          </label>
          <input
            type="text"
            className="input-field-custom"
            style={{ width: '100%', boxSizing: 'border-box' }}
            placeholder={lang === 'ta' ? 'ஒரு அன்பான செய்தி...' : 'Write an encouraging reminder...'}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        {/* Alert Audio Mode: With Ringtone Sound OR Silent Notification Only */}
        <div className="form-group-item" style={{ marginBottom: '12px' }}>
          <label className="reminder-field-label">
            {lang === 'ta' ? 'அறிவிப்பு ஒலி விருப்பம்' : 'Notification Alert Mode'}
          </label>
          <div className="reminder-mode-grid">
            <button
              type="button"
              onClick={() => {
                setSilentMode(false);
                if (sound === 'Silent') setSound('Soft Bell');
              }}
              className={`reminder-mode-btn ${!silentMode ? 'is-active-everyday' : ''}`}
            >
              <Bell size={14} />
              <span>{lang === 'ta' ? 'ஒலியுடன் (Sound)' : 'With Sound'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSilentMode(true)}
              className={`reminder-mode-btn ${silentMode ? 'is-active-onetime' : ''}`}
            >
              <VolumeX size={14} />
              <span>{lang === 'ta' ? 'அமைதி (Silent Only)' : 'Silent (No Sound)'}</span>
            </button>
          </div>
        </div>

        {/* Chime Selection (shown when With Sound is selected) */}
        {!silentMode && (
        <div className="form-group-item" style={{ marginBottom: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label className="reminder-field-label" style={{ marginBottom: 0 }}>
              {lang === 'ta' ? 'அலாரம் ஒலி' : 'Alarm Chime'}
            </label>
            <button
              type="button"
              className="test-sound-link"
              onClick={handleTestSound}
              title="Preview Sound"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer', background: 'transparent', border: 'none' }}
            >
              <Volume2 size={13} />
              <span>{lang === 'ta' ? 'கேட்க' : 'Test'}</span>
            </button>
          </div>
          <select
            className="select-field-custom"
            style={{ width: '100%', boxSizing: 'border-box' }}
            value={customAudioName ? 'custom' : sound}
            onChange={(e) => {
              if (e.target.value !== 'custom') {
                setSound(e.target.value);
                setCustomAudioName('');
                setCustomAudioUrl('');
              }
            }}
          >
            {BUILT_IN_SOUNDS.map(s => (
              <option key={s.id} value={s.id}>
                {lang === 'ta' ? `${s.nameTa} (${s.name})` : s.name}
              </option>
            ))}
            {customAudioName && (
              <option value="custom">🎵 {customAudioName}</option>
            )}
          </select>
        </div>
        )}

        {/* Optional Custom Audio Upload */}
        {!silentMode && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', marginBottom: '12px' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <Upload size={13} />
            <span>{customAudioName ? `Selected: ${customAudioName}` : (lang === 'ta' ? 'சொந்த ஒலி பதிவேற்றுக (.mp3)' : 'Upload custom chime (.mp3/.wav)')}</span>
            <input
              type="file"
              accept="audio/*"
              style={{ display: 'none' }}
              onChange={handleCustomAudioUpload}
            />
          </label>
        </div>
        )}

        {/* Save Pill Button */}
        <button type="submit" className="btn-save-reminder-main reminder-save-cta">
          <Save size={16} />
          <span>{lang === 'ta' ? 'நினைவூட்டலை சேமிக்கவும்' : 'Save Reminder'}</span>
        </button>
      </form>
    </div>
  );
}

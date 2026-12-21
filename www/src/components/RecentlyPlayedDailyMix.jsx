import React, { useState, useEffect } from 'react';
import { Play, Pause, Volume2, ArrowRight, Sparkles, Music2 } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';
import { loadStorage, saveStorage, DEFAULT_PLAYLIST } from '../utils/storage';

export default function RecentlyPlayedDailyMix({ onSelectClass, showToast, lang = 'en' }) {
  const [playingId, setPlayingId] = useState(null);
  const [recentItems, setRecentItems] = useState(() => loadStorage('nithya_recently_played', []));

  useEffect(() => {
    const syncRecent = () => {
      setRecentItems(loadStorage('nithya_recently_played', []));
    };
    window.addEventListener('nithya:recent-updated', syncRecent);
    return () => window.removeEventListener('nithya:recent-updated', syncRecent);
  }, []);

  const recordRecentPlay = (item) => {
    try {
      const prev = loadStorage('nithya_recently_played', []);
      const filtered = Array.isArray(prev) ? prev.filter(x => x.id !== item.id) : [];
      const next = [{ ...item, playedAt: new Date().toISOString() }, ...filtered].slice(0, 5);
      saveStorage('nithya_recently_played', next);
      setRecentItems(next);
    } catch (_) {}
  };

  const handlePlayToggle = (item) => {
    if (playingId === item.id) {
      setPlayingId(null);
      audioEngine.stopAllAmbient();
      window.dispatchEvent(new CustomEvent('nithya:audio-state', { detail: { playing: false } }));
      if (showToast) {
        showToast(
          lang === 'ta' ? 'இடைநிறுத்தப்பட்டது' : 'Paused',
          lang === 'ta' && item.titleTa ? item.titleTa : item.title,
          'info'
        );
      }
    } else {
      setPlayingId(item.id);
      audioEngine.stopAllAmbient();
      audioEngine.playSoftBell();
      window.dispatchEvent(new CustomEvent('nithya:audio-state', { detail: { playing: true } }));
      recordRecentPlay(item);
      if (showToast) {
        showToast(
          lang === 'ta' ? 'இசை ஒலிக்கிறது 🎵' : 'Playing Track 🎵',
          `${lang === 'ta' && item.titleTa ? item.titleTa : item.title}${item.subtitle ? ` (${item.subtitle})` : ''}`,
          'success'
        );
      }
    }
  };

  const handlePlayDailyMix = () => {
    if (playingId === 'daily-mix') {
      setPlayingId(null);
      audioEngine.stopAllAmbient();
      window.dispatchEvent(new CustomEvent('nithya:audio-state', { detail: { playing: false } }));
    } else {
      setPlayingId('daily-mix');
      audioEngine.stopAllAmbient();
      audioEngine.startAmbient('om');
      window.dispatchEvent(new CustomEvent('nithya:audio-state', { detail: { playing: true } }));
      recordRecentPlay({
        id: 'daily-mix',
        title: 'Mindful Soundscape Mix',
        titleTa: 'அமைதி தியானக் கலவை',
        subtitle: 'Guided Breath & Om Resonance',
        subtitleTa: 'ஆழ்ந்த சுவாசம் & ஓம் அதிர்வு',
        thumbnail: 'assets/images/pastel/daily_mix_room_hd.jpg',
        tag: 'Meditation'
      });
      if (showToast) {
        showToast(
          lang === 'ta' ? 'தியான ஒலி தொடங்கியது 🎶' : 'Mindful Mix Started 🎶',
          lang === 'ta' ? 'அமைதியான சுவாசம் & தியான அதிர்வு' : 'Ambient Om Waves & Calm Focus',
          'success'
        );
      }
    }
  };

  return (
    <div className="recently-daily-mix-wrapper">
      <div className="recently-daily-grid">
        {/* Left Card: Real Recently Played List (Clean Slate until user plays) */}
        <div className="dashboard-card recent-played-card">
          <div className="recent-card-header">
            <div>
              <h4 className="recent-card-title">
                {lang === 'ta' ? 'சமீபத்தில் பயிற்சி செய்தவை' : 'Recently Played'}
              </h4>
              <span className="recent-card-sub">
                {recentItems.length > 0
                  ? (lang === 'ta' ? 'நீங்கள் கேட்ட அல்லது பயிற்சி செய்தவை' : 'Your actual recent sessions')
                  : (lang === 'ta' ? 'நீங்கள் தொடங்கும்போது இங்கே பதிவாகும்' : 'Records appear here once you start practicing')}
              </span>
            </div>
            <button 
              type="button" 
              className="btn-recent-see-all ya-ripple"
              onClick={() => onSelectClass && onSelectClass({ id: 'all-classes' })}
            >
              <span>{lang === 'ta' ? 'பயிற்சிகள்' : 'Explore'}</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {recentItems.length === 0 ? (
            <div className="p-5 rounded-2xl border border-dashed border-subtle bg-subtle/40 text-center flex flex-col items-center justify-center gap-2 my-2">
              <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <Music2 size={18} />
              </div>
              <p className="text-xs font-bold text-heading m-0">
                {lang === 'ta' ? 'இன்னும் எந்தப் பயிற்சியும் தொடங்கப்படவில்லை' : 'No activity recorded yet'}
              </p>
              <span className="text-[11px] text-muted max-w-xs leading-relaxed">
                {lang === 'ta'
                  ? 'நீங்கள் இசை அல்லது யோகா பயிற்சியைத் தொடங்கும்போது உங்கள் வரலாறு தானாக இங்கே சேமிக்கப்படும்.'
                  : 'Start a meditation mix or yoga session — only your genuine activity is tracked here.'}
              </span>
            </div>
          ) : (
            <div className="recent-played-items-list">
              {recentItems.map((item) => {
                const isPlaying = playingId === item.id;
                return (
                  <div 
                    key={item.id} 
                    className={`recent-item-row ${isPlaying ? 'recent-item-playing' : ''}`}
                    onClick={() => handlePlayToggle(item)}
                  >
                    <div className="recent-item-thumb-wrap">
                      <img 
                        src={item.thumbnail || 'assets/images/pastel/daily_mix_room_hd.jpg'} 
                        alt={item.title} 
                        className="recent-item-thumb-img" 
                      />
                      {isPlaying && (
                        <span className="recent-thumb-eq-indicator">
                          <span className="eq-bar eq-bar-1"></span>
                          <span className="eq-bar eq-bar-2"></span>
                          <span className="eq-bar eq-bar-3"></span>
                        </span>
                      )}
                    </div>

                    <div className="recent-item-info">
                      <h5 className="recent-item-name">
                        {lang === 'ta' && item.titleTa ? item.titleTa : item.title}
                      </h5>
                      <p className="recent-item-desc">
                        {lang === 'ta' && item.subtitleTa ? item.subtitleTa : item.subtitle}
                      </p>
                    </div>

                    <button 
                      type="button"
                      className={`btn-recent-play-circle ${isPlaying ? 'playing' : ''}`}
                      aria-label={`Play ${item.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlayToggle(item);
                      }}
                    >
                      {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Card: Mindful Soundscape Preview (No fake track counts) */}
        <div className="dashboard-card daily-mix-card">
          <div className="daily-mix-header">
            <div>
              <h4 className="daily-mix-title">
                {lang === 'ta' ? 'தியான ஒலிச் சூழல்' : 'Mindful Soundscape'}
              </h4>
              <span className="daily-mix-badge">
                <Sparkles size={12} className="sparkle-gold" />
                <span>{lang === 'ta' ? 'பயிற்சிக்குத் தயார்' : 'Ready when you start'}</span>
              </span>
            </div>
          </div>

          <div className="daily-mix-artwork-container" onClick={handlePlayDailyMix}>
            <img 
              src="assets/images/pastel/daily_mix_room_hd.jpg" 
              alt="Daily Mix Cozy Meditation Room" 
              className="daily-mix-cover-img" 
            />
            <div className="daily-mix-overlay-gradient"></div>

            <button 
              type="button"
              className={`btn-daily-mix-play-float ${playingId === 'daily-mix' ? 'playing' : ''}`}
              aria-label="Play Mindful Mix"
              onClick={(e) => {
                e.stopPropagation();
                handlePlayDailyMix();
              }}
            >
              {playingId === 'daily-mix' ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
            </button>

            <div className="daily-mix-bottom-meta">
              <span className="daily-mix-pill-tag">
                <Volume2 size={12} />
                <span>{lang === 'ta' ? `${DEFAULT_PLAYLIST.length} அமைதி ஒலிகள்` : `${DEFAULT_PLAYLIST.length} Ambient Tracks`}</span>
              </span>
              <h4 className="daily-mix-track-title">
                {lang === 'ta' ? 'அமைதியான சுவாசம் & ஓம் அதிர்வு' : 'Ambient Calm & Breath Flow'}
              </h4>
              <p className="daily-mix-track-desc">
                {lang === 'ta' 
                  ? 'தொடங்க தட்டவும் • தியானம் & யோகா'
                  : 'Tap play when ready • Meditation & Yoga'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

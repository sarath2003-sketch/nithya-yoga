import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, ArrowRight, Volume2, VolumeX, Sparkles, CheckCircle2 } from 'lucide-react';

const DEMO_DURATION_SEC = 16;

export default function AsanaDemoPlayer({ asana, lang = 'en', onProceedToTimer }) {
  const [elapsed, setElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const lastSpokenPhaseRef = useRef(-1);

  const phases = [
    {
      title: lang === 'ta' ? '1. அடிப்படை நிலை' : '1. Starting Alignment',
      cue: lang === 'ta'
        ? 'முதுகை நேராக வைத்து, ஆழமாக மூச்சை உள்ளிழுக்கவும்.'
        : 'Ground evenly, lengthen your spine, and take a calm breath.',
      zoomClass: 'demo-phase-setup'
    },
    {
      title: lang === 'ta' ? '2. ஆசனத்திற்குள் செல்லுதல்' : '2. Entering the Pose',
      cue: lang === 'ta'
        ? 'மெதுவாக கைகளையும் உடலையும் நிலைநிறுத்தி சமநிலைக்கு வாருங்கள்.'
        : 'Move gently into position without straining shoulders or joints.',
      zoomClass: 'demo-phase-enter'
    },
    {
      title: lang === 'ta' ? '3. முழு நிலை & சுவாசம்' : '3. Full Hold & Prana Breath',
      cue: lang === 'ta'
        ? 'நிலையைத் தக்கவைத்து 4 விநாடி உள்ளிழுத்து 4 விநாடி வெளிவிடவும்.'
        : 'Hold steadily with rhythmic 4s inhale and 4s exhale.',
      zoomClass: 'demo-phase-peak'
    },
    {
      title: lang === 'ta' ? '4. மெதுவான விடுவிப்பு' : '4. Mindful Release',
      cue: lang === 'ta'
        ? 'இப்போது மெதுவாக ஆரம்ப நிலைக்குத் திரும்புங்கள். டைமர் அமைக்கத் தயார்!'
        : 'Exhale gently back to rest. Ready to set your practice timer!',
      zoomClass: 'demo-phase-release'
    }
  ];

  const phaseIndex = Math.min(3, Math.floor(elapsed / 4));
  const currentPhase = phases[phaseIndex];
  const progressPct = Math.min(100, (elapsed / DEMO_DURATION_SEC) * 100);
  const demoCompleted = elapsed >= DEMO_DURATION_SEC;

  useEffect(() => {
    setElapsed(0);
    setIsPlaying(true);
    lastSpokenPhaseRef.current = -1;
  }, [asana?.id]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const id = setInterval(() => {
      setElapsed(prev => {
        if (prev + 1 >= DEMO_DURATION_SEC) {
          setIsPlaying(false);
          return DEMO_DURATION_SEC;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isPlaying]);

  useEffect(() => {
    if (voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window && lastSpokenPhaseRef.current !== phaseIndex) {
      lastSpokenPhaseRef.current = phaseIndex;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(currentPhase.cue);
        utter.lang = lang === 'ta' ? 'ta-IN' : 'en-US';
        utter.rate = 0.94;
        window.speechSynthesis.speak(utter);
      } catch (_) {}
    }
  }, [phaseIndex, voiceEnabled, lang, currentPhase.cue]);

  useEffect(() => {
    return () => {
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch (_) {}
    };
  }, []);

  const handleReplay = () => {
    lastSpokenPhaseRef.current = -1;
    setElapsed(0);
    setIsPlaying(true);
  };

  return (
    <div className="asana-demo-player-box">
      {/* Studio Video-Style Guided Pose Stage featuring Real Yoga Practitioner Visual + Dynamic Focus & Breath Aura */}
      <div className="asana-demo-cinema-stage">
        <div className="asana-demo-media-box">
          <img
            src={asana?.img || 'assets/images/poses/vrikshasana-tree.jpg'}
            alt={asana?.name || 'Yoga Demonstration'}
            className={`asana-demo-media-img asana-cinema-motion-img ${isPlaying ? 'is-animating' : ''} ${currentPhase.zoomClass}`}
          />

          {/* Subtle Breathing Halo Overlay during Hold Phase */}
          <div className={`asana-demo-breath-halo ${phaseIndex === 2 ? 'is-peak' : ''}`} aria-hidden="true" />

          {/* Bottom Readability Scrim */}
          <div className="asana-demo-scrim" aria-hidden="true" />

          {/* Top Live Demo Badges */}
          <div className="asana-demo-top-bar">
            <span className="asana-demo-live-badge">
              <span className={`asana-demo-pulse-dot ${isPlaying ? 'animate-ping' : ''}`}></span>
              <span>{lang === 'ta' ? 'AI பயிற்சி விளக்க வீடியோ' : 'AI Guided Studio Demo'}</span>
            </span>

            <span className="asana-demo-phase-badge">
              {currentPhase.title}
            </span>
          </div>

          {/* Bottom Live Coach Subtitles */}
          <div className="asana-demo-subtitles-wrap">
            <div className="asana-demo-subtitle-pill">
              {currentPhase.cue}
            </div>
          </div>
        </div>

        {/* Video Transport Controls & Step Timeline */}
        <div className="asana-demo-controls-bar">
          {/* 4-Step Interactive Phase Timeline */}
          <div className="asana-demo-timeline-grid">
            {phases.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setElapsed(idx * 4);
                  setIsPlaying(true);
                }}
                className={`asana-demo-timeline-seg ${
                  idx < phaseIndex || demoCompleted
                    ? 'is-done'
                    : idx === phaseIndex
                      ? 'is-active'
                      : ''
                }`}
                title={p.title}
                aria-label={p.title}
              />
            ))}
          </div>

          <div className="asana-demo-transport-row">
            <div className="asana-demo-transport-left">
              <button
                type="button"
                onClick={() => (demoCompleted ? handleReplay() : setIsPlaying(p => !p))}
                className="ya-btn ya-btn--soft asana-demo-btn"
              >
                {isPlaying ? <Pause size={12} /> : <Play size={12} />}
                <span>
                  {demoCompleted
                    ? (lang === 'ta' ? 'மீண்டும் பார்' : 'Replay')
                    : isPlaying
                      ? (lang === 'ta' ? 'நிறுத்து' : 'Pause')
                      : (lang === 'ta' ? 'தொடர்' : 'Play')}
                </span>
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="ya-btn ya-btn--soft asana-demo-icon-btn"
                title={lang === 'ta' ? 'மறுபடியும்' : 'Restart Demo'}
              >
                <RotateCcw size={12} />
              </button>

              <button
                type="button"
                onClick={() => setVoiceEnabled(v => !v)}
                className={`ya-btn ya-btn--soft asana-demo-btn ${voiceEnabled ? 'text-primary' : 'text-muted'}`}
                title={lang === 'ta' ? 'குரல் வழிகாட்டி' : 'Toggle Voice Coach'}
              >
                {voiceEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
                <span>{lang === 'ta' ? 'குரல்' : 'Voice'}</span>
              </button>
            </div>

            <span className="asana-demo-timecode">
              00:{String(elapsed).padStart(2, '0')} / 00:{DEMO_DURATION_SEC}
            </span>
          </div>
        </div>
      </div>

      {/* Primary Action: Step 1 -> Step 2 (Set Practice Timer) */}
      <button
        type="button"
        onClick={onProceedToTimer}
        className="ya-btn ya-btn--primary asana-demo-next-cta"
      >
        {demoCompleted && <CheckCircle2 size={15} />}
        <span>
          {demoCompleted
            ? (lang === 'ta' ? 'விளக்கம் முடிந்தது — டைமர் அமைத்துப் பயிற்சி செய்' : 'Demo Complete — Set Timer & Practice')
            : (lang === 'ta' ? 'அடுத்து: டைமர் அமைத்து யோகா செய்' : 'Next: Set Practice Timer')}
        </span>
        <ArrowRight size={15} />
      </button>
    </div>
  );
}

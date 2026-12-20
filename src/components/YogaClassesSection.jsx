import React, { useState, useEffect } from 'react';
import { Clock, User, ChevronRight, Sparkles, Compass, Play, Pause, RotateCcw, X, Video, Heart } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';
import CardSplitAccordion from './CardSplitAccordion';
import { getCurrentAccount } from '../utils/accounts';
import { loadUserScopedData, saveUserScopedData } from '../utils/userHistory';

export default function YogaClassesSection({ onSelectClass, onShowAll, lang = 'en' }) {
  const [activeTab, setActiveTab] = useState('classes'); // 'classes' | 'asanas'
  const [activeFilter, setActiveFilter] = useState('All');

  const classesList = [
    {
      id: 'cls-1',
      title: 'Hatha Yoga',
      titleTa: 'ஹத யோகா',
      duration: '60 min',
      level: 'Beginner',
      levelTa: 'தொடக்கநிலை',
      instructor: 'NITHYA Master',
      instructorTa: 'நித்யா மாஸ்டர்',
      desc: 'Build flexibility, alignment and deep breathing balance.',
      descTa: 'நெகிழ்வுத்தன்மையையும் சமநிலையையும் உருவாக்குங்கள்.',
      img: 'assets/images/class-thumb.jpg'
    },
    {
      id: 'cls-2',
      title: 'Vinyasa Flow',
      titleTa: 'வின்யாசா ஃப்ளோ',
      duration: '60 min',
      level: 'Intermediate',
      levelTa: 'இடைநிலை',
      instructor: 'NITHYA Master',
      instructorTa: 'நித்யா மாஸ்டர்',
      desc: 'Dynamic breath-to-movement sequences for stamina.',
      descTa: 'வலிமையையும் சகிப்புத்தன்மையையும் மேம்படுத்துங்கள்.',
      img: 'assets/yoga-poses/vinyasa-flow.jpg'
    },
    {
      id: 'cls-3',
      title: 'Power Yoga',
      titleTa: 'பவர் யோகா',
      duration: '75 min',
      level: 'Advanced',
      levelTa: 'முதிர்ந்த நிலை',
      instructor: 'NITHYA Master',
      instructorTa: 'நித்யா மாஸ்டர்',
      desc: 'High energy core activation and cardiovascular heat.',
      descTa: 'ஆற்றலையும் கவனத்தையும் அதிகரியுங்கள்.',
      img: 'assets/yoga-poses/power-yoga.jpg'
    },
    {
      id: 'cls-4',
      title: 'Yin Yoga',
      titleTa: 'யின் யோகா',
      duration: '50 min',
      level: 'All Levels',
      levelTa: 'அனைத்து நிலைகளும்',
      instructor: 'NITHYA Master',
      instructorTa: 'நித்யா மாஸ்டர்',
      desc: 'Deep restorative fascia relaxation and meditative stillness.',
      descTa: 'ஆழ்ந்த ஓய்வும் நெகிழ்வுத்தன்மையும்.',
      img: 'assets/yoga-poses/yin-yoga.jpg'
    }
  ];

  // Essential Daily Asanas with Authentic Real-World Yoga Pose Photography & Chakra Focus
  const dailyAsanas = [
    {
      id: 'as-mermaid',
      name: 'Kapotasana (Backbend)',
      nameTa: 'கபோதாசனம் (முதுகு வளைவு)',
      sanskrit: 'कपोतासन • Heart & Sacral Flow',
      chakra: 'Anahata • Heart & Sacral 💚',
      chakraTa: 'அனாகத இதய சக்கரம் 💚',
      duration: '8 min',
      img: 'assets/yoga-poses/mermaid-pose.jpg',
      benefit: 'Graceful hip flexor release, spinal backbend & heart opening',
      benefitTa: 'ஆழ்ந்த இடுப்பு நெகிழ்வு மற்றும் நெஞ்சு விரிவு',
      bgGrad: 'linear-gradient(135deg, rgba(236,72,153,0.12), rgba(168,85,247,0.12))'
    },
    {
      id: 'as-1',
      name: 'Vrikshasana (Tree Pose)',
      nameTa: 'விருக்ஷாசனம் (மரம் போன்ற நிலை)',
      sanskrit: 'वृक्षासन • Muladhara Flow',
      chakra: 'Muladhara • Root Chakra 🔴',
      chakraTa: 'மூலாதார சக்கரம் 🔴',
      duration: '5 min',
      img: 'assets/yoga-poses/tree-pose.jpg',
      benefit: 'Rooted earth stability, balance & nervous system focus',
      benefitTa: 'நிலைத்தன்மை மற்றும் நரம்பு மண்டல அமைதி',
      bgGrad: 'linear-gradient(135deg, rgba(239,68,68,0.12), rgba(249,115,22,0.12))'
    },
    {
      id: 'as-2',
      name: 'Bhujangasana (Cobra Pose)',
      nameTa: 'புஜங்காசனம் (நாக நிலை)',
      sanskrit: 'भुजङ्गासन • Anahata Flow',
      chakra: 'Anahata • Heart Chakra 💚',
      chakraTa: 'அனாகத சக்கரம் (இதயம்) 💚',
      duration: '7 min',
      img: 'assets/yoga-poses/cobra-pose.jpg',
      benefit: 'Spinal mobility, chest expansion & heart opening',
      benefitTa: 'முதுகெலும்பு வளைவு மற்றும் நெஞ்சு விரிவு',
      bgGrad: 'linear-gradient(135deg, rgba(34,197,94,0.12), rgba(16,185,129,0.12))'
    },
    {
      id: 'as-3',
      name: 'Adho Mukha Svanasana (Downward Dog)',
      nameTa: 'அதோ முக ஸ்வானாசனம்',
      sanskrit: 'अधोमुखश्वानासन • Manipura Flow',
      chakra: 'Manipura • Solar Plexus 🟡',
      chakraTa: 'மணிபூரக சக்கரம் (வயிறு) 🟡',
      duration: '6 min',
      img: 'assets/yoga-poses/downward-dog.jpg',
      benefit: 'Total hamstring lengthen, circulation & mental clarity',
      benefitTa: 'இரத்த ஓட்டம் மற்றும் மனத் தெளிவு',
      bgGrad: 'linear-gradient(135deg, rgba(234,179,8,0.12), rgba(245,158,11,0.12))'
    },
    {
      id: 'as-4',
      name: 'Virabhadrasana II (Warrior 2)',
      nameTa: 'வீரபத்ராசனம் 2',
      sanskrit: 'वीरभद्रासन • Svadhisthana',
      chakra: 'Svadhisthana • Sacral Chakra 🟠',
      chakraTa: 'சுவாதிஷ்டான சக்கரம் 🟠',
      duration: '8 min',
      img: 'assets/yoga-poses/warrior-2.jpg',
      benefit: 'Hip opening, courage, inner warrior endurance',
      benefitTa: 'உடல் வலிமை மற்றும் தன்னம்பிக்கை',
      bgGrad: 'linear-gradient(135deg, rgba(249,115,22,0.12), rgba(239,68,68,0.12))'
    },
    {
      id: 'as-5',
      name: 'Padmasana (Lotus Pose)',
      nameTa: 'பத்மாசனம் (தாமரை நிலை)',
      sanskrit: 'पद्मासन • Sahasrara Crown',
      chakra: 'Sahasrara • Crown Chakra 🟣',
      chakraTa: 'சஹஸ்ரார சக்கரம் (ஆன்மீகம்) 🟣',
      duration: '10 min',
      img: 'assets/yoga-poses/lotus-pose.jpg',
      benefit: 'Deep meditative Dhyana, kundalini breath alignment',
      benefitTa: 'ஆழ்ந்த தியானம் மற்றும் பிராணாயாம ஒருமைப்பாடு',
      bgGrad: 'linear-gradient(135deg, rgba(168,85,247,0.12), rgba(139,92,246,0.12))'
    }
  ];

  const filterTabs = ['All', 'Beginner', 'Intermediate', 'Advanced'];

  const filtered = classesList.filter(c => {
    if (activeFilter === 'All') return true;
    return c.level.toLowerCase() === activeFilter.toLowerCase();
  });

  const [activeAsanaModal, setActiveAsanaModal] = useState(null);
  const [activeClassModal, setActiveClassModal] = useState(null);
  const [showAllModal, setShowAllModal] = useState(false);
  const [asanaTimer, setAsanaTimer] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Favorite Asanas Toggle State Scoped Per Signed-In Account
  const [favoriteAsanas, setFavoriteAsanas] = useState(() => {
    const saved = loadUserScopedData('nithya_favorite_asanas', null, getCurrentAccount());
    return Array.isArray(saved) ? saved : ['as-mermaid', 'as-1'];
  });

  const toggleFavoriteAsana = (e, id) => {
    e.stopPropagation();
    setFavoriteAsanas(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      saveUserScopedData('nithya_favorite_asanas', next, getCurrentAccount());
      return next;
    });
  };

  useEffect(() => {
    let interval = null;
    if (isTimerRunning && asanaTimer > 0) {
      interval = setInterval(() => {
        setAsanaTimer(prev => prev - 1);
      }, 1000);
    } else if (asanaTimer === 0 && isTimerRunning) {
      audioEngine.playTempleBell();
      setIsTimerRunning(false);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, asanaTimer]);

  const handlePracticeAsana = (asana) => {
    setActiveAsanaModal(asana);
    setAsanaTimer(60);
    setIsTimerRunning(true);
  };

  const handleViewAllClick = () => {
    setShowAllModal(true);
  };

  return (
    <div className="dashboard-card yoga-classes-card">
      <div className="yoga-card-header-row">
        <h3 className="yoga-card-title-main">
          <span className="yoga-header-lotus-wrap">
            <img src="assets/images/yoga-lotus-emblem.png" alt="Yoga Padmasana" className="yoga-header-emblem-img" />
          </span>
          <span>{lang === 'ta' ? 'யோகா & ஆசன வழிகாட்டி' : 'Yoga Classes & Asanas'}</span>
        </h3>
        <button
          type="button"
          className="yoga-view-all-btn"
          onClick={handleViewAllClick}
        >
          {lang === 'ta' ? 'அனைத்தும் பார்க்க →' : 'View All →'}
        </button>
      </div>

      {/* Segmented Switch: Classes vs Daily Asanas vs Interactive Split Syllabus */}
      <div className="yoga-tabs-bar" role="tablist">
        <button
          type="button"
          className={`yoga-tab-pill ${activeTab === 'classes' ? 'active' : ''}`}
          onClick={() => setActiveTab('classes')}
        >
          {lang === 'ta' ? '🧘 யோகா வகுப்புகள்' : '🧘 Yoga Classes (4)'}
        </button>
        <button
          type="button"
          className={`yoga-tab-pill ${activeTab === 'asanas' ? 'active' : ''}`}
          onClick={() => setActiveTab('asanas')}
        >
          {lang === 'ta' ? '🪷 சக்கர ஆசனங்கள் (6)' : '🪷 Daily Asanas (6)'}
        </button>
        <button
          type="button"
          className={`yoga-tab-pill ${activeTab === 'syllabus' ? 'active' : ''}`}
          onClick={() => setActiveTab('syllabus')}
        >
          {lang === 'ta' ? '✨ ஸ்பிளிட் சிலபஸ்' : '✨ Split Syllabus'}
        </button>
      </div>

      {/* VIEW A: Standard Yoga Classes */}
      {activeTab === 'classes' && (
        <>
          {/* Filter Tabs */}
          <div className="pill-filters-row">
            {filterTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`filter-pill-btn ${activeFilter === tab ? 'active' : ''}`}
                onClick={() => setActiveFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Class Items Stack */}
          <div className="classes-items-stack">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="class-row-item ya-ripple"
                onClick={() => setActiveClassModal(item)}
                title={lang === 'ta' ? 'பாடத்திட்டம் & நேரலை விவரங்களைக் காண' : 'View Curriculum & Class Details'}
              >
                <div className="class-thumb-wrap asana-thumb-wrap">
                  <img src={item.img} alt={item.title} className="asana-thumb-img" />
                </div>

                <div className="class-meta-center">
                  <h4 className="class-item-title">
                    {lang === 'ta' && item.titleTa ? item.titleTa : item.title}
                  </h4>
                  <div className="class-item-tags">
                    <span className="tag-meta">
                      <Clock size={11} />
                      <span>{item.duration}</span>
                    </span>
                    <span className="bullet-sep">•</span>
                    <span className="tag-meta">
                      <User size={11} />
                      <span>{lang === 'ta' && item.levelTa ? item.levelTa : item.level}</span>
                    </span>
                    <span className="bullet-sep">•</span>
                    <span className="tag-meta">{lang === 'ta' && item.instructorTa ? item.instructorTa : item.instructor}</span>
                  </div>
                  <p className="class-item-desc">
                    {lang === 'ta' && item.descTa ? item.descTa : item.desc}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn-curriculum-action"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveClassModal(item);
                  }}
                >
                  <span>{lang === 'ta' ? 'பாடத்திட்டம்' : 'Curriculum'}</span>
                  <ChevronRight size={12} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* VIEW B: Essential Daily Asanas with Uniform Crisp Thumbnail Container & Heart Toggle */}
      {activeTab === 'asanas' && (
        <div className="daily-asanas-stack">
          {dailyAsanas.map((as) => {
            const isFav = favoriteAsanas.includes(as.id);
            return (
              <div
                key={as.id}
                className="asana-card-item"
                style={{ background: as.bgGrad }}
                onClick={() => handlePracticeAsana(as)}
              >
                {/* 1. Left: Fixed Square Thumbnail Container (fixes stretched/skewed SVGs) */}
                <div className="asana-thumb-wrap">
                  <img
                    src={as.img || 'assets/images/class-thumb.jpg'}
                    alt={as.name}
                    className="asana-thumb-img"
                  />
                </div>

                {/* 2. Middle: Pose Name, Sanskrit Transliteration, Chakra & Duration */}
                <div className="asana-info-left">
                  <h5 className="asana-card-title">
                    {lang === 'ta' ? as.nameTa : as.name}
                  </h5>
                  <div className="asana-sanskrit-line">
                    {as.sanskrit}
                  </div>
                  <div className="asana-meta-row">
                    <span className="asana-chakra-text">
                      {lang === 'ta' ? as.chakraTa : as.chakra}
                    </span>
                    <span>•</span>
                    <span className="asana-duration-pill">
                      ⏱️ {as.duration}
                    </span>
                  </div>
                </div>

                {/* 3. Right: Heart Favorite Toggle & Practice Button */}
                <div className="asana-action-right" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className={`asana-fav-btn ${isFav ? 'is-fav' : ''}`}
                    onClick={(e) => toggleFavoriteAsana(e, as.id)}
                    title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <Heart size={15} fill={isFav ? 'currentColor' : 'none'} strokeWidth={isFav ? 2.5 : 2} />
                  </button>
                  <button
                    type="button"
                    className="btn-practice-asana"
                    onClick={() => handlePracticeAsana(as)}
                  >
                    <Sparkles size={12} />
                    <span>{lang === 'ta' ? 'பயிற்சி' : 'Practice'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW C: Watermelon Card Split Accordion Syllabus */}
      {activeTab === 'syllabus' && (
        <div className="py-2 animate-fadeIn" style={{ padding: '8px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', padding: '0 4px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-heading, #1e1b4b)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={14} className="text-primary" />
              <span>{lang === 'ta' ? 'அதிநவீன ஸ்பிளிட் அக்கார்டியன் பாடத்திட்டம்' : 'Interactive Split-Radius Syllabus'}</span>
            </span>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted, #94a3b8)', background: 'var(--bg-subtle, #f1f5f9)', padding: '2px 8px', borderRadius: '12px' }}>
              Watermelon UI
            </span>
          </div>
          <CardSplitAccordion />
        </div>
      )}

      {/* MODAL 0: INTERACTIVE CLASS CURRICULUM & PRACTICE MODAL */}
      {activeClassModal && (
        <div className="yoga-modal-overlay" onClick={() => setActiveClassModal(null)}>
          <div className="yoga-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setActiveClassModal(null)}
              className="yoga-modal-close-btn"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="yoga-modal-head">
              <div className="yoga-modal-photo-badge">
                <img
                  src={activeClassModal.img || 'assets/images/class-thumb.jpg'}
                  alt={activeClassModal.title}
                  className="yoga-modal-photo-img"
                />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <h3 className="yoga-modal-title">
                  {lang === 'ta' && activeClassModal.titleTa ? activeClassModal.titleTa : activeClassModal.title}
                </h3>
                <span className="yoga-modal-subtitle">
                  {activeClassModal.duration} • {lang === 'ta' && activeClassModal.levelTa ? activeClassModal.levelTa : activeClassModal.level} • {lang === 'ta' && activeClassModal.instructorTa ? activeClassModal.instructorTa : activeClassModal.instructor}
                </span>
              </div>
            </div>

            <p className="yoga-modal-desc">
              {lang === 'ta' && activeClassModal.descTa ? activeClassModal.descTa : activeClassModal.desc}
            </p>

            <div className="yoga-modal-outline-box">
              <span className="yoga-modal-outline-title">
                <Sparkles size={13} />
                <span>{lang === 'ta' ? 'வகுப்பு பாடத்திட்டம் (Curriculum Outline):' : 'Class Curriculum Outline:'}</span>
              </span>
              <ul className="yoga-modal-outline-list">
                <li><strong>1.</strong> {lang === 'ta' ? 'சூரிய நமஸ்காரம் & மூட்டு தளர்வுப் பயிற்சிகள்' : 'Surya Namaskar & Gentle Joint Mobility Warmup'}</li>
                <li><strong>2.</strong> {lang === 'ta' ? 'ஆசன நிலைகள் & உடல் சமநிலை பயிற்சிகள்' : 'Core Asana Series & Balance Alignment'}</li>
                <li><strong>3.</strong> {lang === 'ta' ? 'பிராணாயாமம் & நாடி சுத்தி மூச்சுப் பயிற்சி' : 'Pranayama & Nadi Shodhana Breathing Flow'}</li>
                <li><strong>4.</strong> {lang === 'ta' ? 'சாந்தி ஆசனம் & ஆழ்ந்த தியான அமைதி' : 'Savasana Restorative Meditation & Stillness'}</li>
              </ul>
            </div>

            <div className="yoga-modal-actions">
              {Boolean(typeof localStorage !== 'undefined' && localStorage.getItem('nithya_admin_token')) ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = activeClassModal;
                    setActiveClassModal(null);
                    if (onSelectClass) onSelectClass(target);
                  }}
                  className="ya-btn ya-btn--primary"
                  style={{ flex: 1 }}
                >
                  <Video size={14} />
                  <span>{lang === 'ta' ? 'பயிற்றுநர் ஸ்டுடியோவில் தொடங்கவும்' : 'Launch Studio as Instructor'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const target = activeClassModal;
                    setActiveClassModal(null);
                    handlePracticeAsana({
                      id: target?.id || 'as-custom',
                      name: target?.title || 'Yoga Practice',
                      nameTa: target?.titleTa || 'யோகா பயிற்சி',
                      sanskrit: 'योग साधना',
                      chakra: 'Anahata • Heart Chakra 💚',
                      chakraTa: 'அனாகத சக்கரம் 💚',
                      duration: target?.duration || '10 min',
                      benefit: target?.desc || 'Mindful flexibility and posture alignment',
                      benefitTa: target?.descTa || 'ஆழ்ந்த உடற்பயிற்சி மற்றும் அமைதி',
                      bgGrad: 'linear-gradient(135deg, rgba(168,85,247,0.1), rgba(139,92,246,0.1))'
                    });
                  }}
                  className="ya-btn ya-btn--primary"
                  style={{ flex: 1 }}
                >
                  <Sparkles size={14} />
                  <span>{lang === 'ta' ? 'ஆசனப் பயிற்சியைத் தொடங்கு 🪷' : 'Start Asana Practice 🪷'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveClassModal(null)}
                className="ya-btn ya-btn--soft"
              >
                {lang === 'ta' ? 'மூடு' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: INTERACTIVE ASANA PRACTICE GUIDE */}
      {activeAsanaModal && (
        <div className="yoga-modal-overlay" onClick={() => { setActiveAsanaModal(null); setIsTimerRunning(false); }}>
          <div className="yoga-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => {
                setActiveAsanaModal(null);
                setIsTimerRunning(false);
              }}
              className="yoga-modal-close-btn"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="yoga-asana-modal-head">
              <span className="yoga-chakra-pill">
                {lang === 'ta' ? activeAsanaModal.chakraTa : activeAsanaModal.chakra}
              </span>
              <h3 className="yoga-modal-title">
                {lang === 'ta' ? activeAsanaModal.nameTa : activeAsanaModal.name}
              </h3>
              <p className="yoga-modal-subtitle">
                {activeAsanaModal.sanskrit} • {activeAsanaModal.duration}
              </p>
            </div>

            {activeAsanaModal.img && (
              <div className="asana-modal-photo-banner">
                <img
                  src={activeAsanaModal.img}
                  alt={activeAsanaModal.name}
                  className="asana-modal-photo-img"
                />
              </div>
            )}

            <div className="yoga-modal-outline-box">
              <p style={{ margin: 0, fontSize: '12.5px', lineHeight: 1.5 }}>
                ✨ <strong>{lang === 'ta' ? 'நன்மைகள்:' : 'Benefits:'}</strong>{' '}
                {lang === 'ta' ? activeAsanaModal.benefitTa : activeAsanaModal.benefit}
              </p>
              <div className="yoga-breath-cue-row">
                <span>🌬️ {lang === 'ta' ? 'சுவாச முறை:' : 'Breath Alignment:'}</span>
                <strong>
                  {lang === 'ta' ? '4s உள்ளிழு • 4s நிலை • 4s வெளிவிடு' : '4s Inhale • 4s Hold • 4s Exhale'}
                </strong>
              </div>
            </div>

            <div className="yoga-asana-timer-box">
              <span className="yoga-asana-timer-label">
                {lang === 'ta' ? 'பயிற்சி டைமர்' : 'Posture Hold Timer'}
              </span>
              <div className="yoga-asana-timer-value">
                {String(Math.floor(asanaTimer / 60)).padStart(2, '0')}:{String(asanaTimer % 60).padStart(2, '0')}
              </div>

              <div className="yoga-modal-actions" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => setIsTimerRunning(!isTimerRunning)}
                  className="ya-btn ya-btn--primary"
                >
                  {isTimerRunning ? <Pause size={13} /> : <Play size={13} />}
                  <span>{isTimerRunning ? (lang === 'ta' ? 'நிறுத்து' : 'Pause') : (lang === 'ta' ? 'துவங்கு' : 'Start')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAsanaTimer(60);
                    setIsTimerRunning(false);
                  }}
                  className="ya-btn ya-btn--soft"
                  title="Reset Timer"
                >
                  <RotateCcw size={13} />
                  <span>{lang === 'ta' ? 'மீட்டமை' : 'Reset'}</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const targetClass = classesList[0];
                setActiveAsanaModal(null);
                setIsTimerRunning(false);
                if (onSelectClass) onSelectClass(targetClass);
              }}
              className="ya-btn ya-btn--primary"
              style={{ width: '100%' }}
            >
              <Video size={14} />
              <span>{lang === 'ta' ? 'நேரலை வகுப்பறையில் இணையவும்' : 'Join Full Live Yoga Studio'}</span>
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: ALL LESSONS & CLASSES OVERVIEW */}
      {showAllModal && (
        <div className="yoga-modal-overlay" onClick={() => setShowAllModal(false)}>
          <div className="yoga-modal-card yoga-modal-card--wide" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setShowAllModal(false)}
              className="yoga-modal-close-btn"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="yoga-modal-head">
              <div className="yoga-header-lotus-wrap">
                <img src="assets/images/yoga-lotus-emblem.png" alt="Yoga Padmasana" className="yoga-header-emblem-img" />
              </div>
              <div>
                <h3 className="yoga-modal-title">
                  {lang === 'ta' ? 'அனைத்து யோகா பாடங்கள் & வழிகாட்டி' : 'All Yoga Lessons & Full Curriculum'}
                </h3>
                <p className="yoga-modal-subtitle" style={{ margin: 0 }}>
                  {lang === 'ta' ? 'தொடக்க நிலை முதல் முதிர்ந்த நிலை வரையிலான பயிற்சிகள்' : 'Explore beginner to advanced sessions with certified yoga instructors.'}
                </p>
              </div>
            </div>

            <div className="yoga-all-grid">
              {classesList.map(c => (
                <div key={c.id} className="yoga-all-grid-card">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <h4 style={{ margin: 0, fontSize: '13.5px', fontWeight: 700 }}>{lang === 'ta' && c.titleTa ? c.titleTa : c.title}</h4>
                      <span className="yoga-chakra-pill">{c.duration}</span>
                    </div>
                    <p style={{ margin: '6px 0', fontSize: '12px', color: 'var(--text-muted)' }}>{lang === 'ta' && c.descTa ? c.descTa : c.desc}</p>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '10px' }}>
                      <strong>{lang === 'ta' ? 'பயிற்றுநர்:' : 'Instructor:'}</strong> {lang === 'ta' && c.instructorTa ? c.instructorTa : c.instructor} • {lang === 'ta' && c.levelTa ? c.levelTa : c.level}
                    </div>
                  </div>

                  {Boolean(typeof localStorage !== 'undefined' && localStorage.getItem('nithya_admin_token')) ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllModal(false);
                        if (onSelectClass) onSelectClass(c);
                      }}
                      className="ya-btn ya-btn--primary"
                      style={{ width: '100%' }}
                    >
                      <Video size={13} />
                      <span>{lang === 'ta' ? 'நேரலை ஸ்டுடியோ' : 'Live Studio'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllModal(false);
                        setActiveClassModal(c);
                      }}
                      className="ya-btn ya-btn--primary"
                      style={{ width: '100%' }}
                    >
                      <Sparkles size={13} />
                      <span>{lang === 'ta' ? 'பாடத்திட்டம் & ஆசனங்கள்' : 'View Syllabus & Poses'}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="yoga-modal-actions" style={{ justifyContent: 'flex-end', marginTop: '12px' }}>
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="ya-btn ya-btn--soft"
              >
                {lang === 'ta' ? 'மூடு' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

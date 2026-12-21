import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import {
  Clock,
  User,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  X,
  Video,
  CheckCircle2,
  BookOpen,
  Timer,
  Flame
} from 'lucide-react';
import { ThreeDLotus } from './ThreeDIcons';
import { audioEngine } from '../utils/audioEngine';
import CardSplitAccordion from './CardSplitAccordion';
import AsanaDemoPlayer from './AsanaDemoPlayer';
import { loadStorage, saveStorage } from '../utils/storage';

export default function YogaClassesSection({ onSelectClass, onCompletePractice, onShowAll, lang = 'en' }) {
  const [activeTab, setActiveTab] = useState('classes'); // 'classes' | 'asanas' | 'syllabus'
  const [activeFilter, setActiveFilter] = useState('All');
  const [expandedAsanaId, setExpandedAsanaId] = useState('as-1');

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
      desc: 'Foundational postures, mindful breathing, spinal alignment, and calm nervous system balance.',
      descTa: 'அடிப்படை ஆசனங்கள், சீரான சுவாசம் மற்றும் முதுகெலும்பு சமநிலையை உருவாக்கும் பயிற்சி.',
      img: 'assets/images/poses/hatha-yoga.jpg'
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
      desc: 'Breath-synchronized dynamic transitions for full-body mobility, stamina, and mental focus.',
      descTa: 'சுவாசத்துடன் இணைந்த தொடர் அசைவுகள் மூலம் உடல் வலிமையையும் கவனத்தையும் மேம்படுத்துங்கள்.',
      img: 'assets/images/poses/vinyasa-flow.jpg'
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
      desc: 'High-energy core activation, upper-body stability, and invigorating athletic flow.',
      descTa: 'வயிற்றுத் தசை வலிமை, சுறுசுறுப்பு மற்றும் அதிக ஆற்றலை உருவாக்கும் தீவிரப் பயிற்சி.',
      img: 'assets/images/poses/power-yoga.jpg'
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
      desc: 'Slow, supported floor postures held gently to release deep tension and cultivate stillness.',
      descTa: 'மெதுவான தரை நிலைகள் மூலம் ஆழ்ந்த தசை தளர்வு மற்றும் மன அமைதியைத் தரும் பயிற்சி.',
      img: 'assets/images/poses/yin-yoga.jpg'
    }
  ];

  // 5 Essential Daily Asanas with real studio imagery, steps, beginner guidance & chakra focus
  const dailyAsanas = [
    {
      id: 'as-1',
      name: 'Vrikshasana (Tree Pose)',
      nameTa: 'விருக்ஷாசனம் (மரம் போன்ற நிலை)',
      sanskrit: 'वृक्षासन',
      level: 'Beginner',
      levelTa: 'தொடக்கநிலை',
      chakra: 'Muladhara • Root Chakra',
      chakraTa: 'மூலாதார சக்கரம்',
      duration: '5 min',
      defaultSec: 60,
      img: 'assets/images/poses/vrikshasana-tree.jpg',
      benefit: 'Builds grounded single-leg balance, strengthens ankles & thighs, and sharpens mental focus.',
      benefitTa: 'கால் சமநிலை, கணுக்கால் வலிமை மற்றும் மன ஒருமைப்பாட்டை மேம்படுத்துகிறது.',
      beginnerTip: 'Beginners: Rest your raised foot on your calf (below the knee) or touch a wall lightly for balance.',
      beginnerTipTa: 'தொடக்கநிலை குறிப்பு: கால் பாதத்தை முழங்காலுக்குக் கீழே கெண்டைக்காலில் வைத்துச் செய்யலாம்.',
      steps: [
        'Stand tall in Mountain Pose with feet hip-width apart and weight balanced evenly.',
        'Shift weight onto your left foot and place the right sole against your inner calf or thigh (avoid the knee joint).',
        'Bring palms together in Anjali Mudra at heart center, or reach arms calmly overhead.',
        'Fix your gaze on a steady point ahead and breathe deeply for 5–10 slow breaths per side.'
      ],
      stepsTa: [
        'பாதங்களை இடுப்பு அகலத்தில் வைத்து நேராக நிற்கவும்.',
        'இடது காலில் எடையை நிலைநிறுத்தி, வலது பாதத்தை இடது தொடையின் உட்புறம் அல்லது கெண்டைக்காலில் வைக்கவும்.',
        'இரு கைகளையும் நெஞ்சிற்கு நேராக வணக்கம் (நமஸ்கார) நிலையில் இணைக்கவும்.',
        'முன்னால் ஒரு புள்ளியைப் பார்த்து ஆழமாக மூச்சு விட்டு 5-10 சுவாசம் நிலைநிறுத்தவும்.'
      ]
    },
    {
      id: 'as-2',
      name: 'Bhujangasana (Cobra Pose)',
      nameTa: 'புஜங்காசனம் (நாக நிலை)',
      sanskrit: 'भुजङ्गासन',
      level: 'Beginner',
      levelTa: 'தொடக்கநிலை',
      chakra: 'Anahata • Heart Chakra',
      chakraTa: 'அனாகத சக்கரம் (இதயம்)',
      duration: '6 min',
      defaultSec: 60,
      img: 'assets/images/poses/bhujangasana-cobra.jpg',
      benefit: 'Gently opens the chest and lungs, relieves lower-back stiffness, and energizes the spine.',
      benefitTa: 'நுரையீரலை விரிவுபடுத்தி, முதுகு வலியைக் குறைத்து முதுகெலும்பிற்குப் புத்துணர்ச்சி தருகிறது.',
      beginnerTip: 'Keep elbows slightly bent close to your ribs and lift using back muscles rather than pushing hard with hands.',
      beginnerTipTa: 'தொடக்கநிலை குறிப்பு: முழங்கைகளை உடலுக்கு அருகில் மடக்கி, தோள்பட்டைகளைத் தளர்வாக வைத்து மெதுவாக உயர்த்தவும்.',
      steps: [
        'Lie flat on your belly with tops of feet pressing lightly into the mat.',
        'Place palms under your shoulders with elbows hugged softly beside your ribcage.',
        'Inhale slowly and lift your head and chest forward and up, keeping hips grounded.',
        'Relax shoulders away from ears, breathe smoothly, and lower gently on an exhale.'
      ],
      stepsTa: [
        'வயிற்றில் குப்புறப் படுத்து, கால் விரல்களைத் தரையில் பதிய வைக்கவும்.',
        'உள்ளங்கைகளைத் தோள்பட்டைகளுக்குக் கீழே வைத்து முழங்கைகளை உடலோடு ஒட்டி வைக்கவும்.',
        'மூச்சை உள்ளிழுத்தவாறு தலை மற்றும் நெஞ்சுப் பகுதியை மெதுவாக மேலே உயர்த்தவும்.',
        'தோள்பட்டைகளைத் தளர்த்தி சீராக மூச்சு விட்டு, மூச்சை வெளிவிட்டவாறு கீழே இறங்கவும்.'
      ]
    },
    {
      id: 'as-3',
      name: 'Adho Mukha Svanasana (Downward Dog)',
      nameTa: 'அதோ முக ஸ்வானாசனம்',
      sanskrit: 'अधोमुखश्वानासन',
      level: 'Beginner',
      levelTa: 'தொடக்கநிலை',
      chakra: 'Manipura • Solar Plexus',
      chakraTa: 'மணிபூரக சக்கரம்',
      duration: '6 min',
      defaultSec: 60,
      img: 'assets/images/poses/adho-mukha-dog.jpg',
      benefit: 'Lengthens calves, hamstrings, and spine while refreshing blood circulation to the brain.',
      benefitTa: 'முதுகு, தொடை தசைகளை நீட்டி மூளைக்குச் செல்லும் இரத்த ஓட்டத்தைப் புத்துணர்ச்சி ஆக்குகிறது.',
      beginnerTip: 'Bend your knees generously! A long straight spine matters much more than heels touching the floor.',
      beginnerTipTa: 'தொடக்கநிலை குறிப்பு: குதிகால் தரையில் படாவிட்டால் முழங்கால்களைச் சற்று மடக்கி முதுகை நேராக வைத்தால் போதும்.',
      steps: [
        'Start on hands and knees with wrists under shoulders and fingers spread wide.',
        'Tuck your toes, exhale, and lift hips upward and back to form an inverted V-shape.',
        'Press firmly through palms, lengthen the neck between upper arms, and soften knees if hamstrings feel tight.',
        'Pedal heels gently one by one, hold steady, and breathe evenly.'
      ],
      stepsTa: [
        'கைகள் மற்றும் முழங்கால்களைத் தரையில் ஊன்றி டேபிள் நிலையில் தொடங்கவும்.',
        'கால் விரல்களை மடக்கி, இடுப்பை மேல்நோக்கித் தூக்கி தலைகீழ் V வடிவத்திற்கு வரவும்.',
        'உள்ளங்கைகளைத் தரையில் அழுத்தி, தலையைக் கைகளுக்கு இடையில் தளர்வாக வைக்கவும்.',
        'குதிகால்களைத் தரையை நோக்கி மெதுவாக அழுத்தி ஆழமாக மூச்சு விடவும்.'
      ]
    },
    {
      id: 'as-4',
      name: 'Virabhadrasana II (Warrior II)',
      nameTa: 'வீரபத்ராசனம் 2 (வீரன் நிலை)',
      sanskrit: 'वीरभद्रासन',
      level: 'Intermediate',
      levelTa: 'இடைநிலை',
      chakra: 'Svadhisthana • Sacral Chakra',
      chakraTa: 'சுவாதிஷ்டான சக்கரம்',
      duration: '8 min',
      defaultSec: 90,
      img: 'assets/images/poses/virabhadrasana-warrior2.jpg',
      benefit: 'Builds lower-body stamina, opens tight hips and chest, and cultivates calm inner confidence.',
      benefitTa: 'கால்களுக்கு வலிமையும், இடுப்புப் பகுதிக்கு நெகிழ்வுத்தன்மையும், மன தைரியத்தையும் அளிக்கிறது.',
      beginnerTip: 'Keep your front knee stacked directly above your ankle (not past your toes) and take a shorter stance if needed.',
      beginnerTipTa: 'தொடக்கநிலை குறிப்பு: முன் முழங்கால் கணுக்காலுக்கு நேராக மேலே இருக்குமாறு வைக்கவும்; காலை அகலத்தைக் குறைத்துக் கொள்ளலாம்.',
      steps: [
        'Step feet wide apart (about 3.5–4 feet) and turn your right foot out 90 degrees.',
        'Bend the right knee over the right ankle while pressing firmly into the outer edge of the back foot.',
        'Extend both arms parallel to the mat at shoulder height with palms facing down.',
        'Gaze steadily over your right fingertips with relaxed shoulders, then repeat on the left side.'
      ],
      stepsTa: [
        'கால்களை அகலமாக விரித்து வைத்து, வலது பாதத்தை 90 டிகிரி வெளிப்புறமாகத் திருப்பவும்.',
        'வலது முழங்காலை மடக்கி கணுக்காலுக்கு நேராகக் கொண்டுவரவும்; பின் காலை நேராக வைக்கவும்.',
        'இரு கைகளையும் தோள்பட்டை உயரத்திற்குப் பக்கவாட்டில் நேராக நீட்டவும்.',
        'வலது கை விரல்களை நோக்கிப் பார்வையை நிலைநிறுத்தி சுவாசிக்கவும்; பிறகு மறுபுறம் செய்யவும்.'
      ]
    },
    {
      id: 'as-5',
      name: 'Padmasana (Lotus Pose)',
      nameTa: 'பத்மாசனம் (தாமரை நிலை)',
      sanskrit: 'पद्मासन',
      level: 'All Levels',
      levelTa: 'அனைத்து நிலைகளும்',
      chakra: 'Sahasrara • Crown Chakra',
      chakraTa: 'சஹஸ்ரார சக்கரம் (ஆன்மீகம்)',
      duration: '10 min',
      defaultSec: 120,
      img: 'assets/images/poses/padmasana-lotus.jpg',
      benefit: 'Anchors deep pranayama & Dhyana meditation, steadies posture, and calms restless thoughts.',
      benefitTa: 'தியானம் மற்றும் பிராணாயாமத்திற்குத் தேவையான மன அமைதியையும் உடல் நிலைத்தன்மையையும் தருகிறது.',
      beginnerTip: 'If full Lotus feels tight on knees, sit comfortably in Half-Lotus (Ardha Padmasana) or Sukhasana on a folded cushion.',
      beginnerTipTa: 'தொடக்கநிலை குறிப்பு: முழங்கால் இறுக்கமாக இருந்தால் அரை-பத்மாசனம் அல்லது சுகாசனத்தில் தலையணை மீது அமரலாம்.',
      steps: [
        'Sit on a yoga mat or folded cushion with legs extended forward and spine tall.',
        'Fold one foot gently onto the opposite thigh crease (or sit comfortably in Half-Lotus / Sukhasana).',
        'Rest hands softly on your knees in Chin Mudra (thumb and index fingertip touching).',
        'Close your eyes softly, relax the jaw, and observe smooth rhythmic breathing.'
      ],
      stepsTa: [
        'தரையில் அல்லது மென்மையான விரிப்பில் முதுகை நேராக வைத்து அமரவும்.',
        'ஒவ்வொரு பாதத்தையும் எதிர்த் தொடை மீது மெதுவாக வைக்கவும் (அல்லது சுகாசனத்தில் அமரவும்).',
        'கைகளை முழங்கால்களின் மீது சின் முத்திரையில் (கட்டைவிரல்-ஆள்காட்டி விரல் இணைந்து) வைக்கவும்.',
        'கண்களை மூடி முகத்தைத் தளர்த்தி அமைதியான சுவாசத்தைக் கவனிக்கவும்.'
      ]
    }
  ];

  const filterTabs = ['All', 'Beginner', 'Intermediate', 'Advanced'];

  const filtered = classesList.filter(c => {
    if (activeFilter === 'All') return true;
    return c.level.toLowerCase() === activeFilter.toLowerCase();
  });

  // 3-Step Daily Activity Workflow Modal State: 'demo' -> 'setup' -> 'practice' -> 'done'
  const [activityAsana, setActivityAsana] = useState(null);
  const [activityStep, setActivityStep] = useState('demo'); // 'demo' | 'setup' | 'practice' | 'done'
  const [selectedDurationSec, setSelectedDurationSec] = useState(60);
  const [customMinutesInput, setCustomMinutesInput] = useState(2);
  const [bellEnabled, setBellEnabled] = useState(true);
  const [asanaTimer, setAsanaTimer] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  const [activeClassModal, setActiveClassModal] = useState(null);
  const [showAllModal, setShowAllModal] = useState(false);

  // Breath cycle phase during practice step
  const breathCycleSec = asanaTimer % 12;
  const breathCue = breathCycleSec >= 8
    ? (lang === 'ta' ? '4s மூச்சை உள்ளிழுங்கள்...' : 'Inhale calmly (4s)...')
    : breathCycleSec >= 4
      ? (lang === 'ta' ? '4s மெதுவாக நிலைநிறுத்து...' : 'Hold softly (4s)...')
      : (lang === 'ta' ? '4s மூச்சை வெளிவிடுங்கள்...' : 'Exhale completely (4s)...');

  useEffect(() => {
    let interval = null;
    if (activityStep === 'practice' && isTimerRunning && asanaTimer > 0) {
      interval = setInterval(() => {
        setAsanaTimer(prev => prev - 1);
      }, 1000);
    } else if (activityStep === 'practice' && asanaTimer === 0 && isTimerRunning) {
      if (bellEnabled) audioEngine.playTempleBell();
      setIsTimerRunning(false);
      handleCompleteAsanaSession(selectedDurationSec);
    }
    return () => clearInterval(interval);
  }, [activityStep, isTimerRunning, asanaTimer]);

  // Launch Guided Activity Modal starting ALWAYS at Step 1: AI Demo first!
  const handleStartDailyActivity = (asana) => {
    const dur = asana?.defaultSec || 60;
    setActivityAsana(asana);
    setSelectedDurationSec(dur);
    setAsanaTimer(dur);
    setIsTimerRunning(false);
    setActivityStep('demo');
  };

  const handleBeginPracticeTimer = () => {
    setAsanaTimer(selectedDurationSec);
    setActivityStep('practice');
    setIsTimerRunning(true);
    if (bellEnabled) audioEngine.playSoftBell();
  };

  const handleCompleteAsanaSession = (completedSecs) => {
    setIsTimerRunning(false);
    setActivityStep('done');
    if (!activityAsana) return;

    const mins = Math.max(1, Math.round((completedSecs || selectedDurationSec) / 60));
    const todayStr = new Date().toISOString().split('T')[0];

    try {
      const prevRecent = loadStorage('nithya_recently_played', []);
      const filteredRecent = Array.isArray(prevRecent) ? prevRecent.filter(x => x.id !== activityAsana.id) : [];
      saveStorage('nithya_recently_played', [
        {
          id: activityAsana.id,
          title: activityAsana.name,
          titleTa: activityAsana.nameTa,
          subtitle: `${mins} min Daily Asana Practice`,
          subtitleTa: `${mins} நிமிட தினசரி ஆசனப் பயிற்சி`,
          thumbnail: activityAsana.img,
          tag: 'Asana',
          playedAt: new Date().toISOString()
        },
        ...filteredRecent
      ].slice(0, 5));
      window.dispatchEvent(new Event('nithya:recent-updated'));
    } catch (_) {}

    if (onCompletePractice) {
      onCompletePractice({
        id: `att-asana-${Date.now()}`,
        className: activityAsana.name,
        classTitle: activityAsana.name,
        instructor: 'AI Guided Practice',
        date: todayStr,
        joinedAt: new Date().toISOString(),
        durationMinutes: mins,
        durationSeconds: completedSecs || selectedDurationSec,
        status: 'Completed'
      });
    }
  };

  const closeActivityModal = () => {
    setActivityAsana(null);
    setIsTimerRunning(false);
    setActivityStep('demo');
  };

  const todayFeaturedAsana = dailyAsanas[new Date().getDay() % dailyAsanas.length];

  return (
    <div className="dashboard-card yoga-classes-card">
      {/* Header */}
      <div className="card-header-row flex items-center justify-between pb-3 border-b border-subtle gap-2 flex-wrap">
        <h3 className="card-title-main flex items-center gap-2 m-0 text-base font-bold">
          <ThreeDLotus size={24} />
          <span>{lang === 'ta' ? 'யோகா வகுப்புகள் & தினசரி ஆசனங்கள்' : 'Yoga Classes & Daily Asanas'}</span>
        </h3>
        <button 
          type="button" 
          className="link-view-all text-xs font-semibold text-primary hover:underline cursor-pointer" 
          onClick={() => setShowAllModal(true)}
        >
          {lang === 'ta' ? 'அனைத்தும் பார்க்க →' : 'View All →'}
        </button>
      </div>

      {/* Informative Yoga Wellness Intro + Today's Daily Asana Activity Launch Strip */}
      <div className="yoga-intro-activity-banner">
        <div className="yoga-intro-left">
          <div className="yoga-intro-thumb">
            <img src={todayFeaturedAsana.img} alt={todayFeaturedAsana.name} className="yoga-thumb-img-cover" />
          </div>
          <div className="yoga-intro-copy">
            <span className="yoga-intro-kicker">
              <Flame size={12} />
              <span>{lang === 'ta' ? 'இன்றைய தினசரி யோகா செயல்பாடு' : "Today's Guided Yoga Activity"}</span>
            </span>
            <h4 className="yoga-intro-title">
              {lang === 'ta' ? todayFeaturedAsana.nameTa : todayFeaturedAsana.name}
            </h4>
            <p className="yoga-intro-sub">
              {lang === 'ta'
                ? 'முதலில் AI விளக்க வீடியோவைப் பார்த்து, பிறகு டைமர் அமைத்துப் பயிற்சி செய்யுங்கள்.'
                : 'Watch the AI pose demonstration first, then set your timer and practice.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleStartDailyActivity(todayFeaturedAsana)}
          className="ya-btn ya-btn--primary yoga-intro-cta-btn"
        >
          <Play size={13} fill="currentColor" />
          <span>{lang === 'ta' ? 'இன்றைய பயிற்சி தொடங்கு' : 'Start Daily Activity'}</span>
        </button>
      </div>

      {/* Segmented Switch: Classes vs Daily Asanas vs Interactive Split Syllabus */}
      <div className="yoga-view-switch-tabs flex p-1 bg-subtle rounded-xl my-2.5">
        <button
          type="button"
          className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'classes' ? 'bg-card text-heading shadow-sm' : 'text-muted hover:text-heading'}`}
          onClick={() => setActiveTab('classes')}
        >
          {lang === 'ta' ? '🧘 யோகா வகுப்புகள் (4)' : '🧘 Yoga Classes (4)'}
        </button>
        <button
          type="button"
          className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'asanas' ? 'bg-card text-heading shadow-sm' : 'text-muted hover:text-heading'}`}
          onClick={() => setActiveTab('asanas')}
        >
          {lang === 'ta' ? '🪷 தினசரி ஆசனங்கள் (5)' : '🪷 Daily Asanas (5)'}
        </button>
        <button
          type="button"
          className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'syllabus' ? 'bg-card text-heading shadow-sm' : 'text-muted hover:text-heading'}`}
          onClick={() => setActiveTab('syllabus')}
        >
          {lang === 'ta' ? '✨ பாடத்திட்டம்' : '✨ Syllabus'}
        </button>
      </div>

      {/* VIEW A: Standard Yoga Classes with Studio Photography */}
      {activeTab === 'classes' && (
        <div className="flex flex-col gap-3">
          {/* Yoga Foundations Tip */}
          <div className="p-3 rounded-xl bg-subtle/60 border border-subtle text-[11.5px] text-sub leading-relaxed flex items-start gap-2">
            <BookOpen size={15} className="text-primary shrink-0 mt-0.5" />
            <span>
              {lang === 'ta'
                ? 'யோகா என்பது உடலை வளைப்பது மட்டுமல்ல — சீரான மூச்சு (பிராணாயாமம்), நிலைத்த ஆசனம் மற்றும் மன அமைதி ஆகியவற்றின் ஒருங்கிணைப்பாகும். தொடக்கநிலையினர் ஹத யோகா அல்லது யின் யோகாவில் தொடங்கலாம்.'
                : 'Yoga unites posture (Asana), breath awareness (Pranayama), and calm stillness (Dhyana). Beginners can start with Hatha or Yin Yoga at a comfortable pace.'}
            </span>
          </div>

          {/* Filter Tabs */}
          <div className="pill-filters-row flex items-center gap-1.5 overflow-x-auto pb-1">
            {filterTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`filter-pill-btn text-xs px-3 py-1 rounded-full cursor-pointer transition-all ${activeFilter === tab ? 'active bg-primary text-white font-bold' : 'bg-subtle text-muted hover:text-heading'}`}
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
                className="class-row-item yoga-class-card-row ya-ripple"
                onClick={() => setActiveClassModal(item)}
                title={lang === 'ta' ? 'பாடத்திட்டம் & நேரலை விவரங்களைக் காண' : 'View Curriculum & Class Details'}
              >
                <div className="yoga-class-card-main">
                  <div className="yoga-class-thumb-box">
                    <img src={item.img} alt={item.title} className="yoga-thumb-img-cover" />
                  </div>

                  <div className="yoga-class-info">
                    <div className="yoga-class-title-row">
                      <h4 className="yoga-class-title">
                        {lang === 'ta' && item.titleTa ? item.titleTa : item.title}
                      </h4>
                      <span className="yoga-level-chip">
                        {lang === 'ta' && item.levelTa ? item.levelTa : item.level}
                      </span>
                    </div>

                    <div className="yoga-class-meta-line">
                      <span className="tag-meta">
                        <Clock size={12} />
                        <span>{item.duration}</span>
                      </span>
                      <span>•</span>
                      <span className="tag-meta">
                        <User size={12} />
                        <span>{lang === 'ta' && item.instructorTa ? item.instructorTa : item.instructor}</span>
                      </span>
                    </div>

                    <p className="yoga-class-desc">
                      {lang === 'ta' && item.descTa ? item.descTa : item.desc}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-curriculum-action ya-btn ya-btn--primary"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveClassModal(item);
                  }}
                >
                  <span>{lang === 'ta' ? 'பாடத்திட்டம் & பயிற்சி' : 'Curriculum'}</span>
                  <ChevronRight size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW B: 5 Essential Daily Asanas — Rich Cards with Pose Photos, Explanations, Steps & AI Demo+Timer */}
      {activeTab === 'asanas' && (
        <div className="daily-asanas-stack">
          {dailyAsanas.map((as, idx) => {
            const isExpanded = expandedAsanaId === as.id;
            const steps = lang === 'ta' ? as.stepsTa : as.steps;
            return (
              <div 
                key={as.id} 
                className="asana-card-rich"
              >
                <div className="asana-card-top-row">
                  {/* Studio Pose Photo */}
                  <div className="asana-photo-frame">
                    <img src={as.img} alt={as.name} className="yoga-thumb-img-cover" />
                    <span className="asana-index-badge">
                      #{idx + 1}
                    </span>
                  </div>

                  {/* Pose Meta & Benefit */}
                  <div className="asana-card-meta-col">
                    <div className="asana-card-title-row">
                      <h5 className="asana-card-name">
                        {lang === 'ta' ? as.nameTa : as.name}
                      </h5>
                      <span className="yoga-level-chip">
                        {lang === 'ta' ? as.levelTa : as.level} • {as.duration}
                      </span>
                    </div>

                    <div className="asana-chakra-subrow">
                      <span className="asana-sanskrit-tag">{as.sanskrit}</span>
                      <span>•</span>
                      <span className="asana-chakra-text">
                        {lang === 'ta' ? as.chakraTa : as.chakra}
                      </span>
                    </div>

                    <p className="asana-benefit-copy">
                      {lang === 'ta' ? as.benefitTa : as.benefit}
                    </p>
                  </div>
                </div>

                {/* Action Row */}
                <div className="asana-action-bar">
                  <button
                    type="button"
                    onClick={() => setExpandedAsanaId(isExpanded ? null : as.id)}
                    className="ya-btn ya-btn--soft asana-steps-toggle-btn"
                  >
                    {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    <span>
                      {isExpanded
                        ? (lang === 'ta' ? 'விவரத்தைச் சுருக்கு' : 'Hide Steps')
                        : (lang === 'ta' ? 'படிப்படியான விளக்கம்' : 'How to Practice & Tips')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartDailyActivity(as)}
                    className="ya-btn ya-btn--primary asana-start-cta-btn"
                  >
                    <Play size={12} fill="currentColor" />
                    <span>{lang === 'ta' ? 'விளக்கம் + டைமர் பயிற்சி' : 'Watch Demo & Practice'}</span>
                  </button>
                </div>

                {/* Detailed Step-by-Step Guide & Beginner Tip */}
                {isExpanded && (
                  <div className="asana-steps-panel ya-reveal">
                    <div className="asana-steps-heading">
                      <Sparkles size={13} />
                      <span>{lang === 'ta' ? 'செய்முறைப் படிகள் (Step-by-Step Guide):' : 'Step-by-Step Alignment Guide:'}</span>
                    </div>
                    <ol className="asana-steps-list">
                      {steps.map((stepText, sIdx) => (
                        <li key={sIdx}>{stepText}</li>
                      ))}
                    </ol>
                    <div className="asana-beginner-tip-box">
                      💡 <strong>{lang === 'ta' ? 'குறிப்பு:' : 'Beginner Guidance:'}</strong>{' '}
                      {lang === 'ta' ? as.beginnerTipTa : as.beginnerTip}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW C: Interactive Split Syllabus (5-Theme Safe & Bilingual) */}
      {activeTab === 'syllabus' && (
        <div className="py-2 animate-fadeIn">
          <div className="flex items-center justify-between mb-3 px-1 gap-2 flex-wrap">
            <span className="text-xs font-bold text-heading flex items-center gap-1.5">
              <Sparkles size={14} className="text-primary" />
              <span>{lang === 'ta' ? 'யோகா பாடத்திட்ட அமைப்பு' : 'Interactive Yoga Syllabus'}</span>
            </span>
            <span className="text-[11px] font-semibold text-muted bg-subtle px-2.5 py-0.5 rounded-full border border-subtle">
              {lang === 'ta' ? '5 கட்டமைப்புப் படிகள்' : '5 Guided Stages'}
            </span>
          </div>
          <CardSplitAccordion lang={lang} />
        </div>
      )}

      {/* MODAL 0: CLASS CURRICULUM & PRACTICE MODAL */}
      {activeClassModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className="ya-modal-overlay" onClick={() => setActiveClassModal(null)}>
          <div className="ya-modal-content" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setActiveClassModal(null)}
              className="ya-modal-close-btn"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 pb-3 border-b border-subtle pr-8">
              <div className="yoga-class-thumb-box">
                <img src={activeClassModal.img} alt={activeClassModal.title} className="yoga-thumb-img-cover" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-heading m-0 truncate">
                  {lang === 'ta' && activeClassModal.titleTa ? activeClassModal.titleTa : activeClassModal.title}
                </h3>
                <span className="text-xs text-muted font-medium block mt-0.5">
                  {activeClassModal.duration} • {lang === 'ta' && activeClassModal.levelTa ? activeClassModal.levelTa : activeClassModal.level} • {lang === 'ta' && activeClassModal.instructorTa ? activeClassModal.instructorTa : activeClassModal.instructor}
                </span>
              </div>
            </div>

            <p className="text-xs text-sub leading-relaxed my-3">
              {lang === 'ta' && activeClassModal.descTa ? activeClassModal.descTa : activeClassModal.desc}
            </p>

            <div className="p-3.5 rounded-xl bg-subtle border border-subtle flex flex-col gap-2 my-3">
              <span className="text-xs font-black text-heading uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles size={13} className="text-primary" />
                <span>{lang === 'ta' ? 'வகுப்பு பாடத்திட்டம்:' : 'Class Curriculum Outline:'}</span>
              </span>
              <ul className="text-xs text-sub space-y-1.5 m-0 pl-1 list-none">
                <li className="flex items-start gap-2"><span className="text-primary font-bold">1.</span><span>{lang === 'ta' ? 'சூரிய நமஸ்காரம் & மூட்டு தளர்வுப் பயிற்சிகள்' : 'Surya Namaskar & Gentle Joint Mobility Warmup'}</span></li>
                <li className="flex items-start gap-2"><span className="text-primary font-bold">2.</span><span>{lang === 'ta' ? 'ஆசன நிலைகள் & உடல் சமநிலை பயிற்சிகள்' : 'Core Asana Series & Balance Alignment'}</span></li>
                <li className="flex items-start gap-2"><span className="text-primary font-bold">3.</span><span>{lang === 'ta' ? 'பிராணாயாமம் & நாடி சுத்தி மூச்சுப் பயிற்சி' : 'Pranayama & Nadi Shodhana Breathing Flow'}</span></li>
                <li className="flex items-start gap-2"><span className="text-primary font-bold">4.</span><span>{lang === 'ta' ? 'சாந்தி ஆசனம் & ஆழ்ந்த தியான அமைதி' : 'Savasana Restorative Meditation & Stillness'}</span></li>
              </ul>
            </div>

            <div className="flex items-center gap-2 pt-2 flex-wrap">
              {Boolean(typeof localStorage !== 'undefined' && localStorage.getItem('nithya_admin_token')) ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = activeClassModal;
                    setActiveClassModal(null);
                    if (onSelectClass) onSelectClass(target);
                  }}
                  className="ya-btn ya-btn--primary flex-1 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-primary/25"
                >
                  <Video size={14} />
                  <span>{lang === 'ta' ? 'பயிற்றுநர் ஸ்டுடியோவில் தொடங்கவும்' : 'Launch Studio as Instructor'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActiveClassModal(null);
                    handleStartDailyActivity(todayFeaturedAsana);
                  }}
                  className="ya-btn ya-btn--primary flex-1 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-primary/25"
                >
                  <Play size={14} fill="currentColor" />
                  <span>{lang === 'ta' ? 'விளக்கம் + டைமர் பயிற்சி தொடங்கு' : 'Start Guided Activity (Demo + Timer)'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveClassModal(null)}
                className="ya-btn ya-btn--soft px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                {lang === 'ta' ? 'மூடு' : 'Close'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 1: 3-STEP DAILY YOGA ACTIVITY WORKFLOW (STEP 1: AI DEMO -> STEP 2: TIMER SETUP -> STEP 3: PRACTICE) */}
      {activityAsana && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className="ya-modal-overlay" onClick={closeActivityModal}>
          <div className="ya-modal-content asana-activity-modal-card" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              onClick={closeActivityModal}
              className="ya-modal-close-btn"
              aria-label="Close activity modal"
            >
              <X size={18} />
            </button>

            {/* Title Header */}
            <div className="asana-modal-header">
              <span className="yoga-level-chip">
                {lang === 'ta' ? activityAsana.chakraTa : activityAsana.chakra}
              </span>
              <h3 className="asana-modal-title">
                {lang === 'ta' ? activityAsana.nameTa : activityAsana.name}
              </h3>
              <p className="asana-modal-sub">
                {activityAsana.sanskrit} • {lang === 'ta' ? activityAsana.levelTa : activityAsana.level}
              </p>
            </div>

            {/* 3-Step Workflow Stepper */}
            <div className="asana-stepper-bar">
              <button
                type="button"
                onClick={() => { setIsTimerRunning(false); setActivityStep('demo'); }}
                className={`asana-step-tab ${activityStep === 'demo' ? 'is-active' : ''}`}
              >
                1. {lang === 'ta' ? 'AI விளக்கம்' : 'AI Demo'}
              </button>
              <button
                type="button"
                onClick={() => { setIsTimerRunning(false); setActivityStep('setup'); }}
                className={`asana-step-tab ${activityStep === 'setup' ? 'is-active' : ''}`}
              >
                2. {lang === 'ta' ? 'டைமர் அமை' : 'Set Timer'}
              </button>
              <button
                type="button"
                onClick={() => setActivityStep('practice')}
                className={`asana-step-tab ${(activityStep === 'practice' || activityStep === 'done') ? 'is-active' : ''}`}
              >
                3. {lang === 'ta' ? 'பயிற்சி' : 'Practice'}
              </button>
            </div>

            {/* STEP 1: AI GUIDED DEMONSTRATION PLAYER FIRST */}
            {activityStep === 'demo' && (
              <AsanaDemoPlayer
                asana={activityAsana}
                lang={lang}
                onProceedToTimer={() => setActivityStep('setup')}
              />
            )}

            {/* STEP 2: TIMER SETUP & POSTURE CHECKLIST */}
            {activityStep === 'setup' && (
              <div className="asana-setup-panel ya-reveal">
                <div className="asana-setup-card">
                  <span className="asana-setup-label">
                    <Timer size={14} />
                    <span>{lang === 'ta' ? 'பயிற்சி நேரத்தைத் தேர்ந்தெடுக்கவும்:' : 'Choose Practice Hold Duration:'}</span>
                  </span>

                  <div className="asana-timer-presets-grid">
                    {[
                      { sec: 30, label: '30s' },
                      { sec: 60, label: '1 min' },
                      { sec: 120, label: '2 min' },
                      { sec: 300, label: '5 min' }
                    ].map(preset => (
                      <button
                        key={preset.sec}
                        type="button"
                        onClick={() => setSelectedDurationSec(preset.sec)}
                        className={`asana-preset-pill ${selectedDurationSec === preset.sec ? 'is-selected' : ''}`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="asana-custom-min-row">
                    <span>{lang === 'ta' ? 'விருப்ப நேரம் (நிமிடம்):' : 'Custom (minutes):'}</span>
                    <div className="asana-custom-min-input-wrap">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={customMinutesInput}
                        onChange={(e) => {
                          const m = Math.max(1, Math.min(30, Number(e.target.value) || 1));
                          setCustomMinutesInput(m);
                          setSelectedDurationSec(m * 60);
                        }}
                        className="asana-custom-min-input"
                      />
                      <span>{lang === 'ta' ? 'நிமிடம்' : 'min'}</span>
                    </div>
                  </div>
                </div>

                <label className="asana-bell-toggle-row">
                  <span>🔔 {lang === 'ta' ? 'முடிவில் கோவில் மணி ஒலி' : 'Ring gentle bell chime on completion'}</span>
                  <input
                    type="checkbox"
                    checked={bellEnabled}
                    onChange={(e) => setBellEnabled(e.target.checked)}
                  />
                </label>

                <div className="asana-beginner-tip-box">
                  <strong>{lang === 'ta' ? 'தயார் குறிப்பு:' : 'Ready Tip:'}</strong>{' '}
                  {lang === 'ta' ? activityAsana.beginnerTipTa : activityAsana.beginnerTip}
                </div>

                <div className="asana-setup-actions">
                  <button
                    type="button"
                    onClick={() => setActivityStep('demo')}
                    className="ya-btn ya-btn--soft"
                  >
                    ← {lang === 'ta' ? 'விளக்கம் பார்' : 'Back to Demo'}
                  </button>
                  <button
                    type="button"
                    onClick={handleBeginPracticeTimer}
                    className="ya-btn ya-btn--primary asana-flex-cta"
                  >
                    <Play size={14} fill="currentColor" />
                    <span>{lang === 'ta' ? 'யோகா பயிற்சியைத் தொடங்கு ▶' : 'Start Practice Timer ▶'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: LIVE PRACTICE COUNTDOWN RING */}
            {activityStep === 'practice' && (
              <div className="asana-practice-stage ya-reveal">
                <div className="asana-practice-ring-wrap">
                  <svg viewBox="0 0 120 120" className="asana-practice-ring-svg">
                    <circle cx="60" cy="60" r="52" fill="none" stroke="var(--bg-subtle)" strokeWidth="8" />
                    <circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={326.7}
                      strokeDashoffset={326.7 * (1 - asanaTimer / Math.max(1, selectedDurationSec))}
                      style={{ transition: 'stroke-dashoffset 0.8s linear' }}
                    />
                  </svg>
                  <div className="asana-practice-ring-center">
                    <span className="asana-practice-digits">
                      {String(Math.floor(asanaTimer / 60)).padStart(2, '0')}:{String(asanaTimer % 60).padStart(2, '0')}
                    </span>
                    <span className="asana-practice-state">
                      {isTimerRunning ? (lang === 'ta' ? 'பயிற்சியில்...' : 'Practicing') : (lang === 'ta' ? 'நிறுத்தப்பட்டது' : 'Paused')}
                    </span>
                  </div>
                </div>

                <div className="asana-breath-cue-pill">
                  🌬️ {breathCue}
                </div>

                <div className="asana-practice-controls-row">
                  <button
                    type="button"
                    onClick={() => setIsTimerRunning(!isTimerRunning)}
                    className="ya-btn ya-btn--primary"
                  >
                    {isTimerRunning ? <Pause size={13} /> : <Play size={13} />}
                    <span>{isTimerRunning ? (lang === 'ta' ? 'நிறுத்து' : 'Pause') : (lang === 'ta' ? 'தொடர்' : 'Resume')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAsanaTimer(selectedDurationSec);
                      setIsTimerRunning(false);
                    }}
                    className="ya-btn ya-btn--soft"
                  >
                    <RotateCcw size={13} />
                    <span>{lang === 'ta' ? 'மீட்டமை' : 'Reset'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCompleteAsanaSession(Math.max(30, selectedDurationSec - asanaTimer))}
                    className="ya-btn ya-btn--soft asana-finish-btn"
                  >
                    <CheckCircle2 size={13} />
                    <span>{lang === 'ta' ? 'முடித்து பதிவு செய்' : 'Finish & Log'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: COMPLETION CELEBRATION */}
            {activityStep === 'done' && (
              <div className="asana-done-stage ya-reveal">
                <div className="asana-done-icon-circle">
                  <CheckCircle2 size={34} />
                </div>
                <h4 className="asana-done-title">
                  {lang === 'ta' ? 'அருமை! இன்றைய யோகாசனம் முடிந்தது 🎉' : 'Well Done! Daily Asana Complete 🎉'}
                </h4>
                <p className="asana-done-sub">
                  {lang === 'ta'
                    ? 'உங்கள் பயிற்சி நேரம் டாஷ்போர்டு புள்ளிவிவரங்களில் உண்மையாகப் பதிவு செய்யப்பட்டுள்ளது.'
                    : 'Your practice session has been logged to your real progress dashboard and recently played list.'}
                </p>
                <div className="asana-setup-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setAsanaTimer(selectedDurationSec);
                      setActivityStep('demo');
                    }}
                    className="ya-btn ya-btn--soft asana-flex-cta"
                  >
                    {lang === 'ta' ? 'மீண்டும் பயிற்சி செய்' : 'Practice Again'}
                  </button>
                  <button
                    type="button"
                    onClick={closeActivityModal}
                    className="ya-btn ya-btn--primary asana-flex-cta"
                  >
                    {lang === 'ta' ? 'முடிந்தது' : 'Done'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 2: ALL LESSONS & CLASSES OVERVIEW */}
      {showAllModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className="ya-modal-overlay" onClick={() => setShowAllModal(false)}>
          <div className="ya-modal-content" style={{ maxWidth: '640px' }} onClick={e => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setShowAllModal(false)}
              className="ya-modal-close-btn"
              aria-label="Close overview"
            >
              <X size={18} />
            </button>

            <div className="pb-3 border-b border-subtle pr-8">
              <h3 className="text-base font-bold text-heading m-0 flex items-center gap-2">
                <ThreeDLotus size={22} />
                <span>{lang === 'ta' ? 'அனைத்து யோகா பாடங்கள் & வழிகாட்டி' : 'All Yoga Lessons & Full Curriculum'}</span>
              </h3>
              <p className="text-xs text-muted m-0 mt-0.5">
                {lang === 'ta' ? 'தொடக்க நிலை முதல் முதிர்ந்த நிலை வரையிலான பயிற்சிகள்' : 'Explore beginner to advanced sessions with certified yoga guidance.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 my-4">
              {classesList.map(c => (
                <div key={c.id} className="p-3 rounded-xl border border-subtle bg-subtle/40 flex flex-col justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <img src={c.img} alt={c.title} className="w-12 h-12 rounded-lg object-cover border border-subtle shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold text-heading m-0 truncate">{lang === 'ta' && c.titleTa ? c.titleTa : c.title}</h4>
                        <span className="text-[10px] font-bold text-primary bg-card px-2 py-0.5 rounded-full border border-subtle shrink-0">{c.duration}</span>
                      </div>
                      <p className="text-[11px] text-muted mt-1 m-0 line-clamp-2">{lang === 'ta' && c.descTa ? c.descTa : c.desc}</p>
                      <div className="text-[10px] text-muted mt-1">
                        <strong>{lang === 'ta' ? 'நிலை:' : 'Level:'}</strong> {lang === 'ta' && c.levelTa ? c.levelTa : c.level}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowAllModal(false);
                      setActiveClassModal(c);
                    }}
                    className="ya-btn ya-btn--primary text-xs py-1.5 rounded-lg flex items-center justify-center gap-1.5 font-bold cursor-pointer mt-1"
                  >
                    <Sparkles size={12} />
                    <span>{lang === 'ta' ? 'பாடத்திட்டம் & பயிற்சி' : 'View Syllabus & Practice'}</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-subtle">
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="ya-btn ya-btn--soft px-4 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                {lang === 'ta' ? 'மூடு' : 'Close'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

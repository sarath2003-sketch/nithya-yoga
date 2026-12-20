import React from 'react';
import { 
  Home, 
  GraduationCap,
  Flower2, 
  Video, 
  BellRing, 
  FileText, 
  Calendar, 
  Headphones, 
  UserCheck,
  ShieldCheck,
  Heart,
  Radio,
  Activity,
  SlidersHorizontal,
  Sparkles
} from 'lucide-react';

export default function Sidebar({ currentTab, setCurrentTab, lang = 'en', user = { name: 'Nithya' } }) {
  const navItems = [
    { id: 'home', label: 'Home', labelTa: 'முகப்பு', icon: Home },
    { id: 'live', label: 'Live Video Call', labelTa: 'நேரலை வீடியோ கால்', icon: Video },
    { id: 'reminders', label: 'Smart Alarms', labelTa: 'அலாரம் & நினைவூட்டல்', icon: BellRing },
    { id: 'yoga', label: 'Yoga Classes & Poses', labelTa: 'யோகா & ஆசனங்கள்', icon: Flower2 },
    { id: 'relaxation', label: 'Music & Meditation', labelTa: 'தியானம் & இசை', icon: Headphones },
    { id: 'features', label: 'New Features', labelTa: 'புதிய அம்சங்கள்', icon: Sparkles },
    { id: 'notes', label: 'Practice Notes', labelTa: 'யோகா குறிப்புகள்', icon: Heart },
    { id: 'attendance', label: 'Class & Live History', labelTa: 'வகுப்பு & கால் வரலாறு', icon: Activity },
    { id: 'profile', label: 'Account & Settings', labelTa: 'கணக்கு & அமைப்புகள்', icon: SlidersHorizontal },
    { id: 'admin', label: 'Teacher Live Studio', labelTa: 'ஆசிரியர் ஸ்டுடியோ', icon: UserCheck },
  ];

  const displayName = user?.name ? user.name.split(' ')[0] : 'Nithya';

  return (
    <aside className="app-sidebar-nav" aria-label="Sidebar Navigation">
      {/* Official Brand Logo matching original user design */}
      <div className="sidebar-brand-container" onClick={() => setCurrentTab('home')}>
        <div className="sidebar-brand-logo-wrap">
          <img 
            src="assets/images/logo.png?v=20261024" 
            alt="Nithya Yoga Logo" 
            className="sidebar-official-logo-img" 
          />
        </div>
        <div className="brand-text-block">
          <div className="sidebar-greeting-row">
            <span className="sidebar-hi-text">{lang === 'ta' ? 'நித்யா யோகா' : 'NITHYA YOGA'}</span>
          </div>
          <span className="brand-subtitle">
            {lang === 'ta' ? `ஹாய், ${displayName}! 👋` : `Hi, ${displayName}! 👋`}
          </span>
        </div>
      </div>

      {/* Navigation Links with exact White Capsule Pill on Active */}
      <nav className="sidebar-menu-list">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id || 
            (item.id === 'classes' && (currentTab === 'yoga' || currentTab === 'yoga-classes')) ||
            (item.id === 'live' && (currentTab === 'live' || currentTab === 'live-classes'));
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-menu-item ${isActive ? 'active' : ''}`}
              onClick={() => setCurrentTab(item.id)}
              aria-selected={isActive}
            >
              <Icon size={18} className="menu-icon" />
              <span className="menu-label">
                {lang === 'ta' ? item.labelTa : item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Peach Card with 3D Golden Crown matching Reference Image */}
      <div className="sidebar-bottom-wellness-card">
        <div className="bottom-card-pastel-blob"></div>
        <div className="bottom-card-content">
          <div className="bottom-card-icon-badge-3d">
            <img 
              src="assets/images/pastel/crown_3d.png" 
              alt="3D Golden Crown" 
              className="bottom-card-crown-img-3d" 
            />
          </div>
          <h4 className="bottom-card-title">
            {lang === 'ta' ? 'பிரீமியம் பெறுங்கள்' : 'Go Premium'}
          </h4>
          <p className="bottom-card-quote">
            {lang === 'ta' ? 'விளம்பரமற்ற யோகா & இசைப் பயன்கள்!' : 'Unlock ad-free music and more!'}
          </p>
          <button 
            type="button" 
            className="btn-sidebar-upgrade-pill"
            onClick={() => setCurrentTab('profile')}
          >
            {lang === 'ta' ? 'மேம்படுத்துக' : 'Upgrade'}
          </button>
        </div>
      </div>
    </aside>
  );
}

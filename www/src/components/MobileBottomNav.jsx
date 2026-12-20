import React from 'react';
import { Home, Flower2, BellRing, CircleUserRound, Video } from 'lucide-react';

/**
 * Mobile Bottom Navigation — Design 05 (Pill Highlight + Modern Duotone Icons)
 */
export default function MobileBottomNav({ currentTab, setCurrentTab, lang = 'en' }) {
  const bottomItems = [
    { id: 'home', labelEn: 'Home', labelTa: 'முகப்பு', icon: Home },
    { id: 'reminders', labelEn: 'Alarms', labelTa: 'அலாரம்', icon: BellRing },
    { id: 'live', labelEn: 'Video Call', labelTa: 'வீடியோ கால்', icon: Video },
    { id: 'yoga', labelEn: 'Classes', labelTa: 'யோகா', icon: Flower2 },
    { id: 'profile', labelEn: 'Account', labelTa: 'கணக்கு', icon: CircleUserRound }
  ];

  return (
    <nav className="mobile-bottom-nav-container mobile-bottom-nav" aria-label="Mobile Bottom Navigation">
      <div className="mobile-bottom-nav-dock pill-highlight-dock">
        {bottomItems.map(item => {
          const Icon = item.icon;
          const isActive = currentTab === item.id || 
            (item.id === 'yoga' && (currentTab === 'classes' || currentTab === 'yoga-classes')) ||
            (item.id === 'live' && (currentTab === 'live' || currentTab === 'live-classes')) ||
            (item.id === 'admin' && (currentTab === 'admin' || currentTab === 'profile'));
          
          return (
            <button
              key={item.id}
              type="button"
              className={`pill-nav-btn mobile-nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => setCurrentTab(item.id)}
              aria-label={lang === 'ta' ? item.labelTa : item.labelEn}
              aria-selected={isActive}
            >
              {/* Design 05: Pill Highlight Capsule */}
              {isActive && <span className="pill-highlight-capsule" />}
              
              <div className="pill-nav-icon-wrap icon-glow-container">
                <Icon size={19} strokeWidth={isActive ? 2.4 : 1.9} className="pill-nav-icon" />
              </div>

              <span className="pill-nav-label mobile-nav-label">
                {lang === 'ta' ? item.labelTa : item.labelEn}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

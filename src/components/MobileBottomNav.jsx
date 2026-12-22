import React from 'react';
import { LayoutGrid, ListChecks, Video, Layers, User } from 'lucide-react';

/**
 * Mobile Bottom Navigation — Sculpted Concave Notch Dock with Elevated Center Circular FAB
 * Matches user video reference: crisp minimal line icons, clean curved notch cutout, centered circular action button.
 */
export default function MobileBottomNav({ currentTab, setCurrentTab, lang = 'en' }) {
  const leftItems = [
    { id: 'home', labelEn: 'Home', labelTa: 'முகப்பு', icon: LayoutGrid },
    { id: 'reminders', labelEn: 'Alarms', labelTa: 'அலாரம்', icon: ListChecks }
  ];

  const centerItem = {
    id: 'live',
    labelEn: 'Video Call',
    labelTa: 'வீடியோ',
    icon: Video
  };

  const rightItems = [
    { id: 'yoga', labelEn: 'Classes', labelTa: 'யோகா', icon: Layers },
    { id: 'profile', labelEn: 'Account', labelTa: 'கணக்கு', icon: User }
  ];

  const isTabActive = (id) =>
    currentTab === id ||
    (id === 'yoga' && (currentTab === 'classes' || currentTab === 'yoga-classes')) ||
    (id === 'live' && (currentTab === 'live' || currentTab === 'live-classes')) ||
    (id === 'profile' && (currentTab === 'admin' || currentTab === 'profile'));

  const renderSlotBtn = (item) => {
    const Icon = item.icon;
    const isActive = isTabActive(item.id);
    return (
      <button
        key={item.id}
        type="button"
        className={`pill-nav-btn notch-nav-btn mobile-nav-btn ${isActive ? 'active' : ''}`}
        onClick={() => setCurrentTab(item.id)}
        aria-label={lang === 'ta' ? item.labelTa : item.labelEn}
        aria-selected={isActive}
      >
        <div className="notch-icon-wrap">
          <Icon size={19} strokeWidth={isActive ? 2.3 : 1.75} className="pill-nav-icon" />
        </div>
        <span className="pill-nav-label mobile-nav-label">
          {lang === 'ta' ? item.labelTa : item.labelEn}
        </span>
      </button>
    );
  };

  const centerActive = isTabActive(centerItem.id);
  const CenterIcon = centerItem.icon;

  return (
    <nav className="mobile-bottom-nav-container mobile-bottom-nav notch-bottom-nav-wrap" aria-label="Mobile Bottom Navigation">
      <div className="notch-dock-shell">
        {/* Smooth concave center-notched SVG surface */}
        <svg
          className="notch-dock-svg"
          viewBox="0 0 375 68"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            className="notch-dock-path"
            d="M 0,16 Q 0,0 16,0 L 136,0 C 152,0 158,34 187.5,34 C 217,34 223,0 239,0 L 359,0 Q 375,0 375,16 L 375,68 L 0,68 Z"
          />
        </svg>

        {/* Elevated Center Floating Circular Action Button */}
        <button
          type="button"
          className={`pill-nav-btn notch-center-fab ${centerActive ? 'active' : ''}`}
          onClick={() => setCurrentTab(centerItem.id)}
          aria-label={lang === 'ta' ? centerItem.labelTa : centerItem.labelEn}
          aria-selected={centerActive}
          title={lang === 'ta' ? 'நேரலை வீடியோ கால்' : 'Live Video Call'}
        >
          <CenterIcon size={21} strokeWidth={2.2} />
        </button>

        <div className="notch-dock-grid">
          {leftItems.map(renderSlotBtn)}
          <div className="notch-center-spacer" aria-hidden="true">
            <span className={`notch-center-caption ${centerActive ? 'active' : ''}`}>
              {lang === 'ta' ? centerItem.labelTa : centerItem.labelEn}
            </span>
          </div>
          {rightItems.map(renderSlotBtn)}
        </div>
      </div>
    </nav>
  );
}

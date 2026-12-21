import React from 'react';
import { Search, BellRing, Sparkles, Moon, Sun, Globe, RefreshCw, CheckCircle2, ShieldCheck } from 'lucide-react';
import { APP_VERSION } from '../utils/versionManager';

export default function Header({
  searchQuery,
  setSearchQuery,
  theme,
  setTheme,
  lang,
  setLang,
  user,
  onOpenNotifications,
  onTestSound,
  onOpenProfile,
  onQuickUpdate,
  updateAvailable = false
}) {
  return (
    <header className="dashboard-top-header">
      {/* Left: Page Title / Mobile Brand */}
      <div className="header-left-cluster">
        <div className="header-mobile-brand-wrap" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <img src="assets/images/logo.png?v=20261024" alt="Nithya Yoga" className="header-mobile-logo-img" />
          <span className="header-mobile-title">NITHYA</span>
        </div>
        <div className="header-page-title-block hidden md:flex">
          <h1 className="header-page-title">
            {lang === 'ta' ? 'டாஷ்போர்டு' : 'Dashboard'}
          </h1>
        </div>
      </div>

      {/* Center: Search Input Bar */}
      <div className="header-search-wrapper">
        <Search size={16} className="search-icon-left" />
        <input
          type="text"
          className="header-search-input"
          placeholder={lang === 'ta' ? 'தேடுங்கள் (யோகா, குறிப்புகள், நினைவூட்டல்)...' : 'Search anything...'}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <button type="button" className="search-submit-btn" aria-label="Search">
          <Search size={14} />
        </button>
      </div>

      {/* Right: Header Tools & User Profile */}
      <div className="header-tools-cluster">
        {/* Quick App Update Pill (shown on >=640px; mobile users use Profile -> Latest Release popover) */}
        <button
          type="button"
          className={`header-tool-btn header-update-pill hidden sm:inline-flex cursor-pointer ${updateAvailable ? 'has-update-glow' : ''}`}
          onClick={onQuickUpdate}
          title={lang === 'ta' ? `நித்யா யோகா v${APP_VERSION} (புதுப்பிப்பைச் சரிபார்க்கவும்)` : `Nithya Yoga v${APP_VERSION} (Check updates)`}
        >
          {updateAvailable ? (
            <Sparkles size={14} className="header-update-icon text-primary" />
          ) : (
            <CheckCircle2 size={14} className="header-update-icon text-emerald-500" />
          )}
          <span className="update-text-short hidden sm:inline font-bold text-xs">
            {updateAvailable ? (lang === 'ta' ? 'அப்டேட்' : 'Update') : `v${APP_VERSION}`}
          </span>
        </button>

        {/* Language Switcher */}
        <button
          type="button"
          className="header-tool-btn lang-pill-btn"
          onClick={() => setLang(lang === 'ta' ? 'en' : 'ta')}
          title="Toggle Language"
        >
          <Globe size={15} />
          <span className="lang-text-short">{lang === 'ta' ? 'தமிழ்' : 'EN'}</span>
        </button>

        {/* Theme Switcher - Multi-Theme Support (Lavender, Emerald, Sunset, Astral, Dark) */}
        <button
          type="button"
          className="header-tool-btn theme-cycle-btn"
          onClick={() => {
            const themes = ['light', 'emerald', 'sunset', 'midnight', 'dark'];
            const currentIndex = themes.indexOf(theme);
            const nextTheme = themes[(currentIndex + 1) % themes.length];
            setTheme(nextTheme);
          }}
          title={
            lang === 'ta'
              ? `வடிவமைப்பு: ${
                  theme === 'emerald' ? 'மரகத பச்சை' :
                  theme === 'sunset' ? 'சூரிய அஸ்தமனம்' :
                  theme === 'midnight' ? 'விண்மீன் நீலம்' :
                  theme === 'dark' ? 'இரவு பயன்முறை' : 'லாவெண்டர்'
                } (மாற்ற கிளிக் செய்யவும்)`
              : `Theme: ${
                  theme === 'emerald' ? 'Ayurvedic Emerald' :
                  theme === 'sunset' ? 'Sunset Chakra' :
                  theme === 'midnight' ? 'Midnight Astral' :
                  theme === 'dark' ? 'Obsidian Dark' : 'Royal Lavender'
                } (Click to cycle)`
          }
        >
          <Sparkles size={17} className="sparkle-icon" />
          <span className="header-theme-label-desktop text-[10px] font-bold ml-1 text-primary">
            {theme === 'emerald' ? '🌿 Emerald' :
             theme === 'sunset' ? '🌅 Sunset' :
             theme === 'midnight' ? '🌌 Astral' :
             theme === 'dark' ? '🌑 Dark' : '🌸 Lavender'}
          </span>
        </button>

        {/* Notification Bell with Pink Indicator Dot */}
        <button
          type="button"
          className="header-tool-btn notif-bell-btn"
          onClick={onTestSound}
          title="Notifications & Reminders"
        >
          <BellRing size={17} strokeWidth={2.1} />
          <span className="pink-notification-dot"></span>
        </button>

        {/* User Pill with 3D Pop-out Avatar */}
        <div 
          className="header-user-badge cursor-pointer"
          onClick={() => {
            if (onOpenProfile) {
              onOpenProfile();
            } else {
              const el = document.querySelector('.profile-dashboard-card');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }
          }}
          title={lang === 'ta' ? 'சுயவிவரம் பார்க்க' : 'View / Edit Profile'}
          role="button"
          tabIndex={0}
        >
          <div className="header-avatar-3d-wrap">
            <img 
              src={user?.avatar || 'assets/images/pastel/nithya_3d_avatar.png'} 
              alt={user?.name || 'Nithya'} 
              className="header-avatar-3d-img"
            />
          </div>
          <div className="user-greeting-meta hidden sm:flex">
            <span className="welcome-tag flex items-center gap-1">
              {user?.proofId && <ShieldCheck size={10} className="text-emerald-400" />}
              {user?.username ? `@${user.username}` : (lang === 'ta' ? 'ஹாய்,' : 'Hi,')}
            </span>
            <span className="user-name-bold truncate max-w-[110px]">
              {user?.name && !['Yoga Practitioner', 'Yoga Student'].includes(user.name)
                ? user.name.split(' ')[0]
                : (lang === 'ta' ? 'நித்யா 👋' : 'Nithya 👋')}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

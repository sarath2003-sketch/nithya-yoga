import React, { useState, useEffect } from 'react';
import { TrendingUp, Flower2, Calendar, CheckCircle2, Star, ListFilter, X, ShieldCheck, ChevronDown, Search, PhoneCall, MessageSquare, Lock, Clock } from 'lucide-react';
import { loadStorage, DEFAULT_ATTENDANCE_LOGS } from '../utils/storage';
import { getCurrentAccount, normalizePhone10 } from '../utils/accounts';
import { getAccountIdentifier, getUserCallHistory, syncUserCallHistoryFromBackend } from '../utils/userHistory';

export default function AttendanceProgressSection({ user, attendanceLogs = [], lang = 'en' }) {
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState('This Week');
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const activeAccount = user?.email || user?.username ? user : getCurrentAccount();
  const acctKey = getAccountIdentifier(activeAccount);
  const [callHistory, setCallHistory] = useState(() => getUserCallHistory(activeAccount));

  useEffect(() => {
    setCallHistory(getUserCallHistory(activeAccount));
    if (activeAccount?.email || activeAccount?.username) {
      syncUserCallHistoryFromBackend(activeAccount).then(merged => {
        if (Array.isArray(merged)) setCallHistory(merged);
      }).catch(() => {});
    }
  }, [acctKey]);

  const rawLogs = Array.isArray(attendanceLogs) && attendanceLogs.length > 0
    ? attendanceLogs
    : loadStorage('nithya_attendance', DEFAULT_ATTENDANCE_LOGS);

  const userPhone10 = normalizePhone10(activeAccount?.phone || '');
  const userEmailLower = String(activeAccount?.email || '').toLowerCase();
  const logs = rawLogs.filter(l => {
    if (!activeAccount || activeAccount.role === 'admin') return true;
    const logPhone = normalizePhone10(l.phone || l.studentPhone || '');
    const logEmail = String(l.email || '').toLowerCase();
    const logName = String(l.studentName || l.name || '').toLowerCase();
    if (logEmail && userEmailLower) return logEmail === userEmailLower;
    if (logPhone && userPhone10) return logPhone === userPhone10;
    if (activeAccount.name && logName) return logName.includes(activeAccount.name.toLowerCase().split(' ')[0]);
    return Boolean(l.id && String(l.id).startsWith('att-default'));
  });

  // Compute actual daily hours from real attendance logs
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayTotals = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
  let totalHoursSum = 0;

  const categoryMinutes = {
    Asanas: 0,
    Pranayama: 0,
    Meditation: 0,
    Relaxation: 0,
    Other: 0
  };

  logs.forEach(l => {
    try {
      const d = l.joinedAt ? new Date(l.joinedAt) : (l.date ? new Date(l.date) : new Date());
      const dayName = dayNames[d.getDay()] || 'Mon';
      const durationMins = l.durationMinutes || Math.round((l.durationSeconds || 0) / 60) || 45;
      const hours = durationMins / 60;
      if (dayTotals[dayName] !== undefined) {
        dayTotals[dayName] += hours;
        totalHoursSum += hours;
      }

      const title = (l.className || l.classTitle || '').toLowerCase();
      if (title.includes('pranayama') || title.includes('breath') || title.includes('shodhana')) {
        categoryMinutes.Pranayama += durationMins;
      } else if (title.includes('meditation') || title.includes('chakra') || title.includes('yin') || title.includes('dhyana')) {
        categoryMinutes.Meditation += durationMins;
      } else if (title.includes('relax') || title.includes('sleep') || title.includes('nidra')) {
        categoryMinutes.Relaxation += durationMins;
      } else {
        categoryMinutes.Asanas += durationMins;
      }
    } catch (_) {}
  });

  const hasRealActivity = logs.length > 0 && totalHoursSum > 0;
  const maxDaily = Math.max(2, ...Object.values(dayTotals));
  const weeklyBars = [
    { day: 'Mon', hours: parseFloat(dayTotals.Mon.toFixed(1)), heightPct: dayTotals.Mon > 0 ? Math.min(100, Math.max(14, Math.round((dayTotals.Mon / maxDaily) * 90))) : 0, color: '#B89EFA' },
    { day: 'Tue', hours: parseFloat(dayTotals.Tue.toFixed(1)), heightPct: dayTotals.Tue > 0 ? Math.min(100, Math.max(14, Math.round((dayTotals.Tue / maxDaily) * 90))) : 0, color: '#F8B4C8' },
    { day: 'Wed', hours: parseFloat(dayTotals.Wed.toFixed(1)), heightPct: dayTotals.Wed > 0 ? Math.min(100, Math.max(14, Math.round((dayTotals.Wed / maxDaily) * 90))) : 0, color: '#FCD385' },
    { day: 'Thu', hours: parseFloat(dayTotals.Thu.toFixed(1)), heightPct: dayTotals.Thu > 0 ? Math.min(100, Math.max(14, Math.round((dayTotals.Thu / maxDaily) * 90))) : 0, color: '#A8E090' },
    { day: 'Fri', hours: parseFloat(dayTotals.Fri.toFixed(1)), heightPct: dayTotals.Fri > 0 ? Math.min(100, Math.max(14, Math.round((dayTotals.Fri / maxDaily) * 90))) : 0, color: '#88D49E' },
    { day: 'Sat', hours: parseFloat(dayTotals.Sat.toFixed(1)), heightPct: dayTotals.Sat > 0 ? Math.min(100, Math.max(14, Math.round((dayTotals.Sat / maxDaily) * 90))) : 0, color: '#8ECCFA' },
    { day: 'Sun', hours: parseFloat(dayTotals.Sun.toFixed(1)), heightPct: dayTotals.Sun > 0 ? Math.min(100, Math.max(14, Math.round((dayTotals.Sun / maxDaily) * 90))) : 0, color: '#9B7AE8' }
  ];

  const totalCatMins = Object.values(categoryMinutes).reduce((a, b) => a + b, 0);
  const focusAreas = [
    { name: lang === 'ta' ? 'ஆசனங்கள்' : 'Asanas', pct: hasRealActivity ? `${Math.round((categoryMinutes.Asanas / totalCatMins) * 100)}%` : '0%', color: '#9B7AE8' },
    { name: lang === 'ta' ? 'பிராணாயாமம்' : 'Pranayama', pct: hasRealActivity ? `${Math.round((categoryMinutes.Pranayama / totalCatMins) * 100)}%` : '0%', color: '#F8B4C8' },
    { name: lang === 'ta' ? 'தியானம்' : 'Meditation', pct: hasRealActivity ? `${Math.round((categoryMinutes.Meditation / totalCatMins) * 100)}%` : '0%', color: '#FCD385' },
    { name: lang === 'ta' ? 'ரிலாக்சேஷன்' : 'Relaxation', pct: hasRealActivity ? `${Math.round((categoryMinutes.Relaxation / totalCatMins) * 100)}%` : '0%', color: '#A8E090' },
    { name: lang === 'ta' ? 'மற்றவை' : 'Other', pct: hasRealActivity ? `${Math.round((categoryMinutes.Other / totalCatMins) * 100)}%` : '0%', color: '#8ECCFA' }
  ];

  const filteredLogs = logs.filter(log => {
    if (logSearchQuery.trim()) {
      const q = logSearchQuery.toLowerCase();
      const matchName = (log.className || log.classTitle || '').toLowerCase().includes(q);
      const matchTeacher = (log.instructor || '').toLowerCase().includes(q);
      if (!matchName && !matchTeacher) return false;
    }
    if (dateFilter && log.date && !log.date.includes(dateFilter)) {
      return false;
    }
    return true;
  });

  return (
    <div className="attendance-progress-wrapper">
      {/* 1. Private Account Live Call & Chat History Card (Top Primary History View) */}
      <div className="dashboard-card call-history-card">
        <div className="chart-header-row" style={{ marginBottom: '12px' }}>
          <div>
            <h4 className="chart-title-main" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <PhoneCall size={17} style={{ color: '#A78BFA' }} />
              <span>{lang === 'ta' ? 'எனது நேரலை கால் & சாட் வரலாறு' : 'My Private Live Call & Chat History'}</span>
              <span className="notes-private-badge">
                <Lock size={11} />
                <span>{activeAccount?.username ? `@${activeAccount.username}` : 'Private'}</span>
              </span>
            </h4>
            <span className="chart-subtitle-text">
              {lang === 'ta'
                ? 'உங்கள் கணக்கிற்கு மட்டுமே தெரியும் பாதுகாப்பான கால் மற்றும் மெசேஜ் பதிவுகள்.'
                : 'Private record of your calls, participants, durations, and class chats.'}
            </span>
          </div>
          <span className="wellness-progress-chip">{callHistory.length}</span>
        </div>

        {callHistory.length === 0 ? (
          <div className="call-history-empty">
            {lang === 'ta'
              ? 'நீங்கள் இன்னும் நேரலை வகுப்பு காலில் இணையவில்லை. வீடியோ கால் தொடங்கியதும் உங்கள் வரலாறு இங்கே பதிவாகும்.'
              : 'No calls recorded on this account yet. Start or join a live yoga call to record private call & chat history here.'}
          </div>
        ) : (
          <div className="call-history-list">
            {callHistory.slice(0, 12).map(item => {
              const secs = Math.max(0, Number(item.durationSeconds || 0));
              const mins = Math.floor(secs / 60);
              const remSecs = secs % 60;
              const durLabel = mins > 0 ? `${mins}m ${remSecs}s` : `${remSecs}s`;
              const isLiveNow = item.status === 'Live' && !item.endedAt;
              return (
              <div key={item.id} className="call-history-row">
                <div className="call-history-main">
                  <div className="call-history-top">
                    <strong>{item.title || 'Live Yoga Session'}</strong>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="call-role-pill">{item.role === 'host' ? (lang === 'ta' ? 'ஆசிரியர்' : 'Host') : (lang === 'ta' ? 'மாணவர்' : 'Student')}</span>
                      <span className={`call-status-pill ${isLiveNow ? 'is-live' : 'is-ended'}`}>
                        {isLiveNow ? (lang === 'ta' ? '● நேரலை' : '● Live') : (lang === 'ta' ? '✓ முடிந்தது' : '✓ Completed')}
                      </span>
                    </div>
                  </div>
                  <div className="call-history-meta">
                    <span>
                      <Clock size={11} /> {durLabel}
                    </span>
                    <span>•</span>
                    <span>
                      {lang === 'ta' ? 'தொடக்கம்: ' : 'Start: '}
                      {item.startedAt ? new Date(item.startedAt).toLocaleString() : 'Recent'}
                    </span>
                    {item.endedAt && (
                      <>
                        <span>•</span>
                        <span>
                          {lang === 'ta' ? 'முடிவு: ' : 'End: '}
                          {new Date(item.endedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </>
                    )}
                    {Array.isArray(item.partners) && item.partners.length > 0 && (
                      <>
                        <span>•</span>
                        <span>👥 {item.partners.join(', ')}</span>
                      </>
                    )}
                  </div>
                  {Array.isArray(item.chatMessages) && item.chatMessages.length > 0 && (
                    <div className="call-history-chats">
                      <MessageSquare size={11} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>
                        {item.chatMessages.slice(-2).map(m => `${m.sender}: ${m.text}`).join(' | ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Inline Class Attendance History Section */}
      <div className="dashboard-card call-history-card">
        <div className="chart-header-row" style={{ marginBottom: '12px' }}>
          <div>
            <h4 className="chart-title-main" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={17} style={{ color: '#34D399' }} />
              <span>{lang === 'ta' ? 'கலந்து கொண்ட வகுப்புகள் & வருகை வரலாறு' : 'Class Attendance & Session History'}</span>
            </h4>
            <span className="chart-subtitle-text">
              {lang === 'ta'
                ? 'எந்த வகுப்பு, தொடங்கிய நேரம், பங்கேற்ற கால அளவு ஆகியவை இங்கே காணப்படும்.'
                : 'Classes attended or completed with exact date, instructor, and time spent.'}
            </span>
          </div>
          <button type="button" className="btn-logs-pill" onClick={() => setShowLogsModal(true)}>
            <ListFilter size={13} />
            <span>{lang === 'ta' ? 'தேடு / வடிகட்டு' : 'Filter All'}</span>
          </button>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="call-history-empty">
            {lang === 'ta'
              ? 'வகுப்பு வருகைப் பதிவுகள் எதுவும் இல்லை.'
              : 'No class attendance records yet. Join a class to track your attendance automatically.'}
          </div>
        ) : (
          <div className="attendance-history-table-wrapper">
            <table className="attendance-history-table">
              <thead>
                <tr>
                  <th>{lang === 'ta' ? 'வகுப்பு' : 'Class'}</th>
                  <th>{lang === 'ta' ? 'ஆசிரியர்' : 'Teacher'}</th>
                  <th>{lang === 'ta' ? 'தேதி & நேரம்' : 'Date & Start'}</th>
                  <th>{lang === 'ta' ? 'கால அளவு' : 'Duration'}</th>
                  <th>{lang === 'ta' ? 'நிலை' : 'Status'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.slice(0, 10).map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontWeight: 600 }}>{log.className || log.classTitle}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{log.instructor || 'NITHYA Master'}</td>
                    <td>{log.joinedAt ? new Date(log.joinedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : (log.date || log.session_date || 'Today')}</td>
                    <td>{log.durationMinutes || Math.max(1, Math.round((log.durationSeconds || 0) / 60))} mins</td>
                    <td>
                      <span className="attendance-verified-chip">
                        ✓ {log.status || 'Verified'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. Weekly Charts Split Grid */}
      <div className="charts-split-grid">
        {/* Card 1: Practice Overview Bar Chart (Mon-Sun) */}
        <div className="dashboard-card chart-box-card">
          <div className="chart-header-row">
            <div>
              <h4 className="chart-title-main">
                {lang === 'ta' ? 'பயிற்சி கண்ணோட்டம்' : 'Practice Overview'}
              </h4>
              <span className="chart-subtitle-text">
                {lang === 'ta' ? 'வாராந்திர யோகா நேரம்' : 'Weekly mindful practice hours'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="time-select-pill">
                <span>{lang === 'ta' ? 'இந்த வாரம்' : selectedWeek}</span>
                <ChevronDown size={14} className="text-muted" />
              </div>

              <button
                type="button"
                className="btn-logs-pill"
                onClick={() => setShowLogsModal(true)}
                title="View Verified Attendance Records"
              >
                <Calendar size={13} />
                <span>{lang === 'ta' ? 'பதிவேடு' : 'Log'}</span>
              </button>
            </div>
          </div>

          {/* Bar Chart Visual with Y-Axis */}
          <div className="bar-chart-visual-container">
            {/* Y-Axis scale */}
            <div className="chart-y-axis-labels">
              <span>6h</span>
              <span>4h</span>
              <span>2h</span>
              <span>0</span>
            </div>

            {/* Columns */}
            <div className="bar-chart-columns-flex">
              {weeklyBars.map((d) => (
                <div key={d.day} className="bar-chart-column-item">
                  <div className="bar-track-backdrop">
                    <div 
                      className="bar-3d-capsule" 
                      style={{ 
                        height: `${d.heightPct}%`,
                        backgroundColor: d.color
                      }}
                      title={`${d.day}: ${d.hours} hrs`}
                    ></div>
                  </div>
                  <span className="bar-day-label">{d.day}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Card 2: Focus Areas Donut Chart */}
        <div className="dashboard-card chart-box-card">
          <div className="chart-header-row">
            <div>
              <h4 className="chart-title-main">
                {lang === 'ta' ? 'முக்கியப் பகுதிகள்' : 'Yoga Focus Areas'}
              </h4>
              <span className="chart-subtitle-text">
                {lang === 'ta' ? 'பயிற்சி பிரிவுகள் பகிர்வு' : 'Distribution across practice types'}
              </span>
            </div>
          </div>

          <div className="donut-chart-flex">
            {/* SVG Donut with segmented pastel strokes */}
            <div className="donut-circle-wrap">
              <svg viewBox="0 0 100 100" className="donut-svg">
                {/* Background Ring */}
                <circle
                  cx="50"
                  cy="50"
                  r="36"
                  className="donut-bg-ring"
                />
                {hasRealActivity && (categoryMinutes.Asanas / (totalCatMins || 1)) > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="36"
                    className="donut-slice slice-purple"
                    strokeDasharray={`${((categoryMinutes.Asanas / totalCatMins) * 226.195).toFixed(2)} ${(226.195 - (categoryMinutes.Asanas / totalCatMins) * 226.195).toFixed(2)}`}
                    strokeDashoffset="0"
                  />
                )}
                {hasRealActivity && (categoryMinutes.Pranayama / (totalCatMins || 1)) > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="36"
                    className="donut-slice slice-pink"
                    strokeDasharray={`${((categoryMinutes.Pranayama / totalCatMins) * 226.195).toFixed(2)} ${(226.195 - (categoryMinutes.Pranayama / totalCatMins) * 226.195).toFixed(2)}`}
                    strokeDashoffset={`-${((categoryMinutes.Asanas / totalCatMins) * 226.195).toFixed(2)}`}
                  />
                )}
                {hasRealActivity && (categoryMinutes.Meditation / (totalCatMins || 1)) > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="36"
                    className="donut-slice slice-yellow"
                    strokeDasharray={`${((categoryMinutes.Meditation / totalCatMins) * 226.195).toFixed(2)} ${(226.195 - (categoryMinutes.Meditation / totalCatMins) * 226.195).toFixed(2)}`}
                    strokeDashoffset={`-${(((categoryMinutes.Asanas + categoryMinutes.Pranayama) / totalCatMins) * 226.195).toFixed(2)}`}
                  />
                )}
                {hasRealActivity && (categoryMinutes.Relaxation / (totalCatMins || 1)) > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="36"
                    className="donut-slice slice-green"
                    strokeDasharray={`${((categoryMinutes.Relaxation / totalCatMins) * 226.195).toFixed(2)} ${(226.195 - (categoryMinutes.Relaxation / totalCatMins) * 226.195).toFixed(2)}`}
                    strokeDashoffset={`-${(((categoryMinutes.Asanas + categoryMinutes.Pranayama + categoryMinutes.Meditation) / totalCatMins) * 226.195).toFixed(2)}`}
                  />
                )}
                {hasRealActivity && (categoryMinutes.Other / (totalCatMins || 1)) > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="36"
                    className="donut-slice slice-blue"
                    strokeDasharray={`${((categoryMinutes.Other / totalCatMins) * 226.195).toFixed(2)} ${(226.195 - (categoryMinutes.Other / totalCatMins) * 226.195).toFixed(2)}`}
                    strokeDashoffset={`-${(((categoryMinutes.Asanas + categoryMinutes.Pranayama + categoryMinutes.Meditation + categoryMinutes.Relaxation) / totalCatMins) * 226.195).toFixed(2)}`}
                  />
                )}
              </svg>
              <div className="donut-center-text">
                <span className="donut-center-pct">
                  {hasRealActivity ? `${Math.min(100, Math.max(10, Math.round((logs.length / 5) * 100)))}%` : '0%'}
                </span>
                <span className="donut-center-sub">
                  {hasRealActivity ? (lang === 'ta' ? 'முழுமை' : 'Active') : (lang === 'ta' ? 'துவங்கு' : 'Ready')}
                </span>
              </div>
            </div>

            {/* Legend with Colored Dots */}
            <div className="donut-legend-list">
              {focusAreas.map((item, idx) => (
                <div key={idx} className="donut-legend-row">
                  <span 
                    className="dot-color-round" 
                    style={{ backgroundColor: item.color }}
                  ></span>
                  <span className="leg-name">{item.name}</span>
                  <span className="leg-val">{item.pct}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Attendance History Logs Modal */}
      {showLogsModal && (
        <div className="modal-backdrop-scrim" onClick={() => setShowLogsModal(false)}>
          <div className="modal-bottom-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-drag-handle"></div>

            <div className="modal-header-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} className="text-green" />
                <h3 className="modal-title-bold">
                  {lang === 'ta' ? 'சரிபார்க்கப்பட்ட வருகைப் பதிவு' : 'Verified Attendance Records'}
                </h3>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => setShowLogsModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="attendance-modal-search-row">
              <div className="attendance-search-input-wrap">
                <Search size={14} className="attendance-search-icon" />
                <input
                  type="text"
                  placeholder={lang === 'ta' ? 'வகுப்பு அல்லது ஆசிரியர் பெயர் தேட...' : 'Search class or instructor...'}
                  value={logSearchQuery}
                  onChange={(e) => setLogSearchQuery(e.target.value)}
                  className="attendance-search-input"
                />
              </div>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="attendance-date-input"
                title="Filter by date"
              />
              {(logSearchQuery || dateFilter) && (
                <button
                  type="button"
                  onClick={() => { setLogSearchQuery(''); setDateFilter(''); }}
                  className="ya-btn ya-btn--soft"
                >
                  {lang === 'ta' ? 'அழி' : 'Clear'}
                </button>
              )}
            </div>

            <div className="attendance-history-table-wrapper">
              {filteredLogs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 12px', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                  {lang === 'ta' ? 'பொருந்தும் வருகைப் பதிவுகள் எதுவும் இல்லை.' : 'No matching attendance logs found.'}
                </div>
              ) : (
                <table className="attendance-history-table">
                  <thead>
                    <tr>
                      <th>{lang === 'ta' ? 'வகுப்பு' : 'Class'}</th>
                      <th>{lang === 'ta' ? 'ஆசிரியர்' : 'Teacher'}</th>
                      <th>{lang === 'ta' ? 'தேதி' : 'Date'}</th>
                      <th>{lang === 'ta' ? 'நேரம்' : 'Duration'}</th>
                      <th>{lang === 'ta' ? 'நிலை' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.map((log) => (
                      <tr key={log.id}>
                        <td style={{ fontWeight: 600 }}>{log.className || log.classTitle}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{log.instructor || 'NITHYA Master'}</td>
                        <td>{log.date || log.session_date || 'Today'}</td>
                        <td>{log.durationMinutes || Math.round((log.durationSeconds || 0) / 60)} mins</td>
                        <td>
                          <span className="attendance-verified-chip">
                            ✓ {log.status || 'Verified'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="modal-actions-bar" style={{ marginTop: '14px' }}>
              <button type="button" className="btn-modal-cancel" onClick={() => setShowLogsModal(false)}>
                {lang === 'ta' ? 'மூடு' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

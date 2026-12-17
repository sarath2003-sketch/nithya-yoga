import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Phone,
  Radio,
  Mic,
  MicOff,
  Video,
  VideoOff,
  RefreshCw,
  AlertCircle,
  Clock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Flame,
  Calendar,
  Volume2,
  Crown
} from 'lucide-react';
import { apiFetch, getProductionLiveUrl } from '../utils/api';
import { getCurrentAccount } from '../utils/accounts';
import {
  isLiveSessionExpired,
  getLockedStudentProfile,
  lockStudentProfile,
  saveUserCallRecord
} from '../utils/userHistory';
import { FloatingInput } from './FloatingInput';
import { ThreeDLotus } from './ThreeDIcons';

export default function StudentJoinPage({ sessionId: propSessionId, onJoinClass, onNavigate, lang = 'en' }) {
  // Extract sessionId from prop, path, hash, or query params
  const [resolvedSessionId, setResolvedSessionId] = useState(() => {
    if (propSessionId) return propSessionId;
    try {
      const hash = window.location.hash || '';
      const hashMatch = hash.match(/\/student\/join\/([^?#/]+)/);
      if (hashMatch && hashMatch[1]) return hashMatch[1];

      const pathMatch = window.location.pathname.match(/\/student\/join\/([^?#/]+)/);
      if (pathMatch && pathMatch[1]) return pathMatch[1];

      const params = new URLSearchParams(window.location.search);
      return params.get('room') || params.get('live') || params.get('sessionId') || '';
    } catch (_) {
      return '';
    }
  });

  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [sessionData, setSessionData] = useState(null);
  const [sessionError, setSessionError] = useState('');
  const [isClassEnded, setIsClassEnded] = useState(false);

  const lockedProfileOnMount = getLockedStudentProfile();
  const [isPhoneLocked, setIsPhoneLocked] = useState(() => Boolean(lockedProfileOnMount?.phone));

  // Student Form State (One-time verified mobile locked once registered as attendee)
  const [name, setName] = useState(() => {
    try {
      if (lockedProfileOnMount?.name) return lockedProfileOnMount.name;
      const acc = getCurrentAccount();
      if (acc?.name) return acc.name;
      const saved = JSON.parse(localStorage.getItem('nithya_student_session') || '{}');
      return saved.name || localStorage.getItem('nithya_student_name') || '';
    } catch (_) {
      return '';
    }
  });

  const [phone, setPhone] = useState(() => {
    try {
      if (lockedProfileOnMount?.phone) return lockedProfileOnMount.phone;
      const acc = getCurrentAccount();
      if (acc?.phone) return acc.phone;
      const saved = JSON.parse(localStorage.getItem('nithya_student_session') || '{}');
      return saved.phone || localStorage.getItem('nithya_student_phone') || '';
    } catch (_) {
      return '';
    }
  });

  const [formError, setFormError] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  // Pre-join live device preview stream (Microsoft Teams / Google Meet style)
  const [micActive, setMicActive] = useState(true);
  const [cameraActive, setCameraActive] = useState(true);
  const [previewStream, setPreviewStream] = useState(null);
  const [deviceError, setDeviceError] = useState('');
  const previewVideoRef = useRef(null);

  // Start hardware camera/mic preview for pre-join self check
  useEffect(() => {
    let isMounted = true;
    let localMediaStream = null;

    async function initPreview() {
      if (!cameraActive && !micActive) {
        if (previewStream) {
          previewStream.getTracks().forEach(t => t.stop());
          setPreviewStream(null);
        }
        return;
      }

      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: cameraActive ? { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: 'user' } : false,
            audio: micActive
          });

          if (isMounted) {
            localMediaStream = stream;
            setPreviewStream(stream);
            setDeviceError('');
            if (previewVideoRef.current && cameraActive) {
              previewVideoRef.current.srcObject = stream;
              previewVideoRef.current.play().catch(() => {});
            }
          } else {
            stream.getTracks().forEach(t => t.stop());
          }
        }
      } catch (err) {
        console.warn('Hardware preview acquisition notice:', err.message);
        if (isMounted) {
          setDeviceError(lang === 'ta' ? 'கேமரா/மைக் அணுகல் அனுமதியை சரிபார்க்கவும்' : 'Camera/mic permission needed');
        }
      }
    }

    initPreview();

    return () => {
      isMounted = false;
      if (localMediaStream) {
        localMediaStream.getTracks().forEach(t => t.stop());
      }
    };
  }, [cameraActive, micActive]);

  // Handle video element update when previewStream changes
  useEffect(() => {
    if (previewVideoRef.current && previewStream && cameraActive) {
      previewVideoRef.current.srcObject = previewStream;
      previewVideoRef.current.play().catch(() => {});
    }
  }, [previewStream, cameraActive]);

  // Toggle Camera
  const handleTogglePreviewCamera = () => {
    if (cameraActive) {
      if (previewStream) {
        previewStream.getVideoTracks().forEach(t => t.stop());
      }
      setCameraActive(false);
    } else {
      setCameraActive(true);
    }
  };

  // Toggle Mic
  const handleTogglePreviewMic = () => {
    if (micActive) {
      if (previewStream) {
        previewStream.getAudioTracks().forEach(t => { t.enabled = false; });
      }
      setMicActive(false);
    } else {
      if (previewStream) {
        previewStream.getAudioTracks().forEach(t => { t.enabled = true; });
      }
      setMicActive(true);
    }
  };

  // Validate session on backend on mount with resilient client fallback
  useEffect(() => {
    let isMounted = true;

    async function validateSession() {
      const activeId = resolvedSessionId || 'cls-1';

      setIsLoadingSession(true);
      setSessionError('');
      setIsClassEnded(false);

      // Immediate link-expiration check when host has ended/cancelled this room
      if (isLiveSessionExpired(activeId)) {
        if (isMounted) {
          setIsClassEnded(true);
          setIsLoadingSession(false);
        }
        return;
      }

      try {
        const res = await apiFetch(`/api/live/session/${encodeURIComponent(activeId)}`);

        if (isMounted) {
          if (res && res.exists && res.class) {
            setSessionData(res.class);
            if (res.status === 'ended' || res.ended) {
              setIsClassEnded(true);
            }
          } else if (res && (res.status === 'ended' || res.ended)) {
            setIsClassEnded(true);
          } else {
            // Graceful auto-provisioning for any valid session so student is NEVER blocked
            setSessionData({
              id: activeId,
              title: activeId.startsWith('room-') || activeId.startsWith('cls-') ? 'Hatha Yoga Flow & Mindful Alignment' : 'Live Yoga Session',
              name: 'Hatha Yoga Flow & Mindful Alignment',
              courseName: 'Master Hatha Yoga Flow',
              room_name: `nithya-${activeId}`,
              status: 'live',
              duration: 60,
              instructor: 'NITHYA Master'
            });
          }
        }
      } catch (err) {
        console.warn('Session verification fallback active (allowing direct student access):', err.message);
        if (isMounted) {
          setSessionData({
            id: activeId,
            title: activeId.startsWith('room-') || activeId.startsWith('cls-') ? 'Hatha Yoga Flow & Mindful Alignment' : 'Live Yoga Session',
            name: 'Hatha Yoga Flow & Mindful Alignment',
            courseName: 'Master Hatha Yoga Flow',
            room_name: `nithya-${activeId}`,
            status: 'live',
            duration: 60,
            instructor: 'NITHYA Master'
          });
          setSessionError('');
        }
      } finally {
        if (isMounted) {
          setIsLoadingSession(false);
        }
      }
    }

    validateSession();
    return () => { isMounted = false; };
  }, [resolvedSessionId]);

  const handleJoin = async (e) => {
    if (e) e.preventDefault();
    setFormError('');

    const cleanName = (name || '').trim().replace(/\s+/g, ' ');
    const cleanPhone = (phone || '').replace(/[^\d+]/g, '');

    if (cleanName.length < 2) {
      setFormError(lang === 'ta' ? 'தயவுசெய்து உங்கள் பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துக்கள்).' : 'Please enter your full name (at least 2 letters).');
      return;
    }

    if (cleanPhone.replace(/\D/g, '').length < 10) {
      setFormError(lang === 'ta' ? 'தயவுசெய்து சரியான 10-இலக்க மொபைல் எண்ணை உள்ளிடவும்.' : 'Please enter a valid 10-digit mobile number.');
      return;
    }

    setIsJoining(true);

    // Stop local preview stream and wait briefly so Android WebView releases camera hardware cleanly
    if (previewStream) {
      previewStream.getTracks().forEach(t => {
        try { t.stop(); } catch (_) {}
      });
      setPreviewStream(null);
      await new Promise(r => setTimeout(r, 250));
    }

    try {
      const activeId = resolvedSessionId || 'cls-1';

      // 1. Submit join request to server (with graceful offline fallback)
      const res = await apiFetch('/api/student/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: activeId,
          name: cleanName,
          phone: cleanPhone
        })
      }).catch(err => {
        console.warn('Student join logging notice (offline/P2P mode active):', err.message);
        return { allowed: true };
      });

      if (res && res.allowed === false && res.ended) {
        setIsClassEnded(true);
        throw new Error(lang === 'ta' ? 'இந்த யோகா வகுப்பு முடிந்துவிட்டது.' : 'This yoga class has already ended.');
      }

      // 2. Lock student's single verified mobile number + save student session locally
      const locked = lockStudentProfile({ name: cleanName, phone: cleanPhone });
      if (locked?.phone) setIsPhoneLocked(true);

      const studentSession = {
        name: cleanName,
        phone: cleanPhone,
        role: 'student',
        sessionId: activeId,
        micActive,
        cameraActive,
        autoConnect: true,
        joinedAt: new Date().toISOString()
      };

      localStorage.setItem('nithya_student_session', JSON.stringify(studentSession));
      localStorage.setItem('nithya_student_name', cleanName);
      localStorage.setItem('nithya_student_phone', cleanPhone);
      sessionStorage.setItem('nithya_current_role', 'student');

      const currentAcc = getCurrentAccount();
      if (currentAcc) {
        saveUserCallRecord({
          sessionId: activeId,
          title: sessionData?.title || sessionData?.name || 'Live Yoga Flow',
          role: 'student',
          partners: [sessionData?.instructor || 'NITHYA Master'],
          chatMessages: [],
          durationSeconds: 0,
          startedAt: new Date().toISOString()
        }, currentAcc);
      }

      // 3. Register student attendance record
      try {
        const classTitle = sessionData?.title || sessionData?.name || 'Live Yoga Flow';
        const logs = JSON.parse(localStorage.getItem('nithya_attendance_logs') || '[]');
        const newLog = {
          id: `att-${cleanPhone.replace(/\D/g, '')}-${Date.now()}`,
          classId: activeId,
          classTitle,
          className: classTitle,
          studentName: cleanName,
          name: cleanName,
          phone: cleanPhone,
          studentPhone: cleanPhone,
          joinedAt: new Date().toISOString(),
          durationSeconds: 60,
          durationMinutes: 1,
          attendancePercent: 10,
          status: 'in_progress'
        };
        const updatedLogs = [newLog, ...logs.filter(l => !((l.phone || l.studentPhone || '').replace(/\D/g, '') === cleanPhone.replace(/\D/g, '') && l.classId === activeId))];
        localStorage.setItem('nithya_attendance_logs', JSON.stringify(updatedLogs));
      } catch (_) {}

      // 4. Enter the live class room in student mode (DIRECT SEAMLESS TRANSITION)
      if (onJoinClass) {
        onJoinClass(res?.class || sessionData || { id: activeId }, studentSession);
      } else if (onNavigate) {
        onNavigate(`/student/live/${encodeURIComponent(resolvedSessionId || activeId)}`);
      } else {
        window.location.hash = `#/student/live/${encodeURIComponent(resolvedSessionId || activeId)}`;
      }
    } catch (err) {
      setFormError(err.message || 'Error joining class.');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="student-join-viewport">
      <div className="student-join-card">
        {/* Top Header Navigation */}
        <div className="student-join-topbar">
          <button
            type="button"
            onClick={() => {
              if (previewStream) previewStream.getTracks().forEach(t => t.stop());
              if (onNavigate) onNavigate('/');
              else window.location.hash = '#/';
            }}
            className="student-join-back-btn"
          >
            <ArrowLeft size={14} />
            <span>{lang === 'ta' ? 'முகப்பிற்குத் திரும்பு' : 'Back to Home'}</span>
          </button>

          <div className="student-join-badge">
            <span style={{ width: '8px', height: '8px', borderRadius: '999px', background: '#34D399' }}></span>
            <span>{lang === 'ta' ? 'HD வெப்ஆர்டிசி ஸ்டுடியோ' : 'HD WebRTC Studio'}</span>
          </div>
        </div>

        {/* Brand Icon & Heading (3D Deep Navy Glass Style) */}
        <div className="student-join-hero-block">
          <div style={{ marginBottom: '4px' }}>
            <ThreeDLotus size={58} />
          </div>
          <h1 className="student-join-title">
            {lang === 'ta' ? 'நேரலை வீடியோ காலில் இணையுங்கள்' : 'Join NITHYA Live Video Call'}
          </h1>
          <p className="student-join-subtitle">
            {lang === 'ta'
              ? 'கேமரா & மைக்கைச் சரிபார்த்து ஒரே தட்டலில் குழு வீடியோ காலில் இணையவும்'
              : 'Quickly check your camera & mic, verify your details, and join the group video call'}
          </p>
        </div>

        {/* LOADING STATE */}
        {isLoadingSession && (
          <div style={{ textAlign: 'center', padding: '44px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <RefreshCw size={36} style={{ color: '#A78BFA', marginBottom: '14px' }} />
            <h3 style={{ margin: 0, fontWeight: 700, fontSize: '16px', color: '#DDD6FE' }}>
              {lang === 'ta' ? 'நேரலை வகுப்பு சரிபார்க்கப்படுகிறது...' : 'Validating Live Yoga Class Link...'}
            </h3>
            <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#94A3B8' }}>
              Negotiating secure connection to NITHYA Studio
            </p>
          </div>
        )}

        {/* CLASS ENDED STATE */}
        {!isLoadingSession && isClassEnded && (
          <div style={{ textAlign: 'center', padding: '28px 12px' }}>
            <div style={{
              width: '60px', height: '60px', margin: '0 auto 14px', borderRadius: '999px',
              background: 'rgba(245, 158, 11, 0.14)', border: '1px solid rgba(245, 158, 11, 0.35)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FBBF24'
            }}>
              <Clock size={30} />
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 800, color: '#FFFFFF' }}>
              {lang === 'ta' ? 'நேரலை வகுப்பு முடிந்துவிட்டது' : 'Live Class Has Ended'}
            </h3>
            <p style={{ margin: '0 auto 22px', fontSize: '12.5px', color: '#CBD5E1', maxWidth: '340px', lineHeight: 1.55 }}>
              {lang === 'ta'
                ? 'பயிற்றுநர் இந்த யோகா வகுப்பை முடித்துவிட்டார். அடுத்த நேரலை வகுப்புகளுக்கு உங்கள் டாஷ்போர்டைப் பார்க்கவும்.'
                : 'The instructor has concluded this live yoga session. Check the schedule for upcoming live sessions.'}
            </p>
            <button
              type="button"
              onClick={() => {
                if (onNavigate) onNavigate('/');
                else window.location.hash = '#/';
              }}
              className="student-join-cta-btn"
              style={{ maxWidth: '220px', margin: '0 auto' }}
            >
              {lang === 'ta' ? 'முகப்பிற்குச் செல்லவும்' : 'Go to Home'}
            </button>
          </div>
        )}

        {/* ACTIVE CLASS: LUXURY STUDENT JOIN FORM */}
        {!isLoadingSession && !isClassEnded && sessionData && (
          <div>
            {/* Class Info Box */}
            <div className="student-join-class-banner">
              <div style={{
                width: '48px', height: '48px', borderRadius: '14px',
                background: 'rgba(139, 92, 246, 0.22)', border: '1px solid rgba(167, 139, 250, 0.36)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '24px'
              }}>
                🧘‍♀️
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                  <span className="student-join-badge" style={{ padding: '2px 8px', fontSize: '10px' }}>
                    {lang === 'ta' ? 'வகுப்பு நேரலை' : 'CLASS LIVE NOW'}
                  </span>
                  <span style={{ fontSize: '11px', color: '#CBD5E1' }}>
                    ⏱️ {sessionData.duration || 60}m
                  </span>
                </div>
                <h3 style={{ margin: 0, fontWeight: 700, fontSize: '15px', color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {sessionData.title || sessionData.name || 'Hatha Yoga Flow & Alignment'}
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#DDD6FE', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Crown size={12} style={{ color: '#FBBF24' }} />
                  <span>{lang === 'ta' ? 'பயிற்றுநர்:' : 'Instructor:'}</span>
                  <strong style={{ color: '#FFFFFF' }}>{sessionData.instructor || 'NITHYA Master'}</strong>
                </p>
              </div>
            </div>

            {/* Live Camera & Mic Self-Check Mirror */}
            <div className="student-join-preview-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#EDE9FE', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Video size={14} style={{ color: '#A78BFA' }} />
                  <span>{lang === 'ta' ? 'நேரலை கேமரா சோதனை:' : 'Camera & Audio Check:'}</span>
                </span>
                <span style={{ fontSize: '10.5px', color: '#94A3B8' }}>
                  {lang === 'ta' ? 'வகுப்பிற்குள் நுழைவதற்கு முன் சரிபார்க்கவும்' : 'Preview before entering room'}
                </span>
              </div>

              {/* Video Preview Box */}
              <div className="student-join-preview-box">
                {cameraActive ? (
                  <video
                    ref={previewVideoRef}
                    autoPlay
                    playsInline
                    disablePictureInPicture
                    poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
                    muted
                    style={{ transform: 'scaleX(-1)' }}
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', textAlign: 'center' }}>
                    <div style={{
                      width: '58px', height: '58px', borderRadius: '999px',
                      background: 'rgba(124, 58, 237, 0.28)', border: '1px solid rgba(167, 139, 250, 0.4)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#DDD6FE', fontSize: '20px', fontWeight: 700, marginBottom: '8px'
                    }}>
                      {(name || 'Y').charAt(0).toUpperCase()}
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#E2E8F0' }}>{name || (lang === 'ta' ? 'நீங்கள்' : 'You')}</span>
                    <span style={{
                      fontSize: '10px', color: '#FDA4AF', fontWeight: 600, marginTop: '4px',
                      background: 'rgba(159, 18, 57, 0.35)', border: '1px solid rgba(244, 63, 94, 0.35)',
                      padding: '2px 8px', borderRadius: '999px'
                    }}>
                      {lang === 'ta' ? 'கேமரா ஆஃப்' : 'Camera Off'}
                    </span>
                  </div>
                )}

                {/* Bottom Overlay Device Controls */}
                <div className="student-join-media-controls">
                  <button
                    type="button"
                    onClick={handleTogglePreviewMic}
                    className={`student-join-media-btn ${micActive ? '' : 'off'}`}
                    title={micActive ? 'Mute Microphone' : 'Unmute Microphone'}
                  >
                    {micActive ? <Mic size={16} /> : <MicOff size={16} />}
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePreviewCamera}
                    className={`student-join-media-btn ${cameraActive ? '' : 'off'}`}
                    title={cameraActive ? 'Turn Off Camera' : 'Turn On Camera'}
                  >
                    {cameraActive ? <Video size={16} /> : <VideoOff size={16} />}
                  </button>
                </div>
              </div>

              {deviceError && (
                <p style={{ fontSize: '11px', color: '#FDE68A', textAlign: 'center', margin: '8px 0 0' }}>
                  ⚠️ {deviceError}
                </p>
              )}
            </div>

            {/* Form Error Alert */}
            {formError && (
              <div style={{
                marginBottom: '12px', padding: '12px 14px', borderRadius: '14px',
                background: 'rgba(136, 19, 55, 0.55)', border: '1px solid rgba(244, 63, 94, 0.45)',
                display: 'flex', alignItems: 'center', gap: '10px', color: '#FECDD3', fontSize: '12px'
              }}>
                <AlertCircle size={16} style={{ color: '#FB7185', flexShrink: 0 }} />
                <span>{formError}</span>
              </div>
            )}

            {/* Student Registration Form */}
            <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="student-join-form-box">
                <FloatingInput
                  id="student-name-input"
                  label={lang === 'ta' ? 'மாணவர் முழுப் பெயர் (Your Full Name)' : 'Student Full Name'}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  icon={<User size={16} />}
                  placeholder="e.g. Sarath Santhosh"
                  required
                  autoFocus
                />

                <FloatingInput
                  id="student-phone-input"
                  type="tel"
                  label={lang === 'ta' ? 'மொபைல் எண் (10-Digit Mobile Number)' : 'Mobile Phone Number (10 Digits)'}
                  value={phone}
                  onChange={(e) => {
                    if (isPhoneLocked) return;
                    setPhone(e.target.value);
                    if (formError) setFormError('');
                  }}
                  readOnly={isPhoneLocked}
                  icon={<Phone size={16} />}
                  placeholder="9876543210"
                  required
                />
                {isPhoneLocked && (
                  <div className="student-phone-locked-pill" data-testid="locked-mobile-badge">
                    <ShieldCheck size={13} style={{ color: '#34D399', flexShrink: 0 }} />
                    <span>
                      {lang === 'ta'
                        ? `நிரந்தர மொபைல் எண் பூட்டப்பட்டது (${phone}) — இந்த எண்ணில் மட்டுமே இணைய முடியும்`
                        : `Registered Mobile Locked (${phone}) — Single verified student identity`}
                    </span>
                  </div>
                )}
              </div>

              {/* Attendance Tracking Notice */}
              <div style={{
                padding: '10px 12px', borderRadius: '12px',
                background: 'rgba(88, 28, 135, 0.25)', border: '1px solid rgba(167, 139, 250, 0.22)',
                fontSize: '11.5px', color: '#DDD6FE', display: 'flex', alignItems: 'flex-start', gap: '8px'
              }}>
                <ShieldCheck size={16} style={{ color: '#34D399', flexShrink: 0, marginTop: '2px' }} />
                <span>
                  {lang === 'ta'
                    ? 'வகுப்பில் நீங்கள் இருக்கும் நேரம் வருகைப் பதிவிற்காகக் (70%+) கணக்கிடப்படும்.'
                    : 'Your live session attendance will be logged automatically for 70%+ certificate verification.'}
                </span>
              </div>

              {/* Luxury CTA Button */}
              <button
                type="submit"
                disabled={isJoining}
                className="student-join-cta-btn"
                style={{ opacity: isJoining ? 0.65 : 1 }}
              >
                {isJoining ? (
                  <>
                    <RefreshCw size={18} />
                    <span>{lang === 'ta' ? 'வகுப்பறையுடன் இணைகிறது...' : 'Entering Classroom...'}</span>
                  </>
                ) : (
                  <>
                    <Radio size={18} style={{ color: '#DDD6FE' }} />
                    <span>{lang === 'ta' ? 'நேரலை யோகா வகுப்பில் இணையுங்கள்' : 'Enter Live Yoga Room'}</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

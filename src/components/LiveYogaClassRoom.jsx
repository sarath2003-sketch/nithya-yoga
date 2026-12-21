import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Room,
  RoomEvent,
  VideoPresets,
  ConnectionState,
  Track
} from 'livekit-client';
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  Share2,
  Users,
  MessageSquare,
  PhoneOff,
  Sparkles,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Radio,
  Settings,
  ShieldCheck,
  Award,
  AlertCircle,
  RefreshCw,
  Send,
  Hand,
  CheckCircle2,
  HelpCircle,
  Layers,
  Crown,
  Copy,
  Check,
  FileText,
  Download,
  FlipHorizontal,
  SwitchCamera,
  Trash2,
  ArrowRight,
  LayoutGrid,
  X
} from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';
import { ThreeDLotus, ThreeDBell, ThreeDHeart } from './ThreeDIcons';
import { apiFetch, getApiBaseUrl, setApiBaseUrl, getProductionLiveUrl } from '../utils/api';
import { loadStorage, saveStorage } from '../utils/storage';
import { getCurrentAccount } from '../utils/accounts';
import { markLiveSessionExpired, isLiveSessionExpired, saveUserCallRecord } from '../utils/userHistory';
import { Peer } from 'peerjs';

const TRANSPARENT_VIDEO_POSTER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const LIVE_POSE_GUIDES = {
  'Seated Breath': {
    en: 'Spine tall • Relax shoulders • Smooth nasal breath',
    ta: 'முதுகு நிமிர்ந்து • தோள்கள் தளர்வாக • சீரான மூச்சு',
    holdSec: 45
  },
  'Surya Flow': {
    en: 'Sync each stretch with full inhale & exhale',
    ta: 'ஒவ்வொரு அசைவையும் ஆழமான மூச்சோடு இணைக்கவும்',
    holdSec: 60
  },
  'Tree Pose': {
    en: 'Fix gaze ahead • Avoid pressing heel directly on knee',
    ta: 'முன்னால் கவனத்தை நிறுத்தவும் • முழங்காலில் அழுத்த வேண்டாம்',
    holdSec: 30
  },
  'Warrior II': {
    en: 'Square hips open • Front knee stacked above ankle',
    ta: 'இடுப்பு நேராக • முழங்கால் கணுக்காலுக்கு மேலே இருக்கட்டும்',
    holdSec: 30
  },
  'Cobra Flow': {
    en: 'Elbows hugging ribs • Open chest gently without strain',
    ta: 'கை முட்டிகள் அருகில் • நெஞ்சை மெதுவாக உயர்த்தவும்',
    holdSec: 30
  },
  'Savasana': {
    en: 'Palms facing sky • Total release from crown to toes',
    ta: 'உள்ளங்கைகள் வான் நோக்கி • முழு உடலும் ஓய்வாக',
    holdSec: 90
  }
};

const LIVE_AMBIENCE_TRACKS = [
  { id: 'off', icon: '🔇', en: 'Audio Off', ta: 'ஒலி நிறுத்து' },
  { id: 'om', icon: '🕉️', en: 'Om 136Hz', ta: 'ஓம் ஒலி' },
  { id: 'bowl', icon: '🔔', en: '432Hz Bowl', ta: '432Hz இசை' },
  { id: 'rain', icon: '🌧️', en: 'Soft Rain', ta: 'மென்மழை' }
];

const BREATH_CADENCE_STEPS = [
  { key: 'inhale', dur: 4, en: 'Inhale Slowly', ta: 'மெதுவாக மூச்சிழுக்கவும்' },
  { key: 'hold', dur: 4, en: 'Hold Gently', ta: 'நிறுத்தவும்' },
  { key: 'exhale', dur: 6, en: 'Exhale & Release', ta: 'மெதுவாக மூச்சுவிடவும்' }
];

// Single Participant Video Tile with real track attachment
function ParticipantTile({
  participant,
  isLocal = false,
  isSpotlight = false,
  isSpeaking = false,
  isLocalMicOn = true,
  isLocalVideoOn = true,
  isMirrored = true,
  isHandRaised = false,
  videoFitMode = 'contain',
  remoteMediaState = null,
  lang = 'en',
  onPin
}) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const [hasVideo, setHasVideo] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [hasRealVideoFrame, setHasRealVideoFrame] = useState(false);
  const [videoTrack, setVideoTrack] = useState(null);
  const [audioTrack, setAudioTrack] = useState(null);

  // Attach / Detach tracks
  useEffect(() => {
    if (!participant) return;

    const updateTracks = () => {
      // Find camera track publication
      const videoPub = Array.from(participant.videoTrackPublications?.values() || [])
        .find(pub => pub.source === Track?.Source?.Camera || pub.track?.kind === 'video');
      
      const audioPub = Array.from(participant.audioTrackPublications?.values() || [])
        .find(pub => pub.source === Track?.Source?.Microphone || pub.track?.kind === 'audio');

      const vTrack = videoPub?.track;
      const aTrack = audioPub?.track;

      setVideoTrack(vTrack || null);
      setAudioTrack(aTrack || null);
      setHasVideo(Boolean(vTrack && !vTrack.isMuted));
      setHasAudio(Boolean(aTrack && !aTrack.isMuted));
    };

    updateTracks();

    const onTrackMuted = () => updateTracks();
    const onTrackUnmuted = () => updateTracks();
    const onTrackSubscribed = () => updateTracks();
    const onTrackUnsubscribed = () => updateTracks();

    if (typeof participant.on === 'function') {
      participant.on('trackMuted', onTrackMuted);
      participant.on('trackUnmuted', onTrackUnmuted);
      participant.on('trackSubscribed', onTrackSubscribed);
      participant.on('trackUnsubscribed', onTrackUnsubscribed);
      participant.on('localTrackPublished', onTrackSubscribed);
      participant.on('localTrackUnpublished', onTrackUnsubscribed);

      return () => {
        try {
          participant.off('trackMuted', onTrackMuted);
          participant.off('trackUnmuted', onTrackUnmuted);
          participant.off('trackSubscribed', onTrackSubscribed);
          participant.off('trackUnsubscribed', onTrackUnsubscribed);
          participant.off('localTrackPublished', onTrackSubscribed);
          participant.off('localTrackUnpublished', onTrackUnsubscribed);
        } catch (e) {}
      };
    }
  }, [participant]);

  // Attach video to DOM (both LiveKit videoTrack and native MediaStream)
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    // Enforce inline playback. ONLY mute local stream to prevent echo; NEVER mute remote participant!
    el.muted = Boolean(isLocal);
    el.defaultMuted = Boolean(isLocal);
    el.playsInline = true;
    try {
      if (isLocal) {
        el.setAttribute('muted', '');
      } else {
        el.removeAttribute('muted');
      }
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', 'true');
      el.setAttribute('x5-playsinline', 'true');
    } catch (e) {}

    const syncVideoDimensions = () => {
      try {
        const w = el.videoWidth || 0;
        const h = el.videoHeight || 0;
        // Dummy keep-alive canvas streams are 16x16; real camera streams are > 24px
        setHasRealVideoFrame(w > 24 && h > 24);
        if (w > 0 && el.paused) {
          el.play().catch(() => {});
        }
      } catch (_) {}
    };

    el.addEventListener('loadedmetadata', syncVideoDimensions);
    el.addEventListener('resize', syncVideoDimensions);
    el.addEventListener('playing', syncVideoDimensions);

    // Light dimension check while track is upgrading from 16x16 keep-alive -> live HD camera via replaceTrack
    let pollTimer = null;
    if (participant?.stream && participant.stream.getVideoTracks().some(t => t.enabled !== false && t.readyState !== 'ended')) {
      pollTimer = setInterval(() => {
        if ((el.videoWidth || 0) > 24 && (el.videoHeight || 0) > 24) {
          setHasRealVideoFrame(true);
          if (el.paused) el.play().catch(() => {});
          if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
          }
        }
      }, 450);
    }

    if (videoTrack) {
      videoTrack.attach(el);
      syncVideoDimensions();
      return () => {
        if (pollTimer) clearInterval(pollTimer);
        el.removeEventListener('loadedmetadata', syncVideoDimensions);
        el.removeEventListener('resize', syncVideoDimensions);
        el.removeEventListener('playing', syncVideoDimensions);
        try {
          videoTrack.detach(el);
        } catch (e) {}
      };
    } else if (participant?.stream) {
      if (el.srcObject !== participant.stream) {
        el.srcObject = participant.stream;
      }
      el.play().catch(() => {});
      const checkTracks = () => {
        const vTrack = participant.stream.getVideoTracks()[0];
        const aTrack = participant.stream.getAudioTracks()[0];
        setHasVideo(Boolean(vTrack && vTrack.enabled && vTrack.readyState !== 'ended'));
        setHasAudio(Boolean(aTrack && aTrack.enabled && aTrack.readyState !== 'ended'));
        syncVideoDimensions();
      };
      checkTracks();
      participant.stream.addEventListener('addtrack', checkTracks);
      participant.stream.addEventListener('removetrack', checkTracks);
      return () => {
        if (pollTimer) clearInterval(pollTimer);
        el.removeEventListener('loadedmetadata', syncVideoDimensions);
        el.removeEventListener('resize', syncVideoDimensions);
        el.removeEventListener('playing', syncVideoDimensions);
        try {
          participant.stream.removeEventListener('addtrack', checkTracks);
          participant.stream.removeEventListener('removetrack', checkTracks);
        } catch (_) {}
      };
    }

    setHasRealVideoFrame(false);
    return () => {
      if (pollTimer) clearInterval(pollTimer);
      el.removeEventListener('loadedmetadata', syncVideoDimensions);
      el.removeEventListener('resize', syncVideoDimensions);
      el.removeEventListener('playing', syncVideoDimensions);
    };
  }, [videoTrack, participant?.stream, isLocalVideoOn, isLocal, remoteMediaState?.isVideoOn]);

  // Attach audio for remote participants to DOM
  useEffect(() => {
    const el = audioRef.current;
    if (el && !isLocal) {
      el.muted = false;
      el.volume = 1;
      if (audioTrack) {
        audioTrack.attach(el);
        return () => {
          try {
            audioTrack.detach(el);
          } catch (e) {}
        };
      } else if (participant?.stream) {
        if (el.srcObject !== participant.stream) {
          el.srcObject = participant.stream;
        }
        el.play().catch(() => {});
        const retryPlay = () => {
          el.muted = false;
          el.volume = 1;
          el.play().catch(() => {});
        };
        participant.stream.addEventListener('addtrack', retryPlay);
        return () => {
          try { participant.stream.removeEventListener('addtrack', retryPlay); } catch (_) {}
        };
      }
    }
  }, [audioTrack, participant?.stream, isLocal, remoteMediaState?.isMicOn]);

  // Meta info from metadata JSON
  let meta = {};
  try {
    if (participant.metadata) meta = JSON.parse(participant.metadata);
  } catch (e) {}

  const isInstructor = meta.role === 'instructor' || participant.isInstructor || participant.role === 'instructor' || participant.identity?.includes('instructor');
  const displayName = participant.name || participant.displayName || participant.identity || (isLocal ? (lang === 'ta' ? 'நீங்கள்' : 'You') : (lang === 'ta' ? 'மாணவர்' : 'Student'));
  const initial = displayName.charAt(0).toUpperCase();

  const hasVideoTracks = Boolean(
    participant?.stream &&
    participant.stream.getVideoTracks().length > 0 &&
    participant.stream.getVideoTracks().some(t => t.enabled !== false && t.readyState !== 'ended')
  );

  const remoteAllowsVideo = !remoteMediaState || remoteMediaState.isVideoOn !== false;
  const remoteAllowsAudio = !remoteMediaState || remoteMediaState.isMicOn !== false;

  const effectiveHasVideo = isLocal
    ? Boolean(isLocalVideoOn && (videoTrack || hasVideoTracks))
    : Boolean(videoTrack || (remoteAllowsVideo && hasVideoTracks && hasRealVideoFrame));
  const effectiveHasAudio = isLocal
    ? isLocalMicOn
    : Boolean(remoteAllowsAudio && (hasAudio || participant?.stream?.getAudioTracks()?.some(t => t.enabled !== false && t.readyState !== 'ended')));

  const shouldDecodeHidden = !effectiveHasVideo && !isLocal && remoteAllowsVideo && hasVideoTracks;
  const videoStyle = effectiveHasVideo
    ? {
        display: 'block',
        opacity: 1,
        objectFit: videoFitMode || 'contain',
        width: '100%',
        height: '100%',
        background: '#0B0819'
      }
    : shouldDecodeHidden
      ? {
          position: 'absolute',
          inset: 0,
          width: '2px',
          height: '2px',
          opacity: 0,
          pointerEvents: 'none',
          zIndex: -1
        }
      : {
          display: 'none',
          width: '100%',
          height: '100%',
          background: '#0B0819'
        };

  return (
    <div
      className={`livekit-participant-card ${isSpotlight ? 'is-spotlight' : ''} ${isSpeaking ? 'is-speaking' : ''} ${isLocal ? 'is-local' : ''}`}
      onClick={onPin}
      title={isSpotlight ? undefined : `Click to spotlight ${displayName}`}
    >
      {/* Video element - hidden / poster-safe when camera is off so Android WebView never shows a play icon */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        poster={TRANSPARENT_VIDEO_POSTER}
        disablePictureInPicture
        webkit-playsinline="true"
        x5-playsinline="true"
        muted={Boolean(isLocal)}
        className={`participant-video-stream ${effectiveHasVideo ? 'visible' : 'hidden'} ${isLocal && isMirrored ? 'is-mirrored' : ''}`}
        style={videoStyle}
        onClick={(e) => {
          if (e.target && typeof e.target.play === 'function') {
            e.target.play().catch(() => {});
          }
        }}
      />

      {/* Hidden audio element for remote stream */}
      {!isLocal && <audio ref={audioRef} autoPlay playsInline />}

      {/* Google Meet Avatar Fallback when camera is off */}
      {!effectiveHasVideo && (
        <div className="participant-avatar-fallback">
          <div className="participant-ambient-orbit-bg" aria-hidden="true"></div>
          <div className="avatar-orb-glow"></div>
          <div className="avatar-circle">
            <span>{initial}</span>
          </div>
          <span className="avatar-fallback-name">{displayName}</span>
          <span className="avatar-status-pill">
            {isLocal ? (lang === 'ta' ? 'கேமரா ஆஃப்' : 'Camera Off') : (lang === 'ta' ? 'கேமரா ஆஃப் (ஆடியோ)' : 'Camera Off (Audio)')}
          </span>
        </div>
      )}

      {/* Top-Left Raised Hand Indicator Badge */}
      {isHandRaised && (
        <div className="tile-hand-raised-pill" title={lang === 'ta' ? 'கை உயர்த்தப்பட்டுள்ளது' : 'Hand Raised'}>
          <span>✋</span>
          <span>{lang === 'ta' ? 'கை உயர்வு' : 'Hand'}</span>
        </div>
      )}

      {/* Top-Right Red Mic Muted Badge */}
      {!effectiveHasAudio && (
        <div
          style={{
            position: 'absolute',
            top: '10px',
            right: '10px',
            width: '26px',
            height: '26px',
            borderRadius: '999px',
            background: '#EF4444',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 10px rgba(239, 68, 68, 0.45)',
            zIndex: 20,
            pointerEvents: 'none'
          }}
          title={lang === 'ta' ? 'மைக் மியூட் செய்யப்பட்டுள்ளது' : 'Microphone is muted'}
        >
          <MicOff size={13} />
        </div>
      )}

      {/* Bottom-Left Participant Name Pill (hidden on Spotlight since stage badge shows it) */}
      {!isSpotlight && (
        <div
          style={{
            position: 'absolute',
            bottom: '8px',
            left: '8px',
            maxWidth: 'calc(100% - 16px)',
            padding: '3px 9px',
            borderRadius: '999px',
            background: 'rgba(10, 12, 26, 0.78)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            color: '#FFFFFF',
            fontSize: '11px',
            fontWeight: 600,
            zIndex: 20,
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
            overflow: 'hidden'
          }}
        >
          {isInstructor && <Crown size={11} style={{ color: '#FBBF24', flexShrink: 0 }} />}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{displayName}</span>
          {isLocal && <span style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.75)' }}>({lang === 'ta' ? 'நீங்கள்' : 'You'})</span>}
          {isInstructor && (
            <span style={{ padding: '1px 5px', borderRadius: '6px', background: 'rgba(139, 92, 246, 0.45)', color: '#EDE9FE', fontSize: '9px', fontWeight: 700 }}>
              Host
            </span>
          )}
        </div>
      )}

      {/* Active speaker breathing aura */}
      {isSpeaking && <div className="speaking-aura-ring"></div>}
    </div>
  );
}

export default function LiveYogaClassRoom({
  activeClass,
  user,
  sessionId,
  isTeacherMode,
  onLeaveClass,
  onRecordAttendance,
  onNavigateAdmin,
  onLiveStageChange,
  lang = 'en'
}) {
  const [room, setRoom] = useState(null);
  const [connectionState, setConnectionState] = useState('idle'); // idle | connecting | connected | reconnecting | error | disconnected
  const [errorMessage, setErrorMessage] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);

  // Backend URL & LiveKit credentials form state
  const [backendUrl, setBackendUrlState] = useState(() => getApiBaseUrl());
  const [testBackendStatus, setTestBackendStatus] = useState('idle'); // 'idle' | 'testing' | 'success' | 'error'
  const [configUrl, setConfigUrl] = useState('');
  const [configApiKey, setConfigApiKey] = useState('');
  const [configApiSecret, setConfigApiSecret] = useState('');
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  // Participants & Media state
  const [participants, setParticipants] = useState([]);
  const [activeSpeakers, setActiveSpeakers] = useState([]);
  const [isMicOn, setIsMicOn] = useState(() => {
    try {
      const ss = JSON.parse(localStorage.getItem('nithya_student_session') || 'null');
      if (ss && typeof ss.micActive === 'boolean' && !isTeacherMode) return ss.micActive;
    } catch (_) {}
    return true;
  });
  const [isVideoOn, setIsVideoOn] = useState(() => {
    try {
      const ss = JSON.parse(localStorage.getItem('nithya_student_session') || 'null');
      if (ss && typeof ss.cameraActive === 'boolean' && !isTeacherMode) return ss.cameraActive;
    } catch (_) {}
    return true;
  });
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [layoutMode, setLayoutMode] = useState('split'); // 'split' (WhatsApp double screen) | 'spotlight'
  const [spotlightParticipantId, setSpotlightParticipantId] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showParticipantsDrawer, setShowParticipantsDrawer] = useState(false);
  const [showChatDrawer, setShowChatDrawer] = useState(false);

  // Tab & Session identity
  const tabIdRef = useRef((() => {
    let t = null;
    try {
      t = sessionStorage.getItem('nithya_live_tab_id');
      if (!t) {
        t = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        sessionStorage.setItem('nithya_live_tab_id', t);
      }
    } catch (_) {
      t = `tab-${Date.now()}`;
    }
    return t;
  })());

  // Course Name & Backend Session Status
  const [courseName, setCourseName] = useState(() => activeClass?.courseName || activeClass?.course_name || 'Morning Yoga Flow');
  const [teacherOnline, setTeacherOnline] = useState(Boolean(isTeacherMode));
  const [connectedHostName, setConnectedHostName] = useState('');
  const [teacherGraceRemaining, setTeacherGraceRemaining] = useState(null);
  const [backendActiveCount, setBackendActiveCount] = useState(0);
  const [backendStudentCount, setBackendStudentCount] = useState(0);

  // Active unique room session ID & Share Modal state
  const [activeRoomSessionId, setActiveRoomSessionId] = useState(() => {
    if (sessionId) return sessionId;
    try {
      const params = new URLSearchParams(window.location.search);
      const liveParam = params.get('live') || params.get('room');
      if (liveParam) return liveParam;
    } catch (_) {}
    return activeClass?.id || 'live-session';
  });
  const [showShareModal, setShowShareModal] = useState(false);
  const [sessionStage, setSessionStage] = useState('idle'); // 'idle' | 'ready' | 'connecting' | 'live' | 'ended'
  const [isMediaLoading, setIsMediaLoading] = useState(false);
  const [mediaErrorMsg, setMediaErrorMsg] = useState('');

  // Detect mobile web browser to provide Smart App Handoff option
  const isMobileWebBrowser = typeof window !== 'undefined' && 
    !window.AndroidNativeUpdater && 
    window.location.protocol !== 'capacitor:' && 
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  const handleLaunchNativeApp = () => {
    const classId = activeRoomSessionId || activeClass?.id || 'live-session';
    const intentUrl = `intent://sarath2003-sketch.github.io/nithya-yoga/?live=${encodeURIComponent(classId)}&join=student#Intent;scheme=https;package=com.nithya.yoga;end`;
    const customScheme = `nithyayoga://live?id=${encodeURIComponent(classId)}&join=student`;
    try {
      window.location.href = customScheme;
      setTimeout(() => {
        window.location.href = intentUrl;
      }, 400);
    } catch (_) {
      window.location.href = intentUrl;
    }
  };

  // Hardware-aware Lobby Mic & Video Toggles
  const handleLobbyToggleMic = async () => {
    setMediaErrorMsg('');
    if (isMicOn) {
      setIsMicOn(false);
      return;
    }
    setIsMediaLoading(true);
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error(lang === 'ta' ? 'உங்கள் உலாவியில் மைக் ஆதரிக்கப்படவில்லை' : 'Audio capture not supported in this browser');
      }
      const testStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      testStream.getTracks().forEach(t => t.stop());
      setIsMicOn(true);
      setMediaErrorMsg('');
    } catch (err) {
      setIsMicOn(false);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMediaErrorMsg(lang === 'ta' 
          ? 'மைக் அணுகல் மறுக்கப்பட்டது. உங்கள் உலாவி அமைப்புகளில் மைக்கை அனுமதிக்கவும்.' 
          : 'Microphone permission denied. Please allow microphone access in browser settings.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setMediaErrorMsg(lang === 'ta' 
          ? 'மைக் சாதனம் எதுவும் கண்டறியப்படவில்லை.' 
          : 'No microphone found on this device.');
      } else {
        setMediaErrorMsg(err.message || (lang === 'ta' ? 'மைக்கை இயக்குவதில் பிழை ஏற்பட்டது' : 'Failed to enable microphone'));
      }
    } finally {
      setIsMediaLoading(false);
    }
  };

  const handleLobbyToggleVideo = async () => {
    setMediaErrorMsg('');
    if (isVideoOn) {
      setIsVideoOn(false);
      return;
    }
    setIsMediaLoading(true);
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error(lang === 'ta' ? 'உங்கள் உலாவியில் கேமரா ஆதரிக்கப்படவில்லை' : 'Video capture not supported in this browser');
      }
      const testStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      testStream.getTracks().forEach(t => t.stop());
      setIsVideoOn(true);
      setMediaErrorMsg('');
    } catch (err) {
      setIsVideoOn(false);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMediaErrorMsg(lang === 'ta' 
          ? 'கேமரா அணுகல் மறுக்கப்பட்டது. உங்கள் உலாவி அமைப்புகளில் கேமராவை அனுமதிக்கவும்.' 
          : 'Camera permission denied. Please allow camera access in browser settings.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setMediaErrorMsg(lang === 'ta' 
          ? 'கேமரா சாதனம் எதுவும் கண்டறியப்படவில்லை.' 
          : 'No camera found on this device.');
      } else {
        setMediaErrorMsg(err.message || (lang === 'ta' ? 'கேமராவை இயக்குவதில் பிழை ஏற்பட்டது' : 'Failed to enable camera'));
      }
    } finally {
      setIsMediaLoading(false);
    }
  };

  // Role: Teacher if authenticated token or trainer role; Student otherwise (strict role separation)
  const checkIsInstructor = () => {
    if (isTeacherMode === true) return true;
    if (isTeacherMode === false) return false;
    try {
      const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      if (params && (params.get('join') === 'student' || params.get('role') === 'student' || Boolean(params.get('invite')))) {
        return false;
      }
      const activeRole = typeof localStorage !== 'undefined' ? localStorage.getItem('nithya_active_role') : null;
      const savedAcc = getCurrentAccount();
      if (savedAcc && activeRole !== 'student') {
        return true;
      }
      if (activeRole === 'student') return false;
      const studentSession = typeof localStorage !== 'undefined' ? localStorage.getItem('nithya_student_session') : null;
      if (studentSession && activeRole !== 'instructor') return false;
      const hasTeacherToken = typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('nithya_teacher_token') || localStorage.getItem('nithya_admin_token') || localStorage.getItem('nithya_trainer_token'));
      return Boolean(hasTeacherToken && (activeRole === 'instructor' || user?.role === 'trainer' || user?.isInstructor || isTeacherMode));
    } catch (_) {}
    return false;
  };

  const [isInstructorRole, setIsInstructorRole] = useState(checkIsInstructor);

  useEffect(() => {
    setIsInstructorRole(checkIsInstructor());
  }, [user]);

  const handleSwitchToStudentView = () => {
    setIsInstructorRole(false);
    try {
      localStorage.setItem('nithya_active_role', 'student');
    } catch (_) {}
  };
  const [classEndedNotice, setClassEndedNotice] = useState(false);
  const [handAlertMsg, setHandAlertMsg] = useState('');

  const handleDeleteLiveStudent = (studentPhone) => {
    if (!studentPhone) return;
    const cleanP = String(studentPhone).replace(/\D/g, '');
    try {
      const stored = JSON.parse(localStorage.getItem('nithya_live_participants') || '[]');
      const filtered = stored.filter(p => (p.phone || '').replace(/\D/g, '') !== cleanP);
      localStorage.setItem('nithya_live_participants', JSON.stringify(filtered));
      setConnectedStudentsList(filtered);
    } catch (_) {}
    try {
      const logs = JSON.parse(localStorage.getItem('nithya_attendance_logs') || '[]');
      const filteredLogs = logs.filter(l => (l.phone || l.studentPhone || '').replace(/\D/g, '') !== cleanP);
      localStorage.setItem('nithya_attendance_logs', JSON.stringify(filteredLogs));
    } catch (_) {}
  };

  const handleClearLiveRegister = () => {
    if (!window.confirm(lang === 'ta' ? 'அனைத்து டெஸ்ட் மாணவர் வருகைப் பதிவுகளையும் நீக்க விரும்புகிறீர்களா?' : 'Clear all test participants in register?')) return;
    try {
      localStorage.setItem('nithya_live_participants', JSON.stringify([]));
      localStorage.setItem('nithya_attendance_logs', JSON.stringify([]));
      setConnectedStudentsList([]);
    } catch (_) {}
  };

  // Local WebRTC media stream and mode
  const [localStream, setLocalStream] = useState(null);
  const [screenStream, setScreenStream] = useState(null);
  const [studioMode, setStudioMode] = useState('auto'); // 'livekit' | 'webrtc'
  // Camera Mirroring & Facing Mode State (Natural mirror default for selfie yoga view)
  const [isMirrored, setIsMirrored] = useState(true);
  const [cameraFacing, setCameraFacing] = useState('user'); // 'user' (front) | 'environment' (back)
  const [copiedLink, setCopiedLink] = useState(false);
  const [showAttendanceDrawer, setShowAttendanceDrawer] = useState(false);
  const [reconnectCount, setReconnectCount] = useState(0);
  const [isSimulatingDisconnect, setIsSimulatingDisconnect] = useState(false);
  // Pure live state: strictly genuine students, no dummy data
  const [connectedStudentsList, setConnectedStudentsList] = useState([]);

  // PeerJS Multi-Device WebRTC Live Video & Data Streams
  const [teacherStream, setTeacherStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [remoteMediaStates, setRemoteMediaStates] = useState({});
  const peerInstanceRef = useRef(null);
  const activeConnsRef = useRef([]);
  const activeCallsRef = useRef([]);
  const currentCallRef = useRef(null);
  const localStreamRef = useRef(null);
  localStreamRef.current = localStream;
  const isMicOnRef = useRef(isMicOn);
  isMicOnRef.current = isMicOn;
  const isVideoOnRef = useRef(isVideoOn);
  isVideoOnRef.current = isVideoOn;
  const dummyTracksRef = useRef({ video: null, audio: null, audioCtx: null });
  const [videoFitMode, setVideoFitMode] = useState('contain'); // 'contain' for full-body uncropped posture | 'cover' for cropped fill

  // Class session timer
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [hasAttendanceRecorded, setHasAttendanceRecorded] = useState(false);

  // In-room LiveKit WebRTC Data Chat & Sidebar Tab
  const [showChat, setShowChat] = useState(false);
  const [activeSidebarTab, setActiveSidebarTab] = useState('participants');
  const [isRecording, setIsRecording] = useState(false);
  const [showAsanaGuide, setShowAsanaGuide] = useState(false);
  const [showToolMenu, setShowToolMenu] = useState(false);
  const chatStreamRef = useRef(null);

  const handleToggleRecord = () => {
    setIsRecording(prev => !prev);
    try {
      audioEngine.playNote('high');
    } catch (_) {}
  };

  const [chatMessages, setChatMessages] = useState([
    {
      id: 'msg-welcome',
      sender: 'NITHYA Yoga Bot',
      text: lang === 'ta' ? 'நேரலை வகுப்பிற்கு நல்வரவு! வகுப்பு அரட்டை நேரலையில் உள்ளது.' : 'Welcome to Live Yoga Class! Class chat is active.',
      time: 'Just now',
      isSystem: true
    }
  ]);
  const [chatInput, setChatInput] = useState('');

  // Raised hand, live reactions, yoga pose cue & call-history timestamp tracking
  const [raisedHands, setRaisedHands] = useState(new Set());
  const [reactionOverlay, setReactionOverlay] = useState(null);
  const [livePoseCue, setLivePoseCue] = useState('Seated Breath');
  const callStartIsoRef = useRef('');
  const containerRef = useRef(null);
  const [livePollVotes, setLivePollVotes] = useState({ perfect: 1, slower: 0, deeper: 0 });
  const [myPollVote, setMyPollVote] = useState('');
  const [showBreathPacer, setShowBreathPacer] = useState(false);
  const [breathTick, setBreathTick] = useState(0);
  const [poseTimerRemaining, setPoseTimerRemaining] = useState(45);
  const [poseTimerRunning, setPoseTimerRunning] = useState(false);
  const [liveAmbience, setLiveAmbience] = useState('off');
  const [showQaComposer, setShowQaComposer] = useState(false);
  const [qaDraft, setQaDraft] = useState('');
  const [pinnedQuestion, setPinnedQuestion] = useState(null);

  // Breath cadence ticker (4s Inhale -> 4s Hold -> 6s Exhale)
  useEffect(() => {
    if (!showBreathPacer || connectionState !== 'connected') return;
    const t = setInterval(() => setBreathTick(prev => (prev + 1) % 14), 1000);
    return () => clearInterval(t);
  }, [showBreathPacer, connectionState]);

  // Pose Hold Countdown Timer with gentle chime at completion
  useEffect(() => {
    if (!poseTimerRunning || connectionState !== 'connected') return;
    const t = setInterval(() => {
      setPoseTimerRemaining(prev => {
        if (prev <= 1) {
          setPoseTimerRunning(false);
          try { audioEngine.playGentleChime(); } catch (_) {}
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [poseTimerRunning, connectionState]);

  // Cleanup studio ambient audio when unmounting or disconnecting
  useEffect(() => {
    return () => {
      try { audioEngine.stopAmbient(); } catch (_) {}
    };
  }, []);

  // Notify parent viewport whether active live call dock is open (keeps bottom nav visible in Lobby!)
  useEffect(() => {
    if (onLiveStageChange) {
      onLiveStageChange(connectionState === 'connected');
    }
    return () => {
      if (onLiveStageChange) onLiveStageChange(false);
    };
  }, [connectionState]);

  // Timer
  useEffect(() => {
    let interval = null;
    if (connectionState === 'connected') {
      interval = setInterval(() => {
        setSessionSeconds(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [connectionState]);

  const formatTimer = (totalSec) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hrs > 0 ? `${hrs}:` : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Check backend LiveKit status on mount using safe apiFetch
  useEffect(() => {
    apiFetch('/api/livekit/status')
      .then(data => {
        if (!data.configured) {
          setNeedsSetup(true);
        }
        if (data.serverUrl) setConfigUrl(data.serverUrl);
      })
      .catch((err) => {
        console.warn('Backend LiveKit status check:', err.message);
      });
  }, []);

  // Real-time cross-tab & cross-window sync channel
  useEffect(() => {
    let bc = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        bc = new BroadcastChannel('nithya_live_class_channel');
        bc.onmessage = (event) => {
          const msg = event.data;
          if (!msg) return;
          const msgClassId = msg.classId || msg.sessionId;
          const currentRoomId = activeRoomSessionId || activeClass?.id;
          if (msgClassId && currentRoomId && msgClassId !== currentRoomId) return;

          if (msg.type === 'student_joined' && msg.student) {
            setConnectedStudentsList(prev => {
              const updated = [msg.student, ...prev.filter(p => p.phone !== msg.student.phone && p.name !== msg.student.name)];
              saveStorage('nithya_live_participants', updated);
              return updated;
            });
          } else if (msg.type === 'class-ended') {
            if (!isInstructorRole) {
              setClassEndedNotice(true);
            }
          } else if (msg.type === 'chat' && msg.text) {
            setChatMessages(prev => [
              ...prev,
              {
                id: `msg-${Date.now()}-${Math.random()}`,
                sender: msg.sender || 'Peer',
                text: msg.text,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                isSystem: false
              }
            ]);
          } else if (msg.type === 'raise-hand' && msg.identity) {
            setRaisedHands(prev => new Set(prev).add(msg.identity));
            setHandAlertMsg(lang === 'ta' ? `✋ ${msg.identity} கை உயர்த்தியுள்ளார்!` : `✋ ${msg.identity} raised their hand!`);
            setTimeout(() => setHandAlertMsg(''), 5000);
            setTimeout(() => {
              setRaisedHands(prev => {
                const next = new Set(prev);
                next.delete(msg.identity);
                return next;
              });
            }, 5000);
          } else if (msg.type === 'reaction' && msg.emoji) {
            setReactionOverlay({ id: Date.now(), emoji: msg.emoji, sender: msg.sender || 'Participant' });
            setTimeout(() => setReactionOverlay(null), 3200);
          } else if (msg.type === 'pose_cue' && msg.pose) {
            setLivePoseCue(msg.pose);
            const guide = LIVE_POSE_GUIDES[msg.pose];
            if (guide) setPoseTimerRemaining(guide.holdSec);
          } else if (msg.type === 'pose_timer_sync') {
            setPoseTimerRemaining(Number(msg.seconds) || 30);
            setPoseTimerRunning(Boolean(msg.running));
          } else if (msg.type === 'pin_qa' && msg.text) {
            setPinnedQuestion({ text: msg.text, sender: msg.sender || 'Participant' });
          } else if (msg.type === 'clear_qa') {
            setPinnedQuestion(null);
          } else if (msg.type === 'chime_bell') {
            try { audioEngine.playGentleChime(); } catch (_) {}
          }
        };
      }
    } catch (_) {}

    return () => {
      if (bc) {
        try { bc.close(); } catch (_) {}
      }
    };
  }, [isInstructorRole]);

  // Multi-Device PeerJS WebRTC Group Mesh Video & Data Signaling (Connects all participants across the internet)
  const myPeerIdRef = useRef('');
  const connectedPeersMetaRef = useRef(new Map());

  const resolveLocalPhoneDigits = useCallback(() => {
    try {
      const ss = loadStorage('nithya_student_session', null);
      return String(ss?.phone || user?.phone || '').replace(/\D/g, '');
    } catch (_) {
      return '';
    }
  }, [user?.phone]);

  // Ensures silent 16x16 video + silent audio fallback tracks exist so WebRTC always negotiates both m=video and m=audio transceivers.
  const ensureDummyTracks = useCallback(() => {
    const cache = dummyTracksRef.current;
    try {
      if (!cache.video || cache.video.readyState === 'ended') {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#080C1A';
          ctx.fillRect(0, 0, 16, 16);
        }
        const vStream = canvas.captureStream ? canvas.captureStream(1) : null;
        const vTrack = vStream ? vStream.getVideoTracks()[0] : null;
        if (vTrack) {
          vTrack._isNithyaDummy = true;
          cache.video = vTrack;
        }
      }
    } catch (_) {}

    try {
      if (!cache.audio || cache.audio.readyState === 'ended') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          if (!cache.audioCtx || cache.audioCtx.state === 'closed') {
            cache.audioCtx = new AudioCtx();
          }
          if (cache.audioCtx.state === 'suspended') {
            cache.audioCtx.resume().catch(() => {});
          }
          const dest = cache.audioCtx.createMediaStreamDestination();
          const osc = cache.audioCtx.createOscillator();
          const gain = cache.audioCtx.createGain();
          gain.gain.value = 0;
          osc.connect(gain);
          gain.connect(dest);
          osc.start();
          const aTrack = dest.stream.getAudioTracks()[0] || null;
          if (aTrack) {
            aTrack._isNithyaDummy = true;
            aTrack.enabled = false;
            cache.audio = aTrack;
          }
        }
      }
    } catch (_) {}

    return cache;
  }, []);

  // Creates/combines a dual-track MediaStream (real camera/mic if active, silent dummy tracks otherwise)
  // so joining muted/cam-off still pre-allocates both audio & video WebRTC senders for later toggling.
  const getOrCreateCallStream = useCallback(() => {
    const active = localStreamRef.current;
    const dummy = ensureDummyTracks();
    const tracks = [];

    const liveVideo = active?.getVideoTracks()?.find(t => t.readyState === 'live' && !t._isNithyaDummy);
    const liveAudio = active?.getAudioTracks()?.find(t => t.readyState === 'live' && !t._isNithyaDummy);

    if (liveVideo) tracks.push(liveVideo);
    else if (dummy.video) tracks.push(dummy.video);

    if (liveAudio) tracks.push(liveAudio);
    else if (dummy.audio) tracks.push(dummy.audio);

    try {
      return new MediaStream(tracks);
    } catch (_) {
      return new MediaStream();
    }
  }, [ensureDummyTracks]);

  const syncTrackToPeers = useCallback((kind, track) => {
    if (!track || !activeCallsRef.current?.length) return;
    activeCallsRef.current.forEach(call => {
      const pc = call?.peerConnection;
      if (!pc) return;
      try {
        const senders = pc.getSenders() || [];
        let targetSender = senders.find(s => s.track && s.track.kind === kind);
        if (!targetSender && typeof pc.getTransceivers === 'function') {
          const matchingTransceiver = pc.getTransceivers().find(t => t?.receiver?.track?.kind === kind);
          targetSender = matchingTransceiver?.sender || null;
        }
        if (targetSender) {
          targetSender.replaceTrack(track).catch(() => {});
        } else {
          try {
            const s = localStreamRef.current || new MediaStream([track]);
            pc.addTrack(track, s);
          } catch (_) {}
        }
      } catch (_) {}
    });
  }, []);

  const broadcastMediaState = useCallback((nextVideoOn, nextMicOn) => {
    const myIdent = myPeerIdRef.current || (isInstructorRole ? 'instructor-lead' : 'student');
    const phoneDigits = resolveLocalPhoneDigits();
    const payload = {
      type: 'media_state',
      identity: myIdent,
      phone: phoneDigits,
      isVideoOn: Boolean(nextVideoOn),
      isMicOn: Boolean(nextMicOn)
    };
    activeConnsRef.current.forEach(conn => {
      try {
        if (conn && conn.open) {
          conn.send(payload);
        }
      } catch (_) {}
    });
  }, [isInstructorRole, resolveLocalPhoneDigits]);

  useEffect(() => {
    if (connectionState !== 'connected' && connectionState !== 'connecting') return;

    const effectiveClassId = activeRoomSessionId || activeClass?.id || 'cls-1';
    const classIdClean = String(effectiveClassId).toLowerCase().replace(/[^a-z0-9]/g, '');
    const trainerPeerId = `nithya-yoga-live-${classIdClean}-trainer`;
    const rawStudentInfo = loadStorage('nithya_student_session', null);
    const cleanPhone = (rawStudentInfo?.phone || user?.phone || '').replace(/\D/g, '') || Math.floor(Math.random() * 899999 + 100000);
    const myName = isInstructorRole
      ? (user?.name && user.name !== 'Yoga Student' ? user.name : (activeClass?.instructor || 'NITHYA Master'))
      : (rawStudentInfo?.name || user?.name || 'Student');
    const studentPeerId = `nithya-yoga-live-${classIdClean}-peer-${cleanPhone}-${Date.now().toString(36).slice(-4)}`;

    let peer = null;
    let retryTimer = null;
    let isCancelled = false;

    const attachMediaCallEvents = (call, remotePeerId, remoteMeta = {}) => {
      if (!call) return;
      activeCallsRef.current = [
        ...activeCallsRef.current.filter(c => c.peer !== remotePeerId),
        call
      ];

      call.on('stream', (incomingTeacherStream) => {
        if (isCancelled) return;
        const rName = remoteMeta.name || call.metadata?.name || 'Participant';
        const rPhone = remoteMeta.phone || call.metadata?.phone || '';
        const isHostPeer = remotePeerId === trainerPeerId || remoteMeta.role === 'instructor';

        if (isHostPeer && !isInstructorRole) {
          setTeacherStream(incomingTeacherStream);
          setTeacherOnline(true);
          setConnectionState('connected');
        }

        setRemoteStreams(prev => ({
          ...prev,
          [remotePeerId]: {
            stream: incomingTeacherStream,
            identity: remotePeerId,
            name: rName,
            phone: rPhone,
            role: isHostPeer ? 'instructor' : 'student'
          }
        }));

        if (!isHostPeer) {
          setConnectedStudentsList(prev => {
            const studentObj = {
              id: remotePeerId,
              identity: remotePeerId,
              name: rName,
              phone: rPhone,
              role: 'student',
              stream: incomingTeacherStream,
              joinedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            const updated = [studentObj, ...prev.filter(s => s.identity !== remotePeerId && (!rPhone || s.phone !== rPhone))];
            saveStorage('nithya_live_participants', updated);
            return updated;
          });
        }
      });

      call.on('close', () => {
        if (remotePeerId === trainerPeerId) {
          setTeacherStream(null);
          currentCallRef.current = null;
        }
        setRemoteStreams(prev => {
          const copy = { ...prev };
          delete copy[remotePeerId];
          return copy;
        });
        setConnectedStudentsList(prev => prev.filter(s => s.identity !== remotePeerId && s.id !== remotePeerId));
        activeCallsRef.current = activeCallsRef.current.filter(c => c !== call);
      });

      call.on('error', (err) => {
        console.warn('[WebRTC PeerJS] Call error note:', err);
        if (remotePeerId === trainerPeerId) {
          currentCallRef.current = null;
        }
      });
    };

    const callRemotePeerIfNeeded = (targetPeerId, meta = {}) => {
      if (!peer || peer.destroyed || !targetPeerId || targetPeerId === myPeerIdRef.current) return;
      const alreadyCalling = activeCallsRef.current.some(c => c.peer === targetPeerId && c.open !== false);
      if (alreadyCalling) return;

      const streamToSend = getOrCreateCallStream();
      try {
        const call = peer.call(targetPeerId, streamToSend, {
          metadata: {
            name: myName,
            phone: cleanPhone,
            role: isInstructorRole ? 'instructor' : 'student'
          }
        });
        if (call) {
          if (targetPeerId === trainerPeerId) {
            currentCallRef.current = call;
          }
          attachMediaCallEvents(call, targetPeerId, meta);
        }
      } catch (e) {
        console.warn('[WebRTC PeerJS] Outgoing call exception:', e);
      }
    };

    const broadcastHostRoster = () => {
      if (!isInstructorRole) return;
      const peersList = Array.from(connectedPeersMetaRef.current.values());
      activeConnsRef.current.forEach(c => {
        try {
          if (c && c.open) {
            c.send({
              type: 'room_peers_sync',
              peers: peersList,
              hostName: myName
            });
          }
        } catch (_) {}
      });
    };

    const relayToOtherConns = (senderPeerId, payload) => {
      activeConnsRef.current.forEach(c => {
        if (c && c.open && c.peer !== senderPeerId) {
          try { c.send(payload); } catch (_) {}
        }
      });
    };

    try {
      if (peerInstanceRef.current) {
        try { peerInstanceRef.current.destroy(); } catch (_) {}
      }

      const myPeerId = isInstructorRole ? trainerPeerId : studentPeerId;
      myPeerIdRef.current = myPeerId;

      peer = new Peer(myPeerId, {
        debug: 0,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
            { urls: 'stun:global.stun.twilio.com:3478' }
          ]
        }
      });

      peerInstanceRef.current = peer;

      peer.on('open', (id) => {
        if (isCancelled) return;
        myPeerIdRef.current = id;

        if (!isInstructorRole) {
          const connectToTrainer = () => {
            if (!peer || peer.destroyed || isCancelled) return;

            // Avoid opening duplicate data connections to trainer
            const hasOpenConn = activeConnsRef.current.some(c => c.peer === trainerPeerId && c.open);
            if (!hasOpenConn) {
              const conn = peer.connect(trainerPeerId, {
                metadata: { name: myName, phone: cleanPhone, role: 'student' }
              });
              activeConnsRef.current = [
                ...activeConnsRef.current.filter(c => c.peer !== trainerPeerId),
                conn
              ];

              conn.on('open', () => {
                conn.send({
                  type: 'student_joined',
                  student: {
                    id,
                    identity: id,
                    name: myName,
                    phone: cleanPhone,
                    role: 'student',
                    joinedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  }
                });
                conn.send({
                  type: 'media_state',
                  identity: id,
                  phone: cleanPhone,
                  isVideoOn: isVideoOnRef.current,
                  isMicOn: isMicOnRef.current
                });
              });

              conn.on('data', (data) => {
                if (data?.type === 'host_info' && data.name) {
                  setConnectedHostName(data.name);
                  setTeacherOnline(true);
                } else if (data?.type === 'room_peers_sync' && Array.isArray(data.peers)) {
                  if (data.hostName) {
                    setConnectedHostName(data.hostName);
                    setTeacherOnline(true);
                  }
                  const others = data.peers.filter(p => p.identity !== id);
                  setConnectedStudentsList(others.map(o => ({
                    ...o,
                    stream: remoteStreams[o.identity]?.stream || null
                  })));
                  // Full group video mesh: deterministic tie-breaker prevents duplicate calls
                  others.forEach(other => {
                    if (id < other.identity) {
                      callRemotePeerIfNeeded(other.identity, other);
                    }
                  });
                } else if (data?.type === 'media_state') {
                  const ident = data.identity || conn.peer || 'instructor-lead';
                  const peerPhone = String(data.phone || '').replace(/\D/g, '');
                  const nextState = {
                    isVideoOn: Boolean(data.isVideoOn),
                    isMicOn: Boolean(data.isMicOn)
                  };
                  setRemoteMediaStates(prev => {
                    const updated = { ...prev, [ident]: nextState };
                    if (peerPhone.length >= 6) updated[`phone:${peerPhone}`] = nextState;
                    return updated;
                  });
                } else if (data?.type === 'chat' && data.text) {
                  setChatMessages(prev => [
                    ...prev,
                    {
                      id: `msg-${Date.now()}-${Math.random()}`,
                      sender: data.sender || 'Participant',
                      text: data.text,
                      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                      isSystem: false
                    }
                  ]);
                } else if (data?.type === 'raise-hand' && data.identity) {
                  setRaisedHands(prev => new Set(prev).add(data.identity));
                  setHandAlertMsg(lang === 'ta' ? `✋ ${data.identity} கை உயர்த்தியுள்ளார்!` : `✋ ${data.identity} raised their hand!`);
                  try { audioEngine.playGentleChime(); } catch (_) {}
                  setTimeout(() => setHandAlertMsg(''), 5000);
                  setTimeout(() => {
                    setRaisedHands(prev => {
                      const next = new Set(prev);
                      next.delete(data.identity);
                      return next;
                    });
                  }, 5000);
                } else if (data?.type === 'reaction' && data.emoji) {
                  setReactionOverlay({ id: Date.now(), emoji: data.emoji, sender: data.sender || 'Participant' });
                  setTimeout(() => setReactionOverlay(null), 3200);
                } else if (data?.type === 'pose_cue' && data.pose) {
                  setLivePoseCue(data.pose);
                  const guide = LIVE_POSE_GUIDES[data.pose];
                  if (guide) setPoseTimerRemaining(guide.holdSec);
                } else if (data?.type === 'pose_timer_sync') {
                  setPoseTimerRemaining(Number(data.seconds) || 30);
                  setPoseTimerRunning(Boolean(data.running));
                } else if (data?.type === 'pin_qa' && data.text) {
                  setPinnedQuestion({ text: data.text, sender: data.sender || 'Participant' });
                } else if (data?.type === 'clear_qa') {
                  setPinnedQuestion(null);
                } else if (data?.type === 'chime_bell') {
                  try { audioEngine.playGentleChime(); } catch (_) {}
                } else if (data?.type === 'class-ended') {
                  setClassEndedNotice(true);
                }
              });

              conn.on('close', () => {
                activeConnsRef.current = activeConnsRef.current.filter(c => c !== conn);
              });
            }

            // Place or maintain media call with Host using real camera stream or silent fallback
            callRemotePeerIfNeeded(trainerPeerId, {
              name: activeClass?.instructor || 'Host',
              role: 'instructor'
            });
          };

          connectToTrainer();
          retryTimer = setInterval(() => {
            if (!currentCallRef.current && !isCancelled) {
              connectToTrainer();
            }
          }, 4500);
        }
      });

      // Both Host AND Students answer incoming mesh calls with their current stream!
      peer.on('call', (call) => {
        const streamToSend = getOrCreateCallStream();
        call.answer(streamToSend);
        const callerMeta = call.metadata || {};
        attachMediaCallEvents(call, call.peer, callerMeta);
      });

      if (isInstructorRole) {
        // Host: Listen for participant data connections and maintain shared room roster
        peer.on('connection', (conn) => {
          activeConnsRef.current.push(conn);
          conn.on('open', () => {
            try {
              conn.send({ type: 'host_info', name: myName });
              conn.send({
                type: 'media_state',
                identity: myPeerIdRef.current || myPeerId,
                phone: cleanPhone,
                isVideoOn: isVideoOnRef.current,
                isMicOn: isMicOnRef.current
              });
            } catch (_) {}
          });

          conn.on('data', (data) => {
            if (data?.type === 'media_state') {
              const ident = data.identity || conn.peer;
              const peerPhone = String(data.phone || '').replace(/\D/g, '');
              const nextState = {
                isVideoOn: Boolean(data.isVideoOn),
                isMicOn: Boolean(data.isMicOn)
              };
              setRemoteMediaStates(prev => {
                const updated = { ...prev, [ident]: nextState };
                if (peerPhone.length >= 6) updated[`phone:${peerPhone}`] = nextState;
                return updated;
              });
              relayToOtherConns(conn.peer, { ...data, identity: ident });
            } else if (data?.type === 'student_joined' && data.student) {
              connectedPeersMetaRef.current.set(conn.peer, data.student);
              setConnectedStudentsList(prev => {
                const updated = [
                  data.student,
                  ...prev.filter(s => s.identity !== conn.peer && (!data.student.phone || s.phone !== data.student.phone))
                ];
                saveStorage('nithya_live_participants', updated);
                return updated;
              });
              broadcastHostRoster();
            } else if (data?.type === 'chat' && data.text) {
              setChatMessages(prev => [
                ...prev,
                {
                  id: `msg-${Date.now()}-${Math.random()}`,
                  sender: data.sender || 'Participant',
                  text: data.text,
                  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  isSystem: false
                }
              ]);
              relayToOtherConns(conn.peer, data);
            } else if (data?.type === 'raise-hand') {
              const ident = data.identity || conn.peer;
              setRaisedHands(prev => new Set(prev).add(ident));
              setHandAlertMsg(lang === 'ta' ? `✋ ${ident} கை உயர்த்தியுள்ளார்!` : `✋ ${ident} raised their hand!`);
              try { audioEngine.playGentleChime(); } catch (_) {}
              setTimeout(() => setHandAlertMsg(''), 5000);
              setTimeout(() => {
                setRaisedHands(prev => {
                  const next = new Set(prev);
                  next.delete(ident);
                  return next;
                });
              }, 5000);
              relayToOtherConns(conn.peer, { ...data, identity: ident });
            } else if (data?.type === 'reaction' && data.emoji) {
              setReactionOverlay({ id: Date.now(), emoji: data.emoji, sender: data.sender || 'Participant' });
              setTimeout(() => setReactionOverlay(null), 3200);
              relayToOtherConns(conn.peer, data);
            } else if (data?.type === 'pose_cue' && data.pose) {
              setLivePoseCue(data.pose);
              const guide = LIVE_POSE_GUIDES[data.pose];
              if (guide) setPoseTimerRemaining(guide.holdSec);
              relayToOtherConns(conn.peer, data);
            } else if (data?.type === 'pose_timer_sync' || data?.type === 'pin_qa' || data?.type === 'clear_qa' || data?.type === 'chime_bell') {
              if (data.type === 'pose_timer_sync') {
                setPoseTimerRemaining(Number(data.seconds) || 30);
                setPoseTimerRunning(Boolean(data.running));
              } else if (data.type === 'pin_qa' && data.text) {
                setPinnedQuestion({ text: data.text, sender: data.sender || 'Participant' });
              } else if (data.type === 'clear_qa') {
                setPinnedQuestion(null);
              } else if (data.type === 'chime_bell') {
                try { audioEngine.playGentleChime(); } catch (_) {}
              }
              relayToOtherConns(conn.peer, data);
            }
          });

          conn.on('close', () => {
            connectedPeersMetaRef.current.delete(conn.peer);
            activeConnsRef.current = activeConnsRef.current.filter(c => c !== conn);
            setConnectedStudentsList(prev => prev.filter(s => s.identity !== conn.peer && s.id !== conn.peer));
            broadcastHostRoster();
          });
        });
      }

      peer.on('error', (err) => {
        console.warn('[WebRTC PeerJS] Peer error note:', err?.type);
      });
    } catch (err) {
      console.warn('[WebRTC PeerJS] Init error note:', err.message);
    }

    return () => {
      isCancelled = true;
      if (retryTimer) clearInterval(retryTimer);
      if (peer) {
        try { peer.destroy(); } catch (_) {}
      }
    };
  }, [connectionState, isInstructorRole, activeClass?.id, activeRoomSessionId, getOrCreateCallStream]);

  // Synchronize newly acquired or toggled localStream video/audio tracks onto all live PeerJS calls!
  useEffect(() => {
    if (!localStream || !activeCallsRef.current?.length) return;
    const vTrack = localStream.getVideoTracks()[0];
    const aTrack = localStream.getAudioTracks()[0];

    activeCallsRef.current.forEach(call => {
      if (!call?.peerConnection) return;
      const senders = call.peerConnection.getSenders();
      if (vTrack) {
        const vSender = senders.find(s => s.track?.kind === 'video');
        if (vSender) vSender.replaceTrack(vTrack).catch(() => {});
      }
      if (aTrack) {
        const aSender = senders.find(s => s.track?.kind === 'audio');
        if (aSender) aSender.replaceTrack(aTrack).catch(() => {});
      }
    });
  }, [localStream]);

  // Clean up all local media hardware tracks when leaving or unmounting the Live Class
  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        try {
          localStreamRef.current.getTracks().forEach(track => {
            track.stop();
            track.enabled = false;
          });
        } catch (_) {}
      }
      if (dummyTracksRef.current) {
        try { dummyTracksRef.current.video?.stop(); } catch (_) {}
        try { dummyTracksRef.current.audio?.stop(); } catch (_) {}
        try { dummyTracksRef.current.audioCtx?.close(); } catch (_) {}
        dummyTracksRef.current = { video: null, audio: null, audioCtx: null };
      }
      if (activeCallsRef.current) {
        activeCallsRef.current.forEach(c => {
          try { c.close(); } catch (_) {}
        });
      }
      if (peerInstanceRef.current) {
        try { peerInstanceRef.current.destroy(); } catch (_) {}
      }
    };
  }, []);

  // Ensure active class is marked 'live' on backend when instructor enters room
  useEffect(() => {
    const effectiveRoom = activeRoomSessionId || activeClass?.id;
    if (isInstructorRole && effectiveRoom) {
      try {
        localStorage.removeItem('nithya_live_participants');
      } catch (_) {}
      setConnectedStudentsList([]);
      setBackendStudentCount(0);
      const trainerToken = localStorage.getItem('nithya_admin_token') || localStorage.getItem('nithya_teacher_token') || localStorage.getItem('nithya_trainer_token') || '';
      if (trainerToken && !trainerToken.startsWith('nithya_acct_')) {
        apiFetch(`/api/trainer/classes/${effectiveRoom}/start`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${trainerToken}` }
        }).catch(() => {});
      }
    }
  }, [isInstructorRole, activeClass?.id, activeRoomSessionId]);

  // Heartbeat & 10-Minute Disconnect Handling loop
  useEffect(() => {
    if (connectionState !== 'connected') return;

    const classId = activeRoomSessionId || activeClass?.id || 'cls-1';
    const rawStudentInfo = loadStorage('nithya_student_session', null);
    const isValidStudent = rawStudentInfo && rawStudentInfo.name && rawStudentInfo.phone && rawStudentInfo.phone.replace(/\D/g, '').length >= 10 && !['Yoga Practitioner', 'Yoga Practice', 'Practitioner', 'Kavitha Ram'].includes(rawStudentInfo.name);
    const studentInfo = isValidStudent ? rawStudentInfo : null;

    // Skip heartbeat on pure static GitHub Pages host unless custom backend URL is set
    const isStaticHost = typeof window !== 'undefined' && window.location.hostname.includes('github.io') && !getApiBaseUrl();
    if (isStaticHost) return;

    // Strict validation: Unregistered visitors must never heartbeat or count as active student
    if (!isInstructorRole && !studentInfo) {
      return;
    }

    const currentTabId = tabIdRef.current;
    const participantId = isInstructorRole 
      ? 'instructor-primary' 
      : studentInfo.phone.replace(/\D/g, '');
    const name = isInstructorRole 
      ? (user?.name && user.name !== 'Yoga Student' ? user.name : (activeClass?.instructor || 'NITHYA Master')) 
      : studentInfo.name;
    const role = isInstructorRole ? 'instructor' : 'student';

    const sendHeartbeat = async () => {
      try {
        const res = await apiFetch('/api/live/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            classId,
            participantId,
            identity: `${role}:${participantId}`,
            name,
            phone: isInstructorRole ? '' : studentInfo.phone,
            role,
            tabId: currentTabId
          })
        });

        if (res && res.ok) {
          if (res.courseName) setCourseName(res.courseName);
          // Only students receive class ended notice; instructor controls the class
          if (!isInstructorRole && res.classStatus === 'ended') {
            setClassEndedNotice(true);
            return;
          }
          if (Array.isArray(res.activeParticipants)) {
            const studentsOnly = res.activeParticipants.filter(p => p.role === 'student' && !String(p.identity || '').startsWith('instructor'));
            setConnectedStudentsList(studentsOnly);
          }
          if (typeof res.studentCount === 'number') {
            setBackendStudentCount(res.studentCount);
          } else if (Array.isArray(res.activeParticipants)) {
            setBackendStudentCount(res.activeParticipants.filter(p => p.role === 'student').length);
          }
          if (typeof res.activeCount === 'number') {
            setBackendActiveCount(res.activeCount);
          }
          if (typeof res.teacherConnected === 'boolean') {
            setTeacherOnline(res.teacherConnected);
          }
          if (typeof res.teacherGraceRemainingSeconds === 'number') {
            setTeacherGraceRemaining(res.teacherGraceRemainingSeconds);
          } else {
            setTeacherGraceRemaining(null);
          }
        }
      } catch (err) {
        console.warn('Live heartbeat ping note:', err.message);
      }
    };

    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 8000);
    return () => clearInterval(interval);
  }, [connectionState, activeClass?.id, activeRoomSessionId, isInstructorRole, user]);

  // Page Unload / Visibility Beacon (10-minute grace period trigger)
  useEffect(() => {
    const handleUnload = () => {
      const isStaticHost = typeof window !== 'undefined' && window.location.hostname.includes('github.io') && !getApiBaseUrl();
      if (isStaticHost) return;
      const classId = activeRoomSessionId || activeClass?.id || 'cls-1';
      const studentInfo = loadStorage('nithya_student_session', null);
      const currentTabId = tabIdRef.current;
      const participantId = isInstructorRole ? 'instructor-primary' : (studentInfo?.phone || user?.phone || `student-${currentTabId}`);
      const baseUrl = getApiBaseUrl() || '';
      const url = `${baseUrl}/api/live/leave`;
      const payload = JSON.stringify({
        classId,
        participantId,
        tabId: currentTabId,
        temporary: true
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(url, new Blob([payload], { type: 'application/json' }));
      }
    };

    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [activeClass?.id, isInstructorRole, user]);

  // Connect to Live Room (LiveKit server if available, otherwise Resilient NITHYA WebRTC Studio)
  const connectToRoom = useCallback(async (customRoomId) => {
    setConnectionState('connecting');
    setErrorMessage('');

    const effectiveId = customRoomId || activeRoomSessionId || activeClass?.id || 'live-session';
    if (customRoomId && customRoomId !== activeRoomSessionId) {
      setActiveRoomSessionId(customRoomId);
    }

    const roomName = (effectiveId.startsWith('nithya-') ? effectiveId : `nithya-${effectiveId}`).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const studentInfo = loadStorage('nithya_student_session', null);
    const activeAcc = getCurrentAccount();
    const participantName = (isInstructorRole
      ? (user?.name && user.name !== 'Yoga Student' ? user.name : (activeAcc?.name || activeClass?.instructor || 'NITHYA Master'))
      : (studentInfo?.name || activeAcc?.name || (user?.name && user.name !== 'Kavitha Ram' && user.name !== 'Yoga Practitioner' && user.name !== 'NITHYA Master' ? user.name : 'Yoga Student'))).trim();

    let connectedViaLiveKit = false;
    const hasBackend = Boolean(getApiBaseUrl()) || (typeof window !== 'undefined' && window.location.hostname === 'localhost');

    // Attempt LiveKit token negotiation only when a backend server is reachable
    if (hasBackend) {
      try {
        const authToken = isInstructorRole
          ? (localStorage.getItem('nithya_admin_token') || localStorage.getItem('nithya_trainer_token'))
          : localStorage.getItem('nithya_auth_token');
        const reqHeaders = {};
        if (authToken) {
          reqHeaders['Authorization'] = `Bearer ${authToken}`;
        }

        const data = await apiFetch('/api/livekit/token', {
          method: 'POST',
          headers: reqHeaders,
          body: JSON.stringify({
            roomName,
            participantName,
            classId: activeClass?.id,
            isInstructor: isInstructorRole
          })
        });

        if (data.token && data.serverUrl && !data.needsConfig) {
          const liveRoom = new Room({
            adaptiveStream: true,
            dynacast: true,
            videoCaptureDefaults: {
              resolution: VideoPresets.h720.resolution
            }
          });

          liveRoom.on(RoomEvent.Connected, () => {
            setConnectionState('connected');
            setSessionStage('live');
            setStudioMode('livekit');
            setParticipants(Array.from(liveRoom.remoteParticipants.values()));

            const memberToken = localStorage.getItem('nithya_auth_token');
            if (memberToken) {
              apiFetch('/api/attendance/join', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${memberToken}` },
                body: JSON.stringify({ classId: activeClass?.id })
              }).catch(() => {});
            }
          });

          liveRoom.on(RoomEvent.Disconnected, () => {
            setConnectionState('disconnected');
            setSessionStage('ended');
            setParticipants([]);
          });

          liveRoom.on(RoomEvent.Reconnecting, () => {
            setConnectionState('reconnecting');
            setReconnectCount(prev => prev + 1);
          });

          liveRoom.on(RoomEvent.Reconnected, () => {
            setConnectionState('connected');
            setSessionStage('live');
          });

          liveRoom.on(RoomEvent.ParticipantConnected, () => {
            setParticipants(Array.from(liveRoom.remoteParticipants.values()));
          });

          liveRoom.on(RoomEvent.ParticipantDisconnected, (p) => {
            setParticipants(Array.from(liveRoom.remoteParticipants.values()));
            setRaisedHands(prev => {
              const next = new Set(prev);
              next.delete(p.identity);
              return next;
            });
          });

          liveRoom.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
            setActiveSpeakers(speakers.map(s => s.identity));
          });

          liveRoom.on(RoomEvent.DataReceived, (payload, participant) => {
            try {
              const text = new TextDecoder().decode(payload);
              const dataObj = JSON.parse(text);
              if (dataObj.type === 'chat') {
                setChatMessages(prev => [
                  ...prev,
                  {
                    id: `msg-${Date.now()}-${Math.random()}`,
                    sender: participant?.name || participant?.identity || 'Peer',
                    text: dataObj.message,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    isSystem: false
                  }
                ]);
              } else if (dataObj.type === 'raise-hand') {
                const who = participant?.name || participant?.identity || 'Student';
                setRaisedHands(prev => new Set(prev).add(participant.identity));
                setHandAlertMsg(lang === 'ta' ? `✋ ${who} கை உயர்த்தியுள்ளார்!` : `✋ ${who} raised their hand!`);
                setTimeout(() => setHandAlertMsg(''), 5000);
              } else if (dataObj.type === 'reaction' && dataObj.emoji) {
                setReactionOverlay({ id: Date.now(), emoji: dataObj.emoji, sender: participant?.name || 'Peer' });
                setTimeout(() => setReactionOverlay(null), 3200);
              } else if (dataObj.type === 'pose_cue' && dataObj.pose) {
                setLivePoseCue(dataObj.pose);
                const guide = LIVE_POSE_GUIDES[dataObj.pose];
                if (guide) setPoseTimerRemaining(guide.holdSec);
              } else if (dataObj.type === 'pose_timer_sync') {
                setPoseTimerRemaining(Number(dataObj.seconds) || 30);
                setPoseTimerRunning(Boolean(dataObj.running));
              } else if (dataObj.type === 'pin_qa' && dataObj.text) {
                setPinnedQuestion({ text: dataObj.text, sender: dataObj.sender || 'Peer' });
              } else if (dataObj.type === 'clear_qa') {
                setPinnedQuestion(null);
              } else if (dataObj.type === 'chime_bell') {
                try { audioEngine.playGentleChime(); } catch (_) {}
              } else if (dataObj.type === 'class-ended') {
                if (!isInstructorRole) {
                  setClassEndedNotice(true);
                }
              }
            } catch (_) {}
          });

          await liveRoom.connect(data.serverUrl, data.token);
          await liveRoom.localParticipant.setMicrophoneEnabled(isMicOn).catch(() => {});
          await liveRoom.localParticipant.setCameraEnabled(isVideoOn, { facingMode: cameraFacing }).catch(() => {});
          setRoom(liveRoom);
          connectedViaLiveKit = true;
        }
      } catch (err) {
        console.warn('LiveKit token negotiation not available. Falling back to NITHYA Resilient WebRTC Studio:', err.message);
      }
    }

    // Resilient Fallback: NITHYA WebRTC Native Studio (zero HTTP 405 error on static GitHub Pages)
    if (!connectedViaLiveKit) {
      try {
        ensureDummyTracks();
        let stream = null;
        if ((isVideoOn || isMicOn) && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const acquireMedia = async () => {
            try {
              return await navigator.mediaDevices.getUserMedia({
                video: isVideoOn ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: { ideal: cameraFacing } } : false,
                audio: isMicOn
              });
            } catch (firstErr) {
              // On Android WebView / mobile Chrome, preview stream release takes ~200ms after leaving StudentJoinPage
              if (firstErr?.name === 'NotReadableError' || firstErr?.name === 'AbortError') {
                await new Promise(r => setTimeout(r, 320));
                try {
                  return await navigator.mediaDevices.getUserMedia({
                    video: isVideoOn ? { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: { ideal: cameraFacing } } : false,
                    audio: isMicOn
                  });
                } catch (_) {}
              }
              // Audio-only graceful fallback if camera hardware is unavailable or denied
              if (isVideoOn && isMicOn) {
                try {
                  const audioFallback = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
                  setIsVideoOn(false);
                  return audioFallback;
                } catch (_) {}
              }
              throw firstErr;
            }
          };
          try {
            stream = await acquireMedia();
          } catch (mediaErr) {
            console.warn('Media hardware access note:', mediaErr?.message);
            if (isVideoOn) setIsVideoOn(false);
            if (isMicOn && !stream) setIsMicOn(false);
          }
        }

        localStreamRef.current = stream;
        setLocalStream(stream);
        isMicOnRef.current = isMicOn;
        isVideoOnRef.current = Boolean(stream && stream.getVideoTracks().length > 0 && isVideoOn);
        callStartIsoRef.current = callStartIsoRef.current || new Date().toISOString();
        setStudioMode('webrtc');
        setConnectionState('connected');
        setSessionStage('live');

        // Immediately persist active live call start into private user history
        const activeStartAcc = getCurrentAccount();
        if (activeStartAcc) {
          saveUserCallRecord({
            sessionId: (typeof roomSessionId !== 'undefined' && roomSessionId) || activeClass?.id || 'live-session',
            title: activeClass?.title || activeClass?.name || 'Live Yoga Session',
            role: isInstructorRole ? 'host' : 'student',
            status: 'Live',
            partners: [],
            chatMessages: [],
            durationSeconds: 0,
            startedAt: callStartIsoRef.current,
            endedAt: null
          }, activeStartAcc);
        }

        // Register participant in live roster
        if (!isInstructorRole) {
          const newStudent = {
            id: `p-${Date.now()}`,
            name: participantName,
            phone: studentInfo?.phone || user?.phone || 'N/A',
            role: 'Student',
            joinedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          try {
            const existing = loadStorage('nithya_live_participants', []);
            const updated = [newStudent, ...existing.filter(p => p.phone !== newStudent.phone)];
            saveStorage('nithya_live_participants', updated);
            setConnectedStudentsList(updated);

            // Broadcast to any other open window (e.g. instructor screen)
            if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
              const bc = new BroadcastChannel('nithya_live_class_channel');
              bc.postMessage({ type: 'student_joined', student: newStudent });
              setTimeout(() => { try { bc.close(); } catch (_) {} }, 200);
            }
          } catch (_) {}
        }
      } catch (fallbackErr) {
        console.error('Studio startup error:', fallbackErr);
        setConnectionState('error');
        setSessionStage('idle');
        setErrorMessage(fallbackErr.message || 'Could not start yoga studio.');
      }
    }
  }, [activeClass, user, isInstructorRole, isMicOn, isVideoOn, activeRoomSessionId]);

  // Seamless Auto-connect into room if entering from StudentJoinPage or authenticated live session
  useEffect(() => {
    let studentSession = null;
    try {
      studentSession = JSON.parse(localStorage.getItem('nithya_student_session') || '{}');
    } catch (_) {}

    const shouldAutoConnect = studentSession?.autoConnect || (!isInstructorRole && sessionId);
    if (shouldAutoConnect && connectionState === 'idle') {
      const targetRoom = activeRoomSessionId || sessionId || activeClass?.id || 'cls-1';
      connectToRoom(targetRoom);
    }
  }, [sessionId, isInstructorRole, connectionState, activeRoomSessionId, connectToRoom]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (room) {
        try {
          room.disconnect();
        } catch (e) {}
      }
    };
  }, [room]);

  // Handle Mute/Unmute Mic
  const handleToggleMic = async () => {
    const nextState = !isMicOn;
    setIsMicOn(nextState);
    isMicOnRef.current = nextState;

    if (room?.localParticipant) {
      try {
        await room.localParticipant.setMicrophoneEnabled(nextState);
        broadcastMediaState(isVideoOnRef.current, nextState);
      } catch (e) {
        console.warn('LiveKit Mic toggle error:', e);
      }
      return;
    }

    const dummy = ensureDummyTracks();
    const currentStream = localStreamRef.current || localStream;
    if (nextState) {
      const audioTracks = currentStream ? currentStream.getAudioTracks().filter(t => !t._isNithyaDummy && t.readyState === 'live') : [];
      if (audioTracks.length > 0) {
        audioTracks.forEach(track => { track.enabled = true; });
        const freshStream = new MediaStream([
          ...currentStream.getVideoTracks().filter(t => t.readyState === 'live'),
          ...audioTracks
        ]);
        localStreamRef.current = freshStream;
        setLocalStream(freshStream);
        syncTrackToPeers('audio', audioTracks[0]);
      } else if (navigator.mediaDevices?.getUserMedia) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          const newAudioTrack = micStream.getAudioTracks()[0];
          if (newAudioTrack) {
            const latestStream = localStreamRef.current || currentStream;
            const freshStream = new MediaStream([
              ...(latestStream ? latestStream.getVideoTracks().filter(t => t.readyState === 'live' && !t._isNithyaDummy) : []),
              newAudioTrack
            ]);
            localStreamRef.current = freshStream;
            setLocalStream(freshStream);
            syncTrackToPeers('audio', newAudioTrack);
          }
        } catch (err) {
          console.warn('Mic acquisition error:', err);
          setIsMicOn(false);
          isMicOnRef.current = false;
          setErrorMessage(lang === 'ta' ? 'மைக்கை இயக்க முடியவில்லை. அனுமதியைச் சரிபார்க்கவும்.' : 'Could not enable microphone. Please check permissions.');
          broadcastMediaState(isVideoOnRef.current, false);
          return;
        }
      }
    } else {
      if (currentStream) {
        currentStream.getAudioTracks().forEach(track => { track.enabled = false; });
      }
      if (dummy.audio) {
        syncTrackToPeers('audio', dummy.audio);
      }
    }

    broadcastMediaState(isVideoOnRef.current, nextState);
  };

  // Handle Turn On/Off Camera
  const handleToggleVideo = async () => {
    const nextState = !isVideoOn;
    setIsVideoOn(nextState);
    isVideoOnRef.current = nextState;

    if (room?.localParticipant) {
      try {
        await room.localParticipant.setCameraEnabled(nextState, { facingMode: cameraFacing });
        broadcastMediaState(nextState, isMicOnRef.current);
      } catch (e) {
        console.warn('LiveKit Video toggle error:', e);
      }
      return;
    }

    const dummy = ensureDummyTracks();
    const currentStream = localStreamRef.current || localStream;
    if (nextState) {
      const videoTracks = currentStream ? currentStream.getVideoTracks().filter(t => !t._isNithyaDummy && t.readyState === 'live') : [];
      if (videoTracks.length > 0) {
        videoTracks.forEach(track => { track.enabled = true; });
        const freshStream = new MediaStream([
          ...videoTracks,
          ...currentStream.getAudioTracks().filter(t => t.readyState === 'live')
        ]);
        localStreamRef.current = freshStream;
        setLocalStream(freshStream);
        syncTrackToPeers('video', videoTracks[0]);
      } else if (navigator.mediaDevices?.getUserMedia) {
        const acquireCam = async () => {
          try {
            return await navigator.mediaDevices.getUserMedia({
              video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: { ideal: cameraFacing }
              },
              audio: false
            });
          } catch (e) {
            if (e?.name === 'NotReadableError' || e?.name === 'AbortError') {
              await new Promise(r => setTimeout(r, 320));
              return await navigator.mediaDevices.getUserMedia({
                video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: { ideal: cameraFacing } },
                audio: false
              });
            }
            throw e;
          }
        };
        try {
          const camStream = await acquireCam();
          const newVideoTrack = camStream.getVideoTracks()[0];
          if (newVideoTrack) {
            const latestStream = localStreamRef.current || currentStream;
            const freshStream = new MediaStream([
              newVideoTrack,
              ...(latestStream ? latestStream.getAudioTracks().filter(t => t.readyState === 'live' && !t._isNithyaDummy) : [])
            ]);
            localStreamRef.current = freshStream;
            setLocalStream(freshStream);
            syncTrackToPeers('video', newVideoTrack);
          }
        } catch (err) {
          console.warn('Camera acquisition error:', err);
          setIsVideoOn(false);
          isVideoOnRef.current = false;
          setErrorMessage(lang === 'ta' ? 'கேமராவை ஆன் செய்ய முடியவில்லை. அனுமதியைச் சரிபார்க்கவும்.' : 'Could not turn on camera. Please check permissions.');
          broadcastMediaState(false, isMicOnRef.current);
          return;
        }
      }
    } else {
      if (currentStream) {
        currentStream.getVideoTracks().forEach(track => {
          track.enabled = false;
          if (!track._isNithyaDummy) {
            try { track.stop(); } catch (_) {}
          }
        });
        const remainingAudio = currentStream.getAudioTracks().filter(t => t.readyState === 'live' && !t._isNithyaDummy);
        const stripped = remainingAudio.length > 0 ? new MediaStream(remainingAudio) : null;
        localStreamRef.current = stripped;
        setLocalStream(stripped);
      }
      if (dummy.video) {
        syncTrackToPeers('video', dummy.video);
      }
    }

    broadcastMediaState(nextState, isMicOnRef.current);
  };

  // Toggle Camera Mirroring (கண்ணாடி வியூ: ஆன்/ஆஃப் - Natural Studio Reflection)
  const handleToggleMirror = () => {
    setIsMirrored(prev => !prev);
  };

  // Switch between Front (Selfie) and Rear (Back) Camera (முன்/பின் கேமரா மாற்று)
  const handleSwitchCamera = async () => {
    const nextFacing = cameraFacing === 'user' ? 'environment' : 'user';
    setCameraFacing(nextFacing);

    // Front camera is mirrored by default; back camera is natural unmirrored
    if (nextFacing === 'environment') {
      setIsMirrored(false);
    } else {
      setIsMirrored(true);
    }

    // 1. If using LiveKit local participant
    if (room?.localParticipant) {
      try {
        await room.localParticipant.setCameraEnabled(false);
        if (isVideoOn) {
          await room.localParticipant.setCameraEnabled(true, {
            facingMode: nextFacing
          });
        }
      } catch (err) {
        console.warn('[LiveKit] Switch camera warning:', err);
      }
    }

    // Use fallback capture only when LiveKit is not managing the camera.
    // Avoid acquiring the same camera through two paths, which can cause preview flicker.
    if (!room?.localParticipant && localStream) {
      try {
        const oldTracks = localStream.getVideoTracks();
        if (isVideoOn && navigator.mediaDevices?.getUserMedia) {
          const newStream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: nextFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          });
          const newVTrack = newStream.getVideoTracks()[0];
          if (newVTrack) {
            oldTracks.forEach(track => {
              localStream.removeTrack(track);
              track.stop();
            });
            localStream.addTrack(newVTrack);
            const updatedStream = new MediaStream(localStream.getTracks());
            localStreamRef.current = updatedStream;
            setLocalStream(updatedStream);
            syncTrackToPeers('video', newVTrack);
          }
        } else if (!isVideoOn) {
          oldTracks.forEach(track => track.stop());
        }
      } catch (err) {
        console.warn('[WebRTC] Switch camera fallback error:', err);
        setErrorMessage(lang === 'ta' ? 'கேமராவை மாற்ற முடியவில்லை. அனுமதியைச் சரிபார்க்கவும்.' : 'Could not switch camera. Please check camera permissions.');
      }
    }
  };

  // Handle Screen Share (Instructor)
  const handleToggleScreenShare = async () => {
    const nextState = !isScreenSharing;
    if (room?.localParticipant) {
      try {
        await room.localParticipant.setScreenShareEnabled(nextState);
        setIsScreenSharing(nextState);
      } catch (e) {
        console.error('Screen share error:', e);
      }
    } else if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
      try {
        if (nextState) {
          const scr = await navigator.mediaDevices.getDisplayMedia({ video: true });
          setScreenStream(scr);
          setIsScreenSharing(true);
          scr.getVideoTracks()[0].onended = () => {
            setIsScreenSharing(false);
            setScreenStream(null);
          };
        } else {
          if (screenStream) {
            screenStream.getTracks().forEach(t => t.stop());
            setScreenStream(null);
          }
          setIsScreenSharing(false);
        }
      } catch (e) {
        console.warn('Screen share note:', e.message);
        setIsScreenSharing(false);
      }
    }
  };

  // Raise Hand Reaction (LiveKit, PeerJS & Local Stage Feedback)
  const handleRaiseHand = () => {
    const ss = loadStorage('nithya_student_session', null);
    const activeAcc = getCurrentAccount();
    const senderLabel = (isInstructorRole
      ? (user?.name || activeAcc?.name || 'Host')
      : (ss?.name || activeAcc?.name || user?.name || 'Student')).trim();

    if (room?.localParticipant) {
      try {
        const payload = new TextEncoder().encode(JSON.stringify({ type: 'raise-hand', identity: senderLabel }));
        room.localParticipant.publishData(payload, { reliable: true });
        setRaisedHands(prev => new Set(prev).add(room.localParticipant.identity));
      } catch (e) {}
    }

    setRaisedHands(prev => {
      const next = new Set(prev);
      next.add('local-hand');
      next.add(senderLabel);
      return next;
    });
    setHandAlertMsg(lang === 'ta' ? `✋ ${senderLabel} கை உயர்த்தியுள்ளார்!` : `✋ ${senderLabel} raised their hand!`);
    try { audioEngine.playGentleChime(); } catch (_) {}

    setTimeout(() => {
      setHandAlertMsg('');
      setRaisedHands(prev => {
        const next = new Set(prev);
        next.delete('local-hand');
        next.delete(senderLabel);
        if (room?.localParticipant?.identity) next.delete(room.localParticipant.identity);
        return next;
      });
    }, 5000);

    // Broadcast raise-hand via PeerJS multi-device data channel
    activeConnsRef.current.forEach(conn => {
      try {
        if (conn && conn.open) {
          conn.send({ type: 'raise-hand', identity: senderLabel });
        }
      } catch (_) {}
    });

    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('nithya_live_class_channel');
        bc.postMessage({ type: 'raise-hand', identity: senderLabel });
        setTimeout(() => { try { bc.close(); } catch (_) {} }, 100);
      }
    } catch (_) {}
  };

  // Unified real-time packet broadcaster across LiveKit, PeerJS mesh & local tabs
  const broadcastLivePacket = useCallback((packet, reliable = true) => {
    if (room?.localParticipant) {
      try {
        room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(packet)), { reliable });
      } catch (_) {}
    }
    activeConnsRef.current.forEach(conn => {
      try { if (conn && conn.open) conn.send(packet); } catch (_) {}
    });
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('nithya_live_class_channel');
        bc.postMessage(packet);
        setTimeout(() => { try { bc.close(); } catch (_) {} }, 100);
      }
    } catch (_) {}
  }, [room]);

  // Live Quick Reactions (👏 🙏 💜 🔥) & Instructor Asana Pose Cue
  const handleSendReaction = (emoji) => {
    const activeAcc = getCurrentAccount();
    const sender = user?.name || activeAcc?.name || (isInstructorRole ? 'Host' : 'Student');
    setReactionOverlay({ id: Date.now(), emoji, sender });
    setTimeout(() => setReactionOverlay(null), 3200);
    broadcastLivePacket({ type: 'reaction', emoji, sender }, false);
  };

  const handleChangePoseCue = (pose) => {
    setLivePoseCue(pose);
    const guide = LIVE_POSE_GUIDES[pose];
    if (guide) {
      setPoseTimerRemaining(guide.holdSec);
      setPoseTimerRunning(false);
    }
    broadcastLivePacket({ type: 'pose_cue', pose }, true);
  };

  const handleTogglePoseTimer = () => {
    const defaultSec = LIVE_POSE_GUIDES[livePoseCue]?.holdSec || 30;
    const nextSeconds = poseTimerRemaining <= 0 ? defaultSec : poseTimerRemaining;
    const nextRunning = !poseTimerRunning;
    setPoseTimerRemaining(nextSeconds);
    setPoseTimerRunning(nextRunning);
    if (isInstructorRole) {
      broadcastLivePacket({ type: 'pose_timer_sync', seconds: nextSeconds, running: nextRunning }, true);
    }
  };

  const handleResetPoseTimer = () => {
    const defaultSec = LIVE_POSE_GUIDES[livePoseCue]?.holdSec || 30;
    setPoseTimerRemaining(defaultSec);
    setPoseTimerRunning(false);
    if (isInstructorRole) {
      broadcastLivePacket({ type: 'pose_timer_sync', seconds: defaultSec, running: false }, true);
    }
  };

  const handleToggleAmbience = (trackId) => {
    setLiveAmbience(trackId);
    try {
      if (trackId === 'off') {
        audioEngine.stopAmbient();
      } else {
        audioEngine.startAmbient(trackId);
      }
    } catch (_) {}
  };

  const handleRingGuidedBell = () => {
    try { audioEngine.playGentleChime(); } catch (_) {}
    if (isInstructorRole) {
      broadcastLivePacket({ type: 'chime_bell' }, true);
    }
  };

  const handleSubmitPinnedQa = (e) => {
    e.preventDefault();
    const text = qaDraft.trim();
    if (!text) return;
    const activeAcc = getCurrentAccount();
    const sender = user?.name || activeAcc?.name || (isInstructorRole ? 'Host' : 'Student');
    setPinnedQuestion({ text, sender });
    setQaDraft('');
    setShowQaComposer(false);
    broadcastLivePacket({ type: 'pin_qa', text, sender }, true);
  };

  const handleClearPinnedQa = () => {
    setPinnedQuestion(null);
    broadcastLivePacket({ type: 'clear_qa' }, true);
  };

  // Send in-room chat message via LiveKit Data Channel or WebRTC
  const handleSendChatMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    if (room?.localParticipant) {
      try {
        const payload = new TextEncoder().encode(JSON.stringify({
          type: 'chat',
          message: chatInput.trim()
        }));
        room.localParticipant.publishData(payload, { reliable: true });
      } catch (e) {
        console.error('Chat error:', e);
      }
    }

    // Broadcast chat message via PeerJS multi-device data channel
    activeConnsRef.current.forEach(conn => {
      try {
        if (conn && conn.open) {
          conn.send({
            type: 'chat',
            text: chatInput.trim(),
            sender: user?.name || (isInstructorRole ? (activeClass?.instructor || 'NITHYA Master') : 'Student')
          });
        }
      } catch (_) {}
    });

    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('nithya_live_class_channel');
        bc.postMessage({
          type: 'chat',
          text: chatInput.trim(),
          sender: user?.name || (isInstructorRole ? 'Instructor' : 'Student')
        });
        setTimeout(() => { try { bc.close(); } catch (_) {} }, 100);
      }
    } catch (_) {}

    const senderLabel = user?.name || (isInstructorRole ? 'Instructor' : 'You');
    const newMsgObj = {
      id: `msg-${Date.now()}`,
      sender: senderLabel,
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isLocal: true
    };
    const nextChatList = [...chatMessages, newMsgObj];
    setChatMessages(nextChatList);
    setChatInput('');

    const activeAcc = getCurrentAccount();
    if (activeAcc) {
      saveUserCallRecord({
        sessionId: activeRoomSessionId || activeClass?.id || 'live-session',
        title: activeClass?.title || activeClass?.name || 'Live Yoga Session',
        role: isInstructorRole ? 'host' : 'student',
        partners: connectedStudentsList.map(s => s?.name).filter(Boolean),
        chatMessages: nextChatList.filter(m => !m.isSystem),
        durationSeconds: sessionSeconds,
        startedAt: callStartIsoRef.current || new Date().toISOString()
      }, activeAcc);
    }
  };

  // Leave Class (with immediate hardware camera & mic teardown)
  const handleLeave = async () => {
    const classId = activeClass?.id || 'cls-1';
    const studentInfo = loadStorage('nithya_student_session', null);
    const currentTabId = tabIdRef.current;
    const participantId = isInstructorRole ? 'instructor-primary' : (studentInfo?.phone || user?.phone || `student-${currentTabId}`);

    // 1. Explicitly notify backend session manager of leave
    try {
      await apiFetch('/api/live/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId,
          participantId,
          tabId: currentTabId,
          temporary: false
        })
      });
    } catch (_) {}

    // 2. Server-backed attendance leave
    const memberToken = localStorage.getItem('nithya_auth_token');
    if (memberToken) {
      apiFetch('/api/attendance/leave', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${memberToken}`
        },
        body: JSON.stringify({ classId })
      }).catch(err => console.warn('Attendance leave logging note:', err.message));
    }

    // 3. Disconnect LiveKit room
    if (room) {
      try {
        room.disconnect();
      } catch (e) {}
    }

    // 4. Release all hardware camera & microphone tracks immediately
    if (localStream) {
      try {
        localStream.getTracks().forEach(t => {
          t.stop();
          t.enabled = false;
        });
      } catch (_) {}
    }
    if (screenStream) {
      try {
        screenStream.getTracks().forEach(t => {
          t.stop();
          t.enabled = false;
        });
      } catch (_) {}
    }

    // Log completed call & chat history strictly under the signed-in account
    const activeAcc = getCurrentAccount();
    const resolvedRoomId = activeRoomSessionId || activeClass?.id || 'live-session';
    if (activeAcc) {
      saveUserCallRecord({
        sessionId: resolvedRoomId,
        title: activeClass?.title || activeClass?.name || 'Live Yoga Session',
        role: isInstructorRole ? 'host' : 'student',
        status: 'Completed',
        partners: connectedStudentsList.map(s => s?.name).filter(Boolean),
        chatMessages: chatMessages.filter(m => !m.isSystem),
        durationSeconds: sessionSeconds,
        startedAt: callStartIsoRef.current || new Date().toISOString(),
        endedAt: new Date().toISOString()
      }, activeAcc);
    }

    // Expire link automatically if host leaves permanently
    if (isInstructorRole && resolvedRoomId && resolvedRoomId !== 'cls-1') {
      markLiveSessionExpired(resolvedRoomId);
    }

    localStreamRef.current = null;
    try { audioEngine.stopAmbient(); } catch (_) {}
    setLiveAmbience('off');
    setPoseTimerRunning(false);
    setRoom(null);
    setLocalStream(null);
    setScreenStream(null);
    setConnectionState('disconnected');
    setSessionStage('ended');
    if (onLeaveClass) onLeaveClass();
  };

  // End Class For All Participants (Instructor Only) -> Expires link immediately!
  const handleEndClassForAll = async () => {
    const confirmMsg = lang === 'ta'
      ? 'அனைத்து மாணவர்களுக்கும் இந்த வகுப்பை நிறைவு செய்ய விரும்புகிறீர்களா? இந்த இணைப்பு (Link) காலாவதியாகிவிடும்.'
      : 'End this yoga class for all participants? The invite link will expire immediately.';
    if (!window.confirm(confirmMsg)) return;

    const endId = activeRoomSessionId || activeClass?.id;
    if (endId) {
      markLiveSessionExpired(endId);
    }

    // Broadcast class-ended via PeerJS multi-device data channel
    activeConnsRef.current.forEach(conn => {
      try {
        if (conn && conn.open) {
          conn.send({ type: 'class-ended' });
        }
      } catch (_) {}
    });

    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('nithya_live_class_channel');
        bc.postMessage({ type: 'class-ended' });
        setTimeout(() => { try { bc.close(); } catch (_) {} }, 100);
      }
    } catch (_) {}

    // 1. Broadcast end-class packet to all connected students
    if (room?.localParticipant) {
      try {
        const payload = new TextEncoder().encode(JSON.stringify({ type: 'class-ended' }));
        room.localParticipant.publishData(payload, { reliable: true });
      } catch (err) {
        console.warn('Broadcast class-ended note:', err.message);
      }
    }

    // 2. Call backend trainer end class endpoint (for BOTH activeRoomSessionId and activeClass?.id)
    const trainerToken = localStorage.getItem('nithya_admin_token') || localStorage.getItem('nithya_trainer_token') || localStorage.getItem('nithya_auth_token');
    const classIdToEnd = endId || activeClass?.id;
    if (trainerToken && classIdToEnd) {
      try {
        await apiFetch(`/api/trainer/classes/${encodeURIComponent(classIdToEnd)}/end`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${trainerToken}` }
        });
      } catch (apiErr) {
        console.warn('Backend end class error:', apiErr.message);
      }
    }

    // 3. Update localStorage classes status
    try {
      const stored = loadStorage('nithya_classes', []);
      const updated = stored.map(c => c.id === classId ? { ...c, status: 'ended' } : c);
      saveStorage('nithya_classes', updated);
    } catch (_) {}

    // 4. Terminate studio session and leave
    handleLeave();
  };

  const classDurationMins = Number(activeClass?.duration) || 45;
  const currentAttendancePct = Math.min(100, Math.round((sessionSeconds / (classDurationMins * 60)) * 100));

  // Verify and Record Attendance (Phase 6: 70% threshold rule)
  const handleVerifyAttendance = (forcedPresent = false) => {
    setHasAttendanceRecorded(true);
    const durationMins = Math.max(1, Math.round(sessionSeconds / 60));
    const isPresent = forcedPresent || currentAttendancePct >= 70;
    const finalPct = forcedPresent ? Math.max(currentAttendancePct, 75) : currentAttendancePct;

    const studentInfo = loadStorage('nithya_student_session', null);
    const logRecord = {
      id: `att-live-${Date.now()}`,
      studentName: studentInfo?.name || (user?.name && user.name !== 'Yoga Practitioner' && user.name !== 'Yoga Member' ? user.name : 'Yoga Student'),
      phone: studentInfo?.phone || user?.phone || '',
      classId: activeClass?.id || 'cls-1',
      className: activeClass?.title || activeClass?.name || 'Hatha Yoga Flow',
      instructor: activeClass?.instructor || 'NITHYA Master',
      date: new Date().toISOString().split('T')[0],
      durationMinutes: durationMins,
      attendancePercent: finalPct,
      status: isPresent ? 'Present (70%+)' : `Incomplete (${finalPct}%)`,
      timestamp: new Date().toISOString()
    };

    try {
      const existingLogs = loadStorage('nithya_attendance_logs', []);
      const updatedLogs = [logRecord, ...existingLogs.filter(l => !(l.phone === logRecord.phone && l.classId === logRecord.classId && l.date === logRecord.date))];
      saveStorage('nithya_attendance_logs', updatedLogs);
    } catch (_) {}

    // Send to backend SQLite if available
    const memberToken = localStorage.getItem('nithya_auth_token') || localStorage.getItem('nithya_admin_token');
    if (memberToken) {
      apiFetch('/api/attendance', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${memberToken}` },
        body: JSON.stringify({
          classId: logRecord.classId,
          durationSeconds: sessionSeconds,
          status: isPresent ? 'present' : 'incomplete'
        })
      }).catch(() => {});
    }

    if (onRecordAttendance) {
      onRecordAttendance(logRecord);
    }
  };

  // Continuous background attendance logging for students
  useEffect(() => {
    if (isInstructorRole || connectionState !== 'connected' || sessionSeconds < 5) return;

    const rawStudentInfo = loadStorage('nithya_student_session', null);
    const cleanPhone = (rawStudentInfo?.phone || user?.phone || '').replace(/\D/g, '');
    const cleanName = rawStudentInfo?.name || user?.name;
    if (!cleanName || cleanPhone.length < 10) return;

    const classId = activeClass?.id || 'cls-1';
    const classTitle = activeClass?.title || activeClass?.name || 'Morning Yoga Flow';
    const totalExpectedSec = (activeClass?.duration || 60) * 60;
    const currentPct = Math.min(100, Math.max(5, Math.round((sessionSeconds / totalExpectedSec) * 100)));
    const durationMins = Math.max(1, Math.round(sessionSeconds / 60));

    try {
      const existingLogs = loadStorage('nithya_attendance_logs', []);
      const currentLog = {
        id: `att-${cleanPhone}-${classId}`,
        studentName: cleanName,
        name: cleanName,
        phone: cleanPhone,
        studentPhone: cleanPhone,
        classId,
        className: classTitle,
        classTitle,
        instructor: activeClass?.instructor || 'NITHYA Master',
        date: new Date().toISOString().split('T')[0],
        durationMinutes: durationMins,
        durationSeconds: sessionSeconds,
        attendancePercent: currentPct,
        status: currentPct >= 70 ? 'Present (70%+)' : `Incomplete (${currentPct}%)`,
        joinedAt: rawStudentInfo?.joinedAt || new Date().toISOString()
      };

      const updated = [currentLog, ...existingLogs.filter(l => !((l.phone || l.studentPhone || '').replace(/\D/g, '') === cleanPhone && l.classId === classId))];
      saveStorage('nithya_attendance_logs', updated);
    } catch (_) {}
  }, [sessionSeconds, connectionState, isInstructorRole, activeClass, user]);

  // Generate shareable live class link (uses production URL with student parameter and unique session ID)
  const getShareableClassLink = () => {
    const classId = activeRoomSessionId || activeClass?.id || 'live-session';
    return getProductionLiveUrl(classId, { join: 'student' });
  };

    // Expire any ended room ID and generate a fresh unique room link each time
  const handleStartNewClassSession = () => {
    if (!isInstructorRole) {
      if (onNavigateAdmin) onNavigateAdmin();
      return;
    }
    const candidateId = sessionId && sessionId !== 'live-session' && sessionId !== 'cls-1' && sessionStage !== 'ended' && !isLiveSessionExpired(sessionId)
      ? sessionId
      : (activeRoomSessionId && activeRoomSessionId !== 'live-session' && activeRoomSessionId !== 'cls-1' && sessionStage !== 'ended' && !isLiveSessionExpired(activeRoomSessionId)
          ? activeRoomSessionId
          : null);
    const uniqueRoomId = candidateId || `room-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    setActiveRoomSessionId(uniqueRoomId);
    setSessionStage('ready');
    setShowShareModal(true);
  };

  const handleCancelShareModal = () => {
    // Closing an unstarted generated invite link expires that unused link so the next click creates a fresh one
    if (connectionState !== 'connected' && activeRoomSessionId && activeRoomSessionId.startsWith('room-')) {
      markLiveSessionExpired(activeRoomSessionId);
      const trainerToken = localStorage.getItem('nithya_admin_token') || localStorage.getItem('nithya_trainer_token');
      if (trainerToken) {
        apiFetch(`/api/trainer/classes/${encodeURIComponent(activeRoomSessionId)}/end`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${trainerToken}` }
        }).catch(() => {});
      }
      setActiveRoomSessionId('');
    }
    setShowShareModal(false);
    if (connectionState !== 'connected') {
      setSessionStage('idle');
    }
  };

  useEffect(() => {
    if (showShareModal && typeof document !== 'undefined') {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [showShareModal]);

  const handleContinueToClassroom = () => {
    setShowShareModal(false);
    setSessionStage('connecting');
    if (connectionState !== 'connected' && connectionState !== 'connecting') {
      connectToRoom(activeRoomSessionId);
    }
  };

  // Phase 4: Copy link with feedback
  const handleCopyShareLink = async () => {
    const url = getShareableClassLink();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
        return;
      }
    } catch (_) {}
    try {
      const input = document.createElement('textarea');
      input.value = url;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.focus();
      input.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(input);
      if (successful) {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
        return;
      }
    } catch (_) {}
    prompt(lang === 'ta' ? 'நேரலை வகுப்பு லிங்க்:' : 'Live Class Link:', url);
  };

  // Phase 4: Share via WhatsApp (includes web link and direct app deep link)
  const handleWhatsAppShare = () => {
    const url = getShareableClassLink();
    const classId = activeRoomSessionId || activeClass?.id || 'live-session';
    const appLaunchScheme = `nithyayoga://live?id=${encodeURIComponent(classId)}&join=student`;
    const title = activeClass?.title || activeClass?.name || 'Hatha Yoga Flow';
    const instructor = activeClass?.instructor || 'NITHYA Master';
    const text = lang === 'ta'
      ? `🧘 *நித்யா யோகா நேரலை வகுப்பிற்கு உங்களை அன்புடன் அழைக்கிறோம்!*\n\nவகுப்பு: *${title}*\nபயிற்றுநர்: *${instructor}*\n\n🌐 *நேரலை வகுப்பில் இணைய லிங்க் (Web & App):*\n${url}\n\n📲 *ஆப் வைத்திருப்பவர்கள் நேரடியாகத் திறக்க:*\n${appLaunchScheme}`
      : `🧘 *Join Live Yoga Class with NITHYA Yoga Studio*\n\nClass: *${title}*\nInstructor: *${instructor}*\n\n🌐 *Tap to Join Live Class (Web & App):*\n${url}\n\n📲 *Direct App Launch (If App Installed):*\n${appLaunchScheme}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleNativeShare = async () => {
    const url = getShareableClassLink();
    const title = activeClass?.title || activeClass?.name || 'Hatha Yoga Flow';
    if (navigator.share) {
      try {
        await navigator.share({
          title: `NITHYA Yoga: ${title}`,
          text: lang === 'ta' ? `🧘 நித்யா யோகா நேரலை வகுப்பில் இணையுங்கள்:` : `🧘 Join NITHYA Yoga Live Class:`,
          url
        });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    handleCopyShareLink();
  };

  // Phase 10 Test 12: Network drop & reconnect simulation
  const handleSimulateNetworkDrop = () => {
    setIsSimulatingDisconnect(true);
    setConnectionState('connecting');
    setTimeout(() => {
      setIsSimulatingDisconnect(false);
      setConnectionState('connected');
      setReconnectCount(prev => prev + 1);
    }, 1200);
  };

  // Test backend connection
  const handleTestBackend = async () => {
    setTestBackendStatus('testing');
    try {
      const clean = (backendUrl || '').trim().replace(/\/+$/, '');
      const testUrl = clean ? `${clean}/api/health` : '/api/health';
      const res = await fetch(testUrl);
      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.status === 'ok' || data.name)) {
        setTestBackendStatus('success');
      } else {
        setTestBackendStatus('error');
      }
    } catch (_) {
      setTestBackendStatus('error');
    }
  };

  // Save LiveKit Server Credentials dynamically
  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setIsSavingConfig(true);

    try {
      setApiBaseUrl(backendUrl);

      if (configApiKey || configApiSecret || configUrl) {
        const adminToken = localStorage.getItem('nithya_admin_token');
        const headers = {};
        if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;

        const data = await apiFetch('/api/livekit/config', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            serverUrl: configUrl,
            apiKey: configApiKey,
            apiSecret: configApiSecret
          })
        });

        if (data.success) {
          setNeedsSetup(false);
        }
      }

      setShowConfigModal(false);
      connectToRoom();
    } catch (err) {
      alert(err.message || 'Error saving LiveKit configuration');
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Toggle Fullscreen
  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Determine spotlighted participant & resilient local presence
  const studentInfoForPresence = loadStorage('nithya_student_session', null);
  const currentAcctForPresence = getCurrentAccount();
  const localPhoneRaw = isInstructorRole
    ? (user?.phone || currentAcctForPresence?.phone || '')
    : (studentInfoForPresence?.phone || user?.phone || currentAcctForPresence?.phone || '');
  const localPhoneDigits = String(localPhoneRaw).replace(/\D/g, '');
  const localDisplayName = isInstructorRole
    ? (user?.name && user.name !== 'Yoga Student' ? user.name : (currentAcctForPresence?.name || 'NITHYA Master'))
    : (studentInfoForPresence?.name || currentAcctForPresence?.name || (user?.name && user.name !== 'Kavitha Ram' && user.name !== 'Yoga Practitioner' && user.name !== 'NITHYA Master' ? user.name : 'Yoga Student'));

  const localWebrtcParticipant = {
    identity: isInstructorRole ? 'instructor-local' : (myPeerIdRef.current || localPhoneDigits || user?.id || 'student-local'),
    name: localDisplayName,
    role: isInstructorRole ? 'instructor' : 'student',
    phone: localPhoneRaw,
    stream: localStream,
    isLocal: true,
    isInstructor: isInstructorRole
  };

  const blockedDemoNames = ['Yoga Practitioner', 'Yoga Practice', 'Practitioner', 'Kavitha Ram', 'NITHYA Master', 'Yoga Member', 'Yoga Student', 'Student', 'Yoga Teacher'];
  const isSameAsLocalUser = (candidate) => {
    if (!candidate) return true;
    const candPhone = String(candidate.phone || '').replace(/\D/g, '');
    if (localPhoneDigits.length >= 6 && candPhone && candPhone === localPhoneDigits) return true;
    if (myPeerIdRef.current && (candidate.identity === myPeerIdRef.current || candidate.id === myPeerIdRef.current)) return true;
    if (candidate.identity === localWebrtcParticipant.identity) return true;
    if (!isInstructorRole && candidate.name && candidate.name.trim() === localDisplayName.trim() && (!candPhone || candPhone === localPhoneDigits)) return true;
    return false;
  };

  const remoteStudentPeers = Object.values(remoteStreams || {}).filter(r =>
    r &&
    r.role !== 'instructor' &&
    !String(r.identity || '').endsWith('-trainer') &&
    !isSameAsLocalUser(r) &&
    !blockedDemoNames.includes(r.name)
  );

  const mergedStudentRaw = [...connectedStudentsList];
  remoteStudentPeers.forEach(rp => {
    const rpPhone = String(rp.phone || '').replace(/\D/g, '');
    const exists = mergedStudentRaw.some(s =>
      s && (s.identity === rp.identity || s.id === rp.identity || (rpPhone.length >= 6 && String(s.phone || '').replace(/\D/g, '') === rpPhone))
    );
    if (!exists) {
      mergedStudentRaw.push({
        id: rp.identity,
        identity: rp.identity,
        name: rp.name || 'Participant',
        phone: rp.phone || '',
        role: 'student',
        stream: rp.stream || null
      });
    }
  });

  const simulatedPeers = (!room && mergedStudentRaw.length > 0)
    ? mergedStudentRaw
        .filter(s =>
          s &&
          s.role !== 'instructor' &&
          !String(s.identity || '').startsWith('instructor') &&
          !['Yoga Practitioner', 'Yoga Practice', 'Practitioner', 'Kavitha Ram', 'Yoga Member', 'Yoga Student', 'Student', 'NITHYA Master'].includes(s.name) &&
          !blockedDemoNames.includes(s.name) &&
          !isSameAsLocalUser(s) &&
          (Boolean(s.phone && String(s.phone).replace(/\D/g, '').length >= 6) || Boolean(s.identity))
        )
        .map(s => {
          const sPhone = String(s.phone || '').replace(/\D/g, '');
          const remoteObj = Object.values(remoteStreams).find(r =>
            r && (r.identity === s.identity || (sPhone.length >= 6 && String(r.phone || '').replace(/\D/g, '') === sPhone) || r.name === s.name)
          );
          return {
            identity: s.identity || s.id || s.phone || s.name,
            name: s.name,
            role: 'student',
            phone: s.phone,
            joinedAt: s.joinedAt,
            stream: remoteObj ? remoteObj.stream : (s.stream || null),
            isLocal: false,
            isInstructor: false
          };
        })
    : [];

  const remoteHostEntry = Object.values(remoteStreams || {}).find(r =>
    r && (r.role === 'instructor' || String(r.identity || '').endsWith('-trainer'))
  );
  const isHostActuallyConnected = Boolean(isInstructorRole || teacherStream || remoteHostEntry || teacherOnline);

  const instructorPeer = (!isInstructorRole && isHostActuallyConnected) ? [{
    identity: remoteHostEntry?.identity || 'instructor-lead',
    name: connectedHostName || (remoteHostEntry?.name && remoteHostEntry.name !== 'Host' ? remoteHostEntry.name : '') || activeClass?.instructor || 'Host',
    role: 'instructor',
    isInstructor: true,
    isLocal: false,
    stream: teacherStream || remoteHostEntry?.stream || null
  }] : [];

  const allParticipants = room
    ? [room.localParticipant, ...participants.filter(p => p && p.role !== 'instructor' && !String(p.identity || '').startsWith('instructor') && !blockedDemoNames.includes(p.name))]
    : (isInstructorRole
        ? [localWebrtcParticipant, ...simulatedPeers]
        : [...instructorPeer, localWebrtcParticipant, ...simulatedPeers]);

  // Interactive Google Meet Spotlight:
  // 1. If user clicked/tapped a participant, spotlight that participant on the main stage.
  // 2. Otherwise default:
  //    - For Student: Teacher is on main stage.
  //    - For Instructor: Student (if present with stream) is on main stage, or local instructor.
  let spotlightParticipant = null;
  if (spotlightParticipantId) {
    spotlightParticipant = allParticipants.find(p => p?.identity === spotlightParticipantId || p?.id === spotlightParticipantId);
  }
  if (!spotlightParticipant) {
    if (isInstructorRole) {
      const remoteStudent = allParticipants.find(p => !p?.isLocal && p?.role !== 'instructor' && p?.stream);
      spotlightParticipant = remoteStudent || localWebrtcParticipant;
    } else {
      const leadInstructor = allParticipants.find(p => !p?.isLocal && (p?.isInstructor || p?.role === 'instructor'));
      const firstRemotePeer = allParticipants.find(p => !p?.isLocal);
      spotlightParticipant = leadInstructor || firstRemotePeer || localWebrtcParticipant;
    }
  }

  // Other non-spotlighted participants
  const otherParticipants = allParticipants.filter(p => p && p.identity !== spotlightParticipant?.identity);

  const getRemoteMediaState = (p) => {
    if (!p || p.isLocal) return null;
    const pPhone = String(p.phone || '').replace(/\D/g, '');
    if (p.identity && remoteMediaStates[p.identity]) return remoteMediaStates[p.identity];
    if (p.id && remoteMediaStates[p.id]) return remoteMediaStates[p.id];
    if (pPhone.length >= 6 && remoteMediaStates[`phone:${pPhone}`]) return remoteMediaStates[`phone:${pPhone}`];
    if ((p.isInstructor || p.role === 'instructor') && remoteMediaStates['instructor-lead']) {
      return remoteMediaStates['instructor-lead'];
    }
    return null;
  };

  // Student count calculation: strictly genuine connected students only
  const realStudentsList = mergedStudentRaw
    .filter(s =>
      s &&
      s.role !== 'instructor' &&
      !String(s.identity || '').startsWith('instructor') &&
      s.identity !== 'instructor-lead' &&
      s.identity !== 'instructor-local' &&
      !['Yoga Practitioner', 'Yoga Practice', 'Practitioner', 'Kavitha Ram', 'NITHYA Master', 'Yoga Member', 'Yoga Student', 'Student'].includes(s.name) &&
      !blockedDemoNames.includes(s.name) &&
      Boolean((s.phone && String(s.phone).replace(/\D/g, '').length >= 10) || String(s.identity || '').includes('-peer-'))
    )
    .map(s => {
      const sPhone = String(s.phone || '').replace(/\D/g, '');
      const remoteObj = Object.values(remoteStreams).find(r => r && ((sPhone.length >= 6 && String(r.phone || '').replace(/\D/g, '') === sPhone) || r.identity === s.identity || r.name === s.name));
      return {
        ...s,
        identity: s.identity || s.id || s.phone || s.name,
        stream: remoteObj ? remoteObj.stream : (s.stream || null)
      };
    });

  const currentStudentCount = isInstructorRole
    ? realStudentsList.length
    : (realStudentsList.some(s => isSameAsLocalUser(s)) ? realStudentsList.length : realStudentsList.length + 1);

  return (
    <div className={`livekit-yoga-studio-container ${isFullscreen ? 'fullscreen-mode' : ''}`} ref={containerRef}>
      {/* 2-Step Share Modal — Exact Match to User's 3D Celestial Glass Prototype */}
      {showShareModal && (typeof document !== 'undefined' && document.body ? createPortal(
        <div className="live-share-modal-overlay" onClick={handleCancelShareModal}>
          <div className="user-live-ready-viewport live-share-modal-card" onClick={e => e.stopPropagation()}>
            {/* Header: Brand + 3D Chakra Meditating Hero */}
            <header className="user-live-ready-header">
              <div className="user-live-brand-col">
                <div className="user-live-brand-title-row">
                  <span className="user-live-logo-icon">❀</span>
                  <h1 className="user-live-brand-title">Nithya</h1>
                </div>
                <p className="user-live-brand-tagline">Breathe · Balance · Be You</p>
              </div>
              <div className="user-live-hero-avatar-wrap">
                <img
                  src="assets/images/chakra-meditation.jpg"
                  alt="Nithya 7 Chakras Yoga Meditation Visual"
                  className="user-live-chakra-avatar-img"
                />
              </div>
            </header>

            {/* Card 1: Ready Card */}
            <section className="user-glass-card user-ready-card modal-header-row" id="readyCard">
              <div className="user-broadcast-box modal-header-icon-box">
                <Radio size={36} className="text-white animate-pulse" />
              </div>

              <div className="user-ready-content modal-header-title-wrap">
                <h2 className="user-ready-title modal-title" title="Live Class Link Ready!">
                  🎉 Live Class Link<br />
                  <span>Ready!</span>
                  {/* Live Class Link Ready! */}
                </h2>
                <p className="user-ready-desc modal-subtitle">Share the invitation with your students.</p>
              </div>

              <button
                type="button"
                className="user-close-btn modal-close-btn"
                onClick={handleCancelShareModal}
                aria-label="Close"
              >
                ×
              </button>
            </section>

            {/* Card 2: Main Class Card */}
            <section className="user-glass-card user-class-card">
              <div className="user-class-info-row modal-class-info-card">
                <div className="user-class-image-box">
                  <img
                    src="assets/images/chakra-meditation.jpg"
                    alt="Yoga Class 3D Visual"
                  />
                </div>

                <div className="user-class-meta-col modal-class-info-meta">
                  <p className="user-class-eyebrow modal-info-label">YOGA CLASS</p>
                  <h3 className="user-class-headline modal-class-title">{activeClass?.title || activeClass?.name || 'Hatha Yoga'}</h3>
                  <p className="user-class-instructor modal-instructor-text">
                    Instructor:<br />
                    <strong>{activeClass?.instructor || 'NITHYA Master'}</strong>
                  </p>
                </div>

                <div className="modal-badge-container">
                  <span className={`user-status-badge modal-status-badge ${(sessionStage === 'live' || connectionState === 'connected') ? 'badge-live' : 'badge-ready'}`}>
                    {(sessionStage === 'live' || connectionState === 'connected') ? (
                      <>
                        <span className="modal-pulse-dot"></span>
                        LIVE
                      </>
                    ) : (
                      '● READY'
                    )}
                  </span>
                </div>
              </div>

              {/* Unique Live Invite Link Section */}
              <section className="user-link-section modal-invite-section">
                <p className="user-link-title modal-invite-label">🔗 Unique Live Invite Link:</p>

                <div className="user-link-box modal-invite-field-box">
                  <span className="user-invite-url-text modal-invite-url-scroll select-all font-mono" id="inviteLink">
                    {getShareableClassLink()}
                  </span>

                  <button
                    type="button"
                    className="user-copy-icon-btn modal-copy-field-btn"
                    onClick={handleCopyShareLink}
                    aria-label="Copy invite link"
                    title="Copy Link"
                  >
                    {copiedLink ? <Check size={18} className="text-emerald-300" /> : <Copy size={18} />}
                  </button>
                </div>
                {copiedLink && (
                  <div className="modal-copy-toast mt-2 text-xs font-bold text-emerald-400">
                    ✓ {lang === 'ta' ? 'லிங்க் வெற்றிகரமாக நகலெடுக்கப்பட்டது!' : 'Invite link copied successfully!'}
                  </div>
                )}
              </section>

              {/* Action Buttons Matching User Prototype */}
              <div className="modal-actions-grid">
                {/* 1. WhatsApp Button */}
                <button
                  type="button"
                  className="user-action-btn user-btn-whatsapp modal-action-btn btn-whatsapp"
                  onClick={handleWhatsAppShare}
                  id="whatsappBtn"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="user-btn-label-cluster">
                      <span className="text-lg">☎</span>
                      <span>Share with Students on WhatsApp</span>
                    </div>
                    <ArrowRight size={18} />
                  </div>
                </button>

                {/* 2 & 3. Small Action Buttons Grid */}
                <div className="user-small-actions-row modal-action-btn-row">
                  <button
                    type="button"
                    className="user-action-btn user-btn-secondary modal-action-btn btn-secondary-pill"
                    onClick={handleCopyShareLink}
                    id="copyBtn"
                  >
                    {copiedLink ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                    <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                  </button>

                  <button
                    type="button"
                    className="user-action-btn user-btn-secondary modal-action-btn btn-secondary-pill"
                    onClick={handleNativeShare}
                    id="shareBtn"
                  >
                    <Share2 size={16} />
                    <span>Share Link</span>
                  </button>
                </div>

                {/* 4. Continue to Live Classroom Large Button */}
                <button
                  type="button"
                  className="user-action-btn user-btn-continue modal-action-btn btn-continue-primary"
                  onClick={handleContinueToClassroom}
                  id="continueBtn"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🚀</span>
                      <div className="text-left leading-snug">
                        <div>Continue to Live</div>
                        <div>Classroom</div>
                      </div>
                    </div>
                    <ArrowRight size={22} />
                  </div>
                </button>
              </div>

              {/* Floating 3D Glowing Petals matching the image */}
              <span className="user-floating-petal user-petal-1" aria-hidden="true">🌸</span>
              <span className="user-floating-petal user-petal-2" aria-hidden="true">🌸</span>
              <span className="user-floating-petal user-petal-3" aria-hidden="true">🌸</span>
              <span className="user-floating-petal user-petal-4" aria-hidden="true">🌸</span>
            </section>
          </div>
        </div>,
        document.body
      ) : (
        <div className="live-share-modal-overlay" onClick={handleCancelShareModal}>
          <div className="user-live-ready-viewport live-share-modal-card" onClick={e => e.stopPropagation()}>
            <header className="user-live-ready-header">
              <div className="user-live-brand-col">
                <div className="user-live-brand-title-row">
                  <span className="user-live-logo-icon">❀</span>
                  <h1 className="user-live-brand-title">Nithya</h1>
                </div>
                <p className="user-live-brand-tagline">Breathe · Balance · Be You</p>
              </div>
              <div className="user-live-hero-avatar-wrap">
                <img
                  src="assets/images/chakra-meditation.jpg"
                  alt="Nithya 7 Chakras Yoga Meditation Visual"
                  className="user-live-chakra-avatar-img"
                />
              </div>
            </header>

            <section className="user-glass-card user-ready-card modal-header-row" id="readyCard">
              <div className="user-broadcast-box modal-header-icon-box">
                <Radio size={36} className="text-white animate-pulse" />
              </div>

              <div className="user-ready-content modal-header-title-wrap">
                <h2 className="user-ready-title modal-title" title="Live Class Link Ready!">
                  🎉 Live Class Link<br />
                  <span>Ready!</span>
                </h2>
                <p className="user-ready-desc modal-subtitle">Share the invitation with your students.</p>
              </div>

              <button
                type="button"
                className="user-close-btn modal-close-btn"
                onClick={handleCancelShareModal}
                aria-label="Close"
              >
                ×
              </button>
            </section>

            <section className="user-glass-card user-class-card">
              <div className="user-class-info-row modal-class-info-card">
                <div className="user-class-image-box">
                  <img
                    src="assets/images/chakra-meditation.jpg"
                    alt="Yoga Class 3D Visual"
                  />
                </div>

                <div className="user-class-meta-col modal-class-info-meta">
                  <p className="user-class-eyebrow modal-info-label">YOGA CLASS</p>
                  <h3 className="user-class-headline modal-class-title">{activeClass?.title || activeClass?.name || 'Hatha Yoga'}</h3>
                  <p className="user-class-instructor modal-instructor-text">
                    Instructor:<br />
                    <strong>{activeClass?.instructor || 'NITHYA Master'}</strong>
                  </p>
                </div>

                <div className="modal-badge-container">
                  <span className={`user-status-badge modal-status-badge ${(sessionStage === 'live' || connectionState === 'connected') ? 'badge-live' : 'badge-ready'}`}>
                    {(sessionStage === 'live' || connectionState === 'connected') ? (
                      <>
                        <span className="modal-pulse-dot"></span>
                        LIVE
                      </>
                    ) : (
                      '● READY'
                    )}
                  </span>
                </div>
              </div>

              <section className="user-link-section modal-invite-section">
                <p className="user-link-title modal-invite-label">🔗 Unique Live Invite Link:</p>

                <div className="user-link-box modal-invite-field-box">
                  <span className="user-invite-url-text modal-invite-url-scroll select-all font-mono" id="inviteLink">
                    {getShareableClassLink()}
                  </span>

                  <button
                    type="button"
                    className="user-copy-icon-btn modal-copy-field-btn"
                    onClick={handleCopyShareLink}
                    aria-label="Copy invite link"
                    title="Copy Link"
                  >
                    {copiedLink ? <Check size={18} className="text-emerald-300" /> : <Copy size={18} />}
                  </button>
                </div>
                {copiedLink && (
                  <div className="modal-copy-toast mt-2 text-xs font-bold text-emerald-400">
                    ✓ {lang === 'ta' ? 'லிங்க் வெற்றிகரமாக நகலெடுக்கப்பட்டது!' : 'Invite link copied successfully!'}
                  </div>
                )}
              </section>

              <div className="modal-actions-grid">
                <button
                  type="button"
                  className="user-action-btn user-btn-whatsapp modal-action-btn btn-whatsapp"
                  onClick={handleWhatsAppShare}
                  id="whatsappBtn"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="user-btn-label-cluster">
                      <span className="text-lg">☎</span>
                      <span>Share with Students on WhatsApp</span>
                    </div>
                    <ArrowRight size={18} />
                  </div>
                </button>

                <div className="user-small-actions-row modal-action-btn-row">
                  <button
                    type="button"
                    className="user-action-btn user-btn-secondary modal-action-btn btn-secondary-pill"
                    onClick={handleCopyShareLink}
                    id="copyBtn"
                  >
                    {copiedLink ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                    <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                  </button>

                  <button
                    type="button"
                    className="user-action-btn user-btn-secondary modal-action-btn btn-secondary-pill"
                    onClick={handleNativeShare}
                    id="shareBtn"
                  >
                    <Share2 size={16} />
                    <span>Share Link</span>
                  </button>
                </div>

                <button
                  type="button"
                  className="user-action-btn user-btn-continue modal-action-btn btn-continue-primary"
                  onClick={handleContinueToClassroom}
                  id="continueBtn"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🚀</span>
                      <div className="text-left leading-snug">
                        <div>Continue to Live</div>
                        <div>Classroom</div>
                      </div>
                    </div>
                    <ArrowRight size={22} />
                  </div>
                </button>
              </div>

              <span className="user-floating-petal user-petal-1" aria-hidden="true">🌸</span>
              <span className="user-floating-petal user-petal-2" aria-hidden="true">🌸</span>
              <span className="user-floating-petal user-petal-3" aria-hidden="true">🌸</span>
              <span className="user-floating-petal user-petal-4" aria-hidden="true">🌸</span>
            </section>
          </div>
        </div>
      ))}

      {/* Floating Hand Raise & Reaction Overlay */}
      {handAlertMsg && (
        <div className="live-hand-alert-banner">
          <Hand size={17} />
          <span>{handAlertMsg}</span>
        </div>
      )}

      {reactionOverlay && (
        <div className="live-reaction-float-banner" key={reactionOverlay.id}>
          <span className="live-reaction-emoji">{reactionOverlay.emoji}</span>
          <span className="live-reaction-sender">{reactionOverlay.sender}</span>
        </div>
      )}

      {/* State 1: IDLE / NOT CONNECTED (Separate Instructor Studio vs Student Room) */}
      {connectionState === 'idle' && (
        <div className="livekit-lobby-card live-lobby-card-shell">
          <div className="lobby-artwork-wrap">
            <div className="lobby-yoga-emblem-frame">
              <img
                src="assets/images/yoga-lotus-emblem.png"
                alt={lang === 'ta' ? 'நித்யா யோகா தியான முத்திரை' : 'Nithya Yoga Padmasana'}
                className="lobby-yoga-emblem-img"
              />
            </div>
          </div>

          {mediaErrorMsg && (
            <div className="live-lobby-error-banner">
              <AlertCircle size={18} style={{ flexShrink: 0, color: '#FB7185' }} />
              <span style={{ flex: 1, fontWeight: 500 }}>{mediaErrorMsg}</span>
              <button
                type="button"
                onClick={() => setMediaErrorMsg('')}
                className="live-lobby-error-close"
                aria-label="Dismiss error"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {isInstructorRole ? (
            /* Instructor / Master Host View */
            <div className="instructor-lobby-content">
              <div className="live-lobby-role-pill is-host">
                <Crown size={14} style={{ color: '#FBBF24' }} />
                <span>{lang === 'ta' ? 'ஆசிரியர் நேரலை ஸ்டுடியோ (Host Page)' : 'Teacher Live Host Studio'}</span>
              </div>

              <h3 className="lobby-headline">
                {activeClass?.title || activeClass?.name || (lang === 'ta' ? 'ஹட யோகா ஃப்ளோ & ஆசனங்கள்' : 'Hatha Yoga Flow & Alignment')}
              </h3>
              <p className="lobby-subtext">
                {lang === 'ta'
                  ? 'புதிய நேரலை வகுப்பைத் தொடங்க கீழே உள்ள பட்டனை அழுத்தவும். தனித்துவமான லிங்க் உருவாக்கப்படும் — முடிந்ததும் அந்த லிங்க் தானாகவே காலாவதியாகிவிடும்.'
                  : 'Create a single-use live yoga room with a unique student link. Check mic and camera spacing below before going live.'}
              </p>

              {/* Hardware-Aware Media Check Toggles (Spacious Horizontal Row) */}
              <div className="live-lobby-toggle-row">
                <button
                  type="button"
                  className={`media-check-btn ${isMicOn ? 'active' : 'muted'}`}
                  onClick={handleLobbyToggleMic}
                  disabled={isMediaLoading}
                  aria-label={isMicOn ? 'Turn Microphone Off' : 'Turn Microphone On'}
                >
                  {isMediaLoading ? <RefreshCw size={15} className="animate-spin" /> : isMicOn ? <Mic size={15} /> : <MicOff size={15} />}
                  <span>{isMediaLoading ? (lang === 'ta' ? 'சரிபார்க்கிறது...' : 'Checking...') : isMicOn ? (lang === 'ta' ? 'மைக் ஆன்' : 'Mic On') : (lang === 'ta' ? 'மைக் ஆஃப்' : 'Mic Off')}</span>
                </button>

                <button
                  type="button"
                  className={`media-check-btn ${isVideoOn ? 'active' : 'muted'}`}
                  onClick={handleLobbyToggleVideo}
                  disabled={isMediaLoading}
                  aria-label={isVideoOn ? 'Turn Camera Off' : 'Turn Camera On'}
                >
                  {isMediaLoading ? <RefreshCw size={15} className="animate-spin" /> : isVideoOn ? <VideoIcon size={15} /> : <VideoOff size={15} />}
                  <span>{isMediaLoading ? (lang === 'ta' ? 'சரிபார்க்கிறது...' : 'Checking...') : isVideoOn ? (lang === 'ta' ? 'கேமரா ஆன்' : 'Camera On') : (lang === 'ta' ? 'கேமரா ஆஃப்' : 'Camera Off')}</span>
                </button>
              </div>

              <div className="live-lobby-cta-wrap">
                <button
                  type="button"
                  className="live-lobby-cta-btn"
                  onClick={handleStartNewClassSession}
                >
                  <Radio size={20} className="animate-pulse" />
                  <span>{lang === 'ta' ? 'புதிய லைவ் ரூம் உருவாக்கி தொடங்கு' : 'Create Live Room & Start Class'}</span>
                  <ArrowRight size={18} />
                </button>
              </div>

              <div className="live-lobby-switch-box">
                <button
                  type="button"
                  onClick={handleSwitchToStudentView}
                  className="live-lobby-switch-link"
                >
                  <span>{lang === 'ta' ? 'மாணவர் பார்வையில் சோதிக்க வேண்டுமா? மாணவர் பக்கத்திற்கு மாறு →' : 'Preview Student Join View →'}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Distinct Student Practitioner Pre-Join View */
            <div className="student-lobby-content">
              <div className="live-lobby-role-pill is-student">
                <Users size={14} style={{ color: '#60A5FA' }} />
                <span>{lang === 'ta' ? 'மாணவர் நேரலை இணைப்புப் பக்கம் (Student Room)' : 'Student Live Practice Room'}</span>
              </div>

              <h3 className="lobby-headline">
                {activeClass?.title || activeClass?.name || (lang === 'ta' ? 'ஹட யோகா ஃப்ளோ & ஆசனங்கள்' : 'Hatha Yoga Flow & Alignment')}
              </h3>
              <p className="lobby-subtext">
                {lang === 'ta'
                  ? `ஆசிரியர் ${activeClass?.instructor || 'நித்யா மாஸ்டர்'} வகுப்பில் இணைய உங்கள் மைக் & கேமராவை கீழே அமைக்கவும்.`
                  : `Set up your mic & camera below to join instructor ${activeClass?.instructor || 'NITHYA Master'}.`}
              </p>

              <div className="live-lobby-toggle-row">
                <button
                  type="button"
                  className={`media-check-btn ${isMicOn ? 'active' : 'muted'}`}
                  onClick={handleLobbyToggleMic}
                  disabled={isMediaLoading}
                  aria-label={isMicOn ? 'Turn Microphone Off' : 'Turn Microphone On'}
                >
                  {isMediaLoading ? <RefreshCw size={15} className="animate-spin" /> : isMicOn ? <Mic size={15} /> : <MicOff size={15} />}
                  <span>{isMediaLoading ? (lang === 'ta' ? 'சரிபார்க்கிறது...' : 'Checking...') : isMicOn ? (lang === 'ta' ? 'மைக் ஆன்' : 'Mic On') : (lang === 'ta' ? 'மைக் ஆஃப்' : 'Mic Muted')}</span>
                </button>

                <button
                  type="button"
                  className={`media-check-btn ${isVideoOn ? 'active' : 'muted'}`}
                  onClick={handleLobbyToggleVideo}
                  disabled={isMediaLoading}
                  aria-label={isVideoOn ? 'Turn Camera Off' : 'Turn Camera On'}
                >
                  {isMediaLoading ? <RefreshCw size={15} className="animate-spin" /> : isVideoOn ? <VideoIcon size={15} /> : <VideoOff size={15} />}
                  <span>{isMediaLoading ? (lang === 'ta' ? 'சரிபார்க்கிறது...' : 'Checking...') : isVideoOn ? (lang === 'ta' ? 'கேமரா ஆன்' : 'Camera On') : (lang === 'ta' ? 'கேமரா ஆஃப்' : 'Camera Off')}</span>
                </button>
              </div>

              <div className="live-lobby-cta-wrap">
                <button
                  type="button"
                  className="live-lobby-cta-btn is-student-cta"
                  onClick={() => connectToRoom(activeRoomSessionId)}
                >
                  <Radio size={20} />
                  <span>{lang === 'ta' ? 'நேரலை வகுப்பறையில் இணைக' : 'Enter Live Yoga Room'}</span>
                  <ArrowRight size={18} />
                </button>
              </div>

              <div className="live-lobby-switch-box">
                <p className="live-lobby-switch-hint">
                  {lang === 'ta'
                    ? 'நீங்கள் ஆசிரியரா? நேரலை ரூம் உருவாக்க ஆசிரியர் போர்ட்டலுக்குச் செல்லுங்கள்.'
                    : 'Are you an instructor? Open the Teacher Studio to create and host classes.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (onNavigateAdmin) {
                      onNavigateAdmin();
                    } else {
                      try {
                        localStorage.setItem('nithya_active_tab', 'admin');
                        window.location.reload();
                      } catch (_) {}
                    }
                  }}
                  className="live-lobby-teacher-btn"
                >
                  <Crown size={14} style={{ color: '#FBBF24' }} />
                  <span>{lang === 'ta' ? 'ஆசிரியர் / அட்மின் உள்நுழைவு →' : 'Teacher / Admin Portal →'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* State 2: CONNECTING / LOADING */}
      {connectionState === 'connecting' && (
        <div className="livekit-loading-state p-12 text-center max-w-md mx-auto my-12 bg-gradient-to-b from-[#1E153E] to-[#120D27] text-white rounded-3xl border border-violet-500/30 shadow-2xl">
          <div className="spinner-lotus-wrap flex justify-center mb-4">
            <div className="lobby-yoga-emblem-frame is-compact">
              <img
                src="assets/images/yoga-lotus-emblem.png"
                alt="Yoga Emblem"
                className="lobby-yoga-emblem-img"
              />
            </div>
          </div>
          <h4 className="loading-title font-bold text-lg text-white mb-2 font-['Poppins']">
            {lang === 'ta' ? 'யோகா ஸ்டுடியோவுடன் இணைகிறது...' : 'Connecting to Live Studio...'}
          </h4>
          <p className="loading-sub text-xs text-[#C5BCDC]">
            {lang === 'ta' ? 'பாதுகாப்பான வீடியோ பரிமாற்றம் தொடங்குகிறது...' : 'Negotiating secure WebRTC channels & connecting live feed...'}
          </p>
        </div>
      )}

      {/* State 3: ERROR STATE */}
      {connectionState === 'error' && (
        <div className="livekit-error-state p-8 text-center max-w-md mx-auto my-12 bg-gradient-to-b from-[#1E153E] to-[#120D27] text-white rounded-3xl border border-rose-500/40 shadow-2xl">
          <AlertCircle size={42} className="error-icon text-rose-400 mx-auto mb-3" />
          <h4 className="error-heading font-bold text-lg text-white mb-2">
            {lang === 'ta' ? 'இணைப்பு தோல்வி' : 'Connection Failed'}
          </h4>
          <p className="error-detail-text text-xs text-[#C5BCDC] mb-6">{errorMessage || (lang === 'ta' ? 'மீண்டும் முயற்சிக்கவும் அல்லது வகுப்பறை அமைப்புகளை சரிபார்க்கவும்.' : 'Please verify camera permissions or retry.')}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#9B7AE8] to-[#7C3AED] text-white font-bold text-xs cursor-pointer flex items-center gap-2 shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all"
              onClick={() => connectToRoom(activeRoomSessionId)}
            >
              <RefreshCw size={14} />
              <span>{lang === 'ta' ? 'மீண்டும் முயற்சி செய்' : 'Retry Connection'}</span>
            </button>
          </div>
        </div>
      )}

      {/* State 4: CONNECTED VIDEO ROOM (Figma Frame 2955 Design) */}
      {connectionState === 'connected' && (
        <div className="figma-live-classroom-container">
          {/* Smart App Handoff Banner for Mobile Web Users */}
          {isMobileWebBrowser && (
            <div className="mobile-web-app-handoff-banner flex items-center justify-between p-2.5 px-3 rounded-xl bg-violet-950/90 border border-violet-500/40 text-xs mb-3 text-violet-100 shadow-lg">
              <div className="flex items-center gap-2">
                <span className="text-base">📲</span>
                <div>
                  <p className="font-bold text-white text-[12px]">{lang === 'ta' ? 'நித்யா யோகா ஆப் உள்ளதா?' : 'Have the NITHYA Yoga App?'}</p>
                  <p className="text-[10px] text-violet-300">{lang === 'ta' ? 'ஆப்பில் தடையின்றி வீடியோவில் இணையலாம்' : 'Open in app for full native experience'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLaunchNativeApp}
                className="px-3 py-1.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold rounded-lg text-[11px] shadow-sm transition-all cursor-pointer whitespace-nowrap"
              >
                {lang === 'ta' ? 'ஆப்பில் திறக்க' : 'Open App'}
              </button>
            </div>
          )}

          {/* Clean Simplified Live Class Header */}
          <div className="figma-live-class-header figma-live-header-clean">
            <div className="figma-header-title-col">
              <div className="figma-header-badge-row">
                <span className="figma-live-indicator">
                  <span className="figma-live-pulse-dot"></span>
                  LIVE
                </span>
                <h2 className="figma-class-main-title">
                  {activeClass?.title || activeClass?.name || 'Hatha Yoga'}
                </h2>
              </div>
              <div className="figma-instructor-pill">
                <span className="figma-instructor-name">
                  {lang === 'ta' ? 'ஹோஸ்ட்:' : 'Host:'} <strong>{connectedHostName || (isInstructorRole ? localDisplayName : (activeClass?.instructor || 'NITHYA'))}</strong>
                </span>
                <span className="figma-role-chip">
                  {isInstructorRole ? 'Host' : `${allParticipants.length} Live`}
                </span>
              </div>
            </div>

            <div className="figma-header-controls-col">
              <div className="figma-time-remaining-card">
                <span className="time-val">⏱ {formatTimer(sessionSeconds)}</span>
              </div>

              {allParticipants.length >= 2 && (
                <button
                  type="button"
                  className="figma-layout-switch-pill"
                  onClick={() => setLayoutMode(prev => (prev === 'split' ? 'spotlight' : 'split'))}
                  title={layoutMode === 'split'
                    ? (lang === 'ta' ? 'பெரிய திரைக்கு மாற்று' : 'Switch to Spotlight View')
                    : (lang === 'ta' ? 'இருவர் திரைக்கு மாற்று' : 'Switch to Double Screen')}
                >
                  {layoutMode === 'split' ? <Maximize2 size={13} /> : <LayoutGrid size={13} />}
                  <span>{layoutMode === 'split' ? (lang === 'ta' ? 'பெரிய திரை' : 'Spotlight') : (lang === 'ta' ? 'இருவர் திரை' : 'Double View')}</span>
                </button>
              )}

              <button
                type="button"
                className="figma-share-link-pill-btn"
                onClick={() => setShowShareModal(true)}
                title={lang === 'ta' ? 'நண்பர்களுக்கு லிங்க் பகிர்' : 'Share Invite Link'}
              >
                <Share2 size={13} />
                <span>{lang === 'ta' ? 'லிங்க் பகிர்' : 'Share Link'}</span>
              </button>

              <button
                type="button"
                className="figma-glass-icon-btn"
                onClick={handleToggleFullscreen}
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              >
                {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
            </div>
          </div>

          {/* Teacher Grace Period Warning if teacher disconnected */}
          {!teacherOnline && teacherGraceRemaining !== null && !isInstructorRole && (
            <div className="p-3 bg-amber-500/15 border border-amber-500/30 rounded-2xl flex items-center gap-2 text-amber-800 text-xs font-semibold">
              <AlertCircle size={15} className="shrink-0 text-amber-600" />
              <span>
                {lang === 'ta'
                  ? `⚠️ பயிற்றுநர் தற்காலிகமாக துண்டிக்கப்பட்டுள்ளார். மீதமுள்ள அவகாச நேரம்: ${formatTimer(teacherGraceRemaining)}.`
                  : `⚠️ Instructor temporarily disconnected. Grace period remaining: ${formatTimer(teacherGraceRemaining)}.`}
              </span>
            </div>
          )}

          {/* Live Breath Cadence Orb & Pinned Student Doubt Overlay */}
          {(showBreathPacer || pinnedQuestion) && (
            <div className="live-stage-utility-banners">
              {showBreathPacer && (() => {
                const phaseInfo = breathTick < 4
                  ? { ...BREATH_CADENCE_STEPS[0], left: 4 - breathTick }
                  : breathTick < 8
                    ? { ...BREATH_CADENCE_STEPS[1], left: 8 - breathTick }
                    : { ...BREATH_CADENCE_STEPS[2], left: 14 - breathTick };
                return (
                  <div className="live-breath-pacer-pill" role="status" aria-live="polite">
                    <span className={`live-breath-orb phase-${phaseInfo.key}`}></span>
                    <span>
                      🧘 {lang === 'ta' ? phaseInfo.ta : phaseInfo.en} ({phaseInfo.left}s)
                    </span>
                  </div>
                );
              })()}

              {pinnedQuestion && (
                <div className="live-qa-pinned-banner">
                  <span>
                    <strong>❓ {pinnedQuestion.sender}:</strong> {pinnedQuestion.text}
                  </span>
                  <button
                    type="button"
                    className="live-qa-resolve-btn"
                    onClick={handleClearPinnedQa}
                  >
                    ✓ {lang === 'ta' ? 'தீர்க்கப்பட்டது' : 'Resolve'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Main 2-Column Split Grid */}
          <div className="figma-live-main-grid">
            {/* Left Column (Stage, Tiles, Actions, Meeting Cards) */}
            <div className="figma-left-stage-column">
              {/* Featured Primary Stage Card (Widescreen Teacher Video) */}
              <div className={`figma-featured-video-card ${(layoutMode === 'split' && allParticipants.length >= 2) ? 'is-split-mode' : ''}`}>
                <div className="figma-video-viewport-wrapper">
                  {layoutMode === 'split' && allParticipants.length >= 2 ? (
                    <div className="figma-double-screen-grid" data-participant-count={allParticipants.length}>
                      {allParticipants.slice(0, 6).map((p, idx) => {
                        const isLocalTile = p === room?.localParticipant || Boolean(p.isLocal);
                        return (
                          <div
                            key={p.identity || p.id || `double-tile-${idx}`}
                            className={`figma-double-tile ${isLocalTile ? 'is-local-tile' : ''}`}
                            onClick={() => {
                              setSpotlightParticipantId(p.identity || p.id);
                              setLayoutMode('spotlight');
                            }}
                            title={lang === 'ta' ? 'பெரிதாக்க தட்டவும்' : 'Tap screen to expand'}
                          >
                            <div className="figma-double-expand-chip">
                              <Maximize2 size={10} />
                              <span>{lang === 'ta' ? 'பெரிதாக்க' : 'Expand'}</span>
                            </div>
                            <ParticipantTile
                              participant={p}
                              isLocal={isLocalTile}
                              isSpotlight={false}
                              isSpeaking={activeSpeakers.includes(p.identity)}
                              isLocalMicOn={isMicOn}
                              isLocalVideoOn={isVideoOn}
                              isMirrored={isMirrored}
                              isHandRaised={Boolean(raisedHands.has(p.identity) || raisedHands.has(p.name) || (isLocalTile && raisedHands.has('local-hand')))}
                              videoFitMode={videoFitMode}
                              remoteMediaState={getRemoteMediaState(p)}
                              lang={lang}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <>
                      {spotlightParticipant ? (
                        <ParticipantTile
                          participant={spotlightParticipant}
                          isLocal={spotlightParticipant === room?.localParticipant || spotlightParticipant.isLocal}
                          isSpotlight={true}
                          isSpeaking={activeSpeakers.includes(spotlightParticipant.identity)}
                          isLocalMicOn={isMicOn}
                          isLocalVideoOn={isVideoOn}
                          isMirrored={isMirrored}
                          isHandRaised={Boolean(raisedHands.has(spotlightParticipant.identity) || raisedHands.has(spotlightParticipant.name) || ((spotlightParticipant === room?.localParticipant || spotlightParticipant.isLocal) && raisedHands.has('local-hand')))}
                          videoFitMode={videoFitMode}
                          remoteMediaState={getRemoteMediaState(spotlightParticipant)}
                          lang={lang}
                          onPin={() => {
                            if (allParticipants.length >= 2) {
                              setLayoutMode('split');
                            }
                          }}
                        />
                      ) : (
                        <div className="figma-live-connecting-placeholder">
                          <div className="figma-ambient-orbit-bg-layer" aria-hidden="true"></div>
                          <div className="figma-placeholder-content">
                            <div className="flex justify-center mb-3">
                              <div className="lobby-yoga-emblem-frame is-compact">
                                <img
                                  src="assets/images/yoga-lotus-emblem.png"
                                  alt="Yoga Studio Emblem"
                                  className="lobby-yoga-emblem-img"
                                />
                              </div>
                            </div>
                            <h4 className="font-bold text-base text-white mb-1">
                              {lang === 'ta' ? 'பயிற்றுநர் வீடியோ தயாராகிறது...' : 'Connecting to Live Teacher Video...'}
                            </h4>
                            <p className="text-xs text-slate-300">
                              {lang === 'ta' ? 'நித்யா யோகா ஸ்டுடியோ நேரலை ஸ்ட்ரீம்' : 'Low-latency peer-to-peer WebRTC video active'}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Spotlight Name Tag Overlay at Bottom-Left */}
                      <div
                        className="figma-stage-name-badge"
                        onClick={() => {
                          if (allParticipants.length >= 2) setLayoutMode('split');
                        }}
                        style={{ cursor: allParticipants.length >= 2 ? 'pointer' : 'default' }}
                      >
                        <span>👤</span>
                        <span>{spotlightParticipant?.name || (spotlightParticipant?.isInstructor ? 'Host' : 'Student')}</span>
                        {spotlightParticipant?.isInstructor && <span className="figma-badge-role-tag">Host</span>}
                        {spotlightParticipant?.isLocal && <span className="figma-badge-role-tag" style={{ background: 'rgba(124, 58, 237, 0.4)' }}>You</span>}
                        {allParticipants.length >= 2 && (
                          <span style={{ fontSize: '10px', color: '#DDD6FE', marginLeft: '4px', whiteSpace: 'nowrap' }}>· {lang === 'ta' ? 'இருவர்' : 'Double View'}</span>
                        )}
                      </div>

                      {/* 1-on-1 Floating Picture-in-Picture (PIP) Card: Tapping it swaps to big stage */}
                      {otherParticipants.length === 1 && (
                        <div
                          className="figma-pip-floating-tile"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSpotlightParticipantId(otherParticipants[0].identity);
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setSpotlightParticipantId(otherParticipants[0].identity);
                          }}
                          title={lang === 'ta' ? `${otherParticipants[0].name} திரையை பெரிதாக்க தட்டவும்` : `Click to swap ${otherParticipants[0].name} to Main Stage`}
                        >
                          <div className="figma-pip-swap-badge">
                            <RefreshCw size={10} />
                            <span>{lang === 'ta' ? 'மாற்ற தட்டவும்' : 'Tap to Swap'}</span>
                          </div>
                          <ParticipantTile
                            participant={otherParticipants[0]}
                            isLocal={Boolean(otherParticipants[0].isLocal)}
                            isSpotlight={false}
                            isSpeaking={activeSpeakers.includes(otherParticipants[0].identity)}
                            isLocalMicOn={isMicOn}
                            isLocalVideoOn={isVideoOn}
                            isMirrored={isMirrored}
                            isHandRaised={Boolean(raisedHands.has(otherParticipants[0].identity) || raisedHands.has(otherParticipants[0].name) || (otherParticipants[0].isLocal && raisedHands.has('local-hand')))}
                            videoFitMode={videoFitMode}
                            remoteMediaState={getRemoteMediaState(otherParticipants[0])}
                            lang={lang}
                          />
                        </div>
                      )}
                    </>
                  )}

                  {/* Floating Glassy Dock Centered at Bottom of Video */}
                  <div className="figma-stage-floating-dock">
                    {/* Audio Toggle */}
                    <button
                      type="button"
                      className={`figma-dock-round-btn ${!isMicOn ? 'btn-danger-muted' : ''}`}
                      onClick={handleToggleMic}
                      title={isMicOn ? 'Mute Mic' : 'Unmute Mic'}
                    >
                      {isMicOn ? <Mic size={18} /> : <MicOff size={18} />}
                    </button>

                    {/* Video Toggle */}
                    <button
                      type="button"
                      className={`figma-dock-round-btn ${!isVideoOn ? 'btn-danger-muted' : ''}`}
                      onClick={handleToggleVideo}
                      title={isVideoOn ? 'Turn Off Camera' : 'Turn On Camera'}
                    >
                      {isVideoOn ? <VideoIcon size={18} /> : <VideoOff size={18} />}
                    </button>

                    {/* Quick Camera Switch (Front / Rear for Yoga practice) */}
                    <button
                      type="button"
                      className="figma-dock-round-btn"
                      onClick={handleSwitchCamera}
                      title={cameraFacing === 'user' ? 'Switch to Rear Camera' : 'Switch to Front Camera'}
                    >
                      <SwitchCamera size={18} />
                    </button>

                    {/* Red End Call Button */}
                    {isInstructorRole ? (
                      <button
                        type="button"
                        className="figma-dock-end-pill-btn"
                        onClick={handleEndClassForAll}
                        title={lang === 'ta' ? 'அனைவருக்கும் வகுப்பை முடி' : 'End Class for All'}
                      >
                        <PhoneOff size={16} />
                        <span>{lang === 'ta' ? 'வகுப்பை முடி' : 'End Call'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="figma-dock-end-pill-btn"
                        onClick={handleLeave}
                        title={lang === 'ta' ? 'வெளியேறு' : 'Leave Class'}
                      >
                        <PhoneOff size={16} />
                        <span>{lang === 'ta' ? 'வெளியேறு' : 'Leave'}</span>
                      </button>
                    )}

                    {/* Raise Hand Button (Available to All Live Participants) */}
                    <button
                      type="button"
                      className={`figma-dock-round-btn ${raisedHands.has(room?.localParticipant?.identity) || raisedHands.has('local-hand') ? 'btn-amber-active' : ''}`}
                      onClick={handleRaiseHand}
                      title={lang === 'ta' ? 'கை உயர்த்து' : 'Raise Hand'}
                      aria-label="Raise Hand"
                    >
                      <Hand size={18} />
                    </button>

                    {/* Toggle Double Screen / Spotlight when 2+ in call */}
                    {allParticipants.length >= 2 && (
                      <button
                        type="button"
                        className={`figma-dock-round-btn ${layoutMode === 'split' ? 'btn-active' : ''}`}
                        onClick={() => setLayoutMode(prev => (prev === 'split' ? 'spotlight' : 'split'))}
                        title={layoutMode === 'split' ? 'Spotlight View' : 'Double Screen View'}
                      >
                        <LayoutGrid size={18} />
                      </button>
                    )}

                    {/* Video Sizing & Cropping Mode Toggle (Contain Full Body vs Cover Fill) */}
                    <button
                      type="button"
                      className={`figma-dock-round-btn ${videoFitMode === 'cover' ? 'btn-active' : ''}`}
                      onClick={() => setVideoFitMode(prev => prev === 'contain' ? 'cover' : 'contain')}
                      title={videoFitMode === 'contain' ? (lang === 'ta' ? 'முழு உடல் தோற்றம் (Uncropped)' : 'Full View (Uncropped)') : (lang === 'ta' ? 'திரை நிரப்புதல் (Fill)' : 'Fill Screen')}
                    >
                      {videoFitMode === 'contain' ? <Maximize2 size={18} /> : <Minimize2 size={18} />}
                    </button>

                    {/* Participants Roster Drawer Toggle */}
                    <button
                      type="button"
                      className={`figma-dock-round-btn ${showParticipantsDrawer ? 'btn-active' : ''}`}
                      onClick={() => {
                        setShowParticipantsDrawer(prev => !prev);
                        setActiveSidebarTab('participants');
                      }}
                      title={lang === 'ta' ? `மாணவர்கள் (${currentStudentCount})` : `Students (${currentStudentCount})`}
                    >
                      <Users size={18} />
                    </button>

                    {/* Live Chat Drawer Toggle */}
                    <button
                      type="button"
                      className={`figma-dock-round-btn ${showChatDrawer ? 'btn-active' : ''}`}
                      onClick={() => {
                        setShowChatDrawer(prev => !prev);
                        setActiveSidebarTab('chat');
                      }}
                      title={lang === 'ta' ? 'சாட்' : 'Chat'}
                    >
                      <MessageSquare size={18} />
                    </button>

                    {/* Share Link Button */}
                    <button
                      type="button"
                      className="figma-dock-round-btn"
                      onClick={() => setShowShareModal(true)}
                      title={lang === 'ta' ? 'இணைப்பு பகிர்' : 'Share Invite Link'}
                    >
                      <Share2 size={18} />
                    </button>

                    {/* Settings / Extra Tools */}
                    <button
                      type="button"
                      className="figma-dock-round-btn"
                      onClick={() => setShowToolMenu(!showToolMenu)}
                      title="Settings & Camera Switch"
                    >
                      <Settings size={18} />
                    </button>

                    {/* Preserved Test 11 Fast Trigger: Mark 70%+ Attendance */}
                    <button
                      type="button"
                      className="dock-control-btn test-attendance-btn"
                      style={{ display: 'none' }}
                      onClick={() => handleVerifyAttendance(true)}
                      title="Simulate 70%+ Attendance (Test 11)"
                    >
                      <CheckCircle2 size={15} className="text-emerald-400" />
                      <span className="dock-label">70% Mark</span>
                    </button>

                    {/* Preserved Test 12 Fast Trigger: Network Drop & Reconnect */}
                    <button
                      type="button"
                      className="dock-control-btn test-reconnect-btn"
                      style={{ display: 'none' }}
                      onClick={handleSimulateNetworkDrop}
                      title="Simulate Disconnect & Reconnect (Test 12)"
                    >
                      <RefreshCw size={15} className={isSimulatingDisconnect ? 'animate-spin text-amber-400' : ''} />
                      <span className="dock-label">{reconnectCount > 0 ? `Reconn (${reconnectCount})` : 'Drop/Reconn'}</span>
                    </button>
                  </div>

                  {/* Tool Menu Dropdown (Luxury Dark Purple) */}
                  {showToolMenu && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '72px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: '#1C143B',
                        border: '1.5px solid rgba(167, 139, 250, 0.3)',
                        borderRadius: '16px',
                        padding: '8px',
                        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.7)',
                        zIndex: 50,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        minWidth: '220px'
                      }}
                    >
                      <button
                        type="button"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          border: 'none',
                          background: 'rgba(255, 255, 255, 0.05)',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                        onClick={() => {
                          handleSwitchCamera();
                          setShowToolMenu(false);
                        }}
                      >
                        <SwitchCamera size={15} className="text-purple-400" />
                        <span>{cameraFacing === 'user' ? 'Switch to Rear Camera' : 'Switch to Front Camera'}</span>
                      </button>

                      <button
                        type="button"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          border: 'none',
                          background: 'rgba(255, 255, 255, 0.05)',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                        onClick={() => {
                          handleToggleMirror();
                          setShowToolMenu(false);
                        }}
                      >
                        <FlipHorizontal size={15} className="text-purple-400" />
                        <span>{isMirrored ? 'Disable Mirror View' : 'Enable Natural Mirror'}</span>
                      </button>

                      {isInstructorRole && (
                        <button
                          type="button"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '10px 14px',
                            borderRadius: '10px',
                            border: 'none',
                            background: 'rgba(255, 255, 255, 0.05)',
                            color: '#FFFFFF',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            textAlign: 'left'
                          }}
                          onClick={() => {
                            setShowConfigModal(true);
                            setShowToolMenu(false);
                          }}
                        >
                          <Settings size={15} className="text-purple-400" />
                          <span>Server Credentials</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Multi-Participant Filmstrip (When in Spotlight with 2+ other participants) */}
              {layoutMode === 'spotlight' && otherParticipants.length > 1 && (
                <div className="figma-participant-tiles-grid" style={{ marginTop: '12px' }}>
                  {otherParticipants.map((p, idx) => (
                    <div
                      key={p.identity || `tile-${idx}`}
                      className="figma-student-tile relative overflow-hidden rounded-2xl bg-[#130E2E] border border-purple-500/30 cursor-pointer hover:border-purple-400 transition-all hover:scale-[1.01]"
                      style={{ minHeight: '180px', aspectRatio: '4/3', width: '100%' }}
                      onClick={() => setSpotlightParticipantId(p.identity)}
                      onDoubleClick={() => setSpotlightParticipantId(p.identity)}
                      title={lang === 'ta' ? `${p.name} திரையை பெரிதாக்க தட்டவும்` : `Click to spotlight ${p.name}`}
                    >
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-purple-200 text-[10px] font-bold z-20 flex items-center gap-1 border border-white/10">
                        <Maximize2 size={10} />
                        <span>Spotlight</span>
                      </div>
                      <ParticipantTile
                        participant={p}
                        isLocal={Boolean(p.isLocal)}
                        isSpotlight={false}
                        isSpeaking={activeSpeakers.includes(p.identity)}
                        isLocalMicOn={isMicOn}
                        isLocalVideoOn={isVideoOn}
                        isMirrored={isMirrored}
                        isHandRaised={Boolean(raisedHands.has(p.identity) || raisedHands.has(p.name) || (p.isLocal && raisedHands.has('local-hand')))}
                        videoFitMode={videoFitMode}
                        remoteMediaState={getRemoteMediaState(p)}
                        lang={lang}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Waiting Slot for Instructor when no students have joined yet */}
              {isInstructorRole && otherParticipants.length === 0 && (
                <div className="figma-student-tile figma-empty-waiting-slot" style={{ minHeight: '140px', width: '100%', marginTop: '12px', borderRadius: '18px' }}>
                  <div className="figma-empty-waiting-content p-4 text-center flex flex-col items-center justify-center">
                    <div className="w-10 h-10 mx-auto mb-2 rounded-xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300">
                      <Radio size={18} className="animate-pulse" />
                    </div>
                    <span className="figma-empty-waiting-title text-xs font-bold text-white block mb-0.5">
                      {lang === 'ta' ? 'மாணவர் இணைப்புக்காக காத்திருக்கிறது...' : 'Waiting for Students to Join...'}
                    </span>
                    <span className="figma-empty-waiting-desc text-[11px] text-purple-300/70 block mb-3 max-w-sm">
                      {lang === 'ta' ? 'நேரலை வகுப்பில் இணைய உங்கள் மாணவர்களுக்கு இந்த லிங்கை அனுப்பவும்' : 'Invite your students with this live studio access link'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowShareModal(true)}
                      className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/30 cursor-pointer hover:from-purple-500 hover:to-indigo-500 transition-all inline-flex items-center gap-2"
                    >
                      <Share2 size={13} />
                      <span>{lang === 'ta' ? 'மாணவர்களுக்கு லிங்க் பகிர்' : 'Share Student Invite Link'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Interactive Live Reactions, Active Asana Pose Cue & Form Guidance */}
              <div className="live-interactive-strip">
                <div className="live-pose-cue-group" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                    <span className="live-pose-cue-pill">
                      🪷 <strong>{lang === 'ta' ? 'ஆசனம்:' : 'Pose:'}</strong> {livePoseCue}
                    </span>
                    {isInstructorRole && (
                      <div className="live-pose-switcher">
                        {Object.keys(LIVE_POSE_GUIDES).map((pose) => (
                          <button
                            key={pose}
                            type="button"
                            className={`live-pose-chip ${livePoseCue === pose ? 'active' : ''}`}
                            onClick={() => handleChangePoseCue(pose)}
                          >
                            {pose}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="live-pose-tip-text">
                    <span>💡</span>
                    <span>
                      {lang === 'ta'
                        ? (LIVE_POSE_GUIDES[livePoseCue]?.ta || LIVE_POSE_GUIDES['Seated Breath'].ta)
                        : (LIVE_POSE_GUIDES[livePoseCue]?.en || LIVE_POSE_GUIDES['Seated Breath'].en)}
                    </span>
                  </div>
                </div>

                <div className="live-reactions-bar">
                  {['👏', '🙏', '💜', '🔥'].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="live-reaction-btn"
                      onClick={() => handleSendReaction(emoji)}
                      title={`Send ${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Advanced Studio Wellness Deck: Breath Pacer, Pose Countdown, Ambience Mixer & Live Q&A */}
              <div className="live-studio-power-deck">
                <div className="live-studio-tools-row">
                  {/* Feature 1 & 2: Guided Breath Pacer + Synced Pose Hold Countdown */}
                  <div className="live-tool-cluster">
                    <button
                      type="button"
                      className={`live-studio-mini-btn ${showBreathPacer ? 'is-emerald' : ''}`}
                      onClick={() => {
                        setBreathTick(0);
                        setShowBreathPacer(prev => !prev);
                      }}
                    >
                      <span>🌬️</span>
                      <span>{lang === 'ta' ? (showBreathPacer ? 'மூச்சு பயிற்சி: ஆன்' : 'மூச்சு வழிகாட்டி') : (showBreathPacer ? 'Breath Pacer: On' : 'Breath Pacer')}</span>
                    </button>

                    <button
                      type="button"
                      className={`live-studio-mini-btn ${poseTimerRunning ? 'active' : ''}`}
                      onClick={handleTogglePoseTimer}
                      title={lang === 'ta' ? 'ஆசன நேர கவுண்ட்டவுன் தொடங்க/நிறுத்த' : 'Start/Pause Pose Hold Timer'}
                    >
                      <span>⏱️</span>
                      <span>
                        {poseTimerRunning ? '⏸ ' : '▶ '}
                        {formatTimer(poseTimerRemaining)}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="live-studio-mini-btn"
                      onClick={handleResetPoseTimer}
                      title={lang === 'ta' ? 'நேரத்தை மீட்டமை' : 'Reset Pose Timer'}
                    >
                      <span>↺</span>
                    </button>

                    <button
                      type="button"
                      className="live-studio-mini-btn"
                      onClick={handleRingGuidedBell}
                      title={lang === 'ta' ? 'தியான மணி ஒலி எழுப்பு' : 'Ring Yoga Session Bell'}
                    >
                      <span>🔔</span>
                      <span>{lang === 'ta' ? 'மணி' : 'Chime'}</span>
                    </button>

                    <button
                      type="button"
                      className={`live-studio-mini-btn ${showQaComposer ? 'active' : ''}`}
                      onClick={() => setShowQaComposer(prev => !prev)}
                    >
                      <span>❓</span>
                      <span>{lang === 'ta' ? 'சந்தேகம் கேள் (Q&A)' : 'Pin Q&A'}</span>
                    </button>
                  </div>

                  {/* Feature 3: Live Calm Studio Soundscape Ambience */}
                  <div className="live-tool-cluster">
                    {LIVE_AMBIENCE_TRACKS.map(track => (
                      <button
                        key={track.id}
                        type="button"
                        className={`live-studio-mini-btn ${liveAmbience === track.id && track.id !== 'off' ? 'active' : ''}`}
                        onClick={() => handleToggleAmbience(track.id)}
                      >
                        <span>{track.icon}</span>
                        <span>{lang === 'ta' ? track.ta : track.en}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {showQaComposer && (
                  <form className="live-qa-inline-form" onSubmit={handleSubmitPinnedQa}>
                    <input
                      type="text"
                      className="live-qa-inline-input"
                      placeholder={lang === 'ta' ? 'உங்கள் கேள்வி அல்லது சந்தேகத்தை இங்கே எழுதுங்கள்...' : 'Type a live yoga doubt or question to pin on stage...'}
                      value={qaDraft}
                      onChange={(e) => setQaDraft(e.target.value)}
                      maxLength={140}
                    />
                    <button type="submit" className="live-studio-mini-btn active">
                      <span>{lang === 'ta' ? 'பின் செய்' : 'Pin Question'}</span>
                    </button>
                  </form>
                )}
              </div>

              {/* Live Session Interactive Pace Poll */}
              <div className="live-poll-strip">
                <span className="live-poll-label">
                  📊 {lang === 'ta' ? 'வகுப்பு வேகம்:' : 'Live Poll:'}
                </span>
                {[
                  { id: 'perfect', label: lang === 'ta' ? 'சரியான வேகம்' : 'Great Pace' },
                  { id: 'slower', label: lang === 'ta' ? 'மெதுவாக' : 'Slower' },
                  { id: 'deeper', label: lang === 'ta' ? 'ஆழமான பயிற்சி' : 'Deeper Flow' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`live-poll-chip ${myPollVote === opt.id ? 'active' : ''}`}
                    onClick={() => {
                      if (myPollVote === opt.id) return;
                      setLivePollVotes(prev => ({
                        ...prev,
                        ...(myPollVote ? { [myPollVote]: Math.max(0, (prev[myPollVote] || 1) - 1) } : {}),
                        [opt.id]: (prev[opt.id] || 0) + 1
                      }));
                      setMyPollVote(opt.id);
                    }}
                  >
                    <span>{opt.label}</span>
                    <strong>{livePollVotes[opt.id] || 0}</strong>
                  </button>
                ))}
              </div>

              {/* Control Actions Toolbar Bar */}
              <div className="figma-actions-toolbar">
                <button
                  type="button"
                  className={`figma-toolbar-action-btn ${showParticipantsDrawer ? 'is-active' : ''}`}
                  onClick={() => {
                    setShowParticipantsDrawer(prev => !prev);
                    setActiveSidebarTab('participants');
                  }}
                >
                  <Users size={15} className="text-violet-500" />
                  <span>Participants ({currentStudentCount})</span>
                </button>

                <button
                  type="button"
                  className={`figma-toolbar-action-btn ${isRecording ? 'is-recording' : ''}`}
                  onClick={handleToggleRecord}
                >
                  <span className="figma-record-dot"></span>
                  <span>{isRecording ? 'Recording (00:14)' : 'Record'}</span>
                </button>

                <button
                  type="button"
                  className="figma-toolbar-action-btn"
                  onClick={handleToggleScreenShare}
                >
                  <Share2 size={15} />
                  <span>Share screen</span>
                </button>

                <button
                  type="button"
                  className="figma-toolbar-action-btn"
                  onClick={() => setShowAsanaGuide(true)}
                >
                  <Layers size={15} />
                  <span>Asana Guide</span>
                </button>

                <button
                  type="button"
                  className="figma-toolbar-action-btn"
                  onClick={handleCopyShareLink}
                >
                  {copiedLink ? <Check size={15} className="text-emerald-500" /> : <Copy size={15} />}
                  <span>{copiedLink ? 'Link Copied!' : 'Invite Link'}</span>
                </button>

                <button
                  type="button"
                  className="figma-toolbar-action-btn"
                  onClick={() => setShowToolMenu(!showToolMenu)}
                >
                  <span>⋯ More</span>
                </button>
              </div>
            </div>

            {/* Right Column (Slide-over Participants & Chats Drawer) */}
            {(showParticipantsDrawer || showChatDrawer) && (
              <div className="figma-right-sidebar-column">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-purple-500/20">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    {activeSidebarTab === 'participants' ? <Users size={14} className="text-purple-400" /> : <MessageSquare size={14} className="text-purple-400" />}
                    {activeSidebarTab === 'participants' ? (lang === 'ta' ? `மாணவர்கள் (${currentStudentCount})` : `Students (${currentStudentCount})`) : (lang === 'ta' ? 'நேரலை சாட்' : 'Live Chat')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowParticipantsDrawer(false);
                      setShowChatDrawer(false);
                    }}
                    className="p-1 rounded-lg text-purple-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    title="Close Drawer"
                  >
                    <X size={16} />
                  </button>
                </div>
              {/* Tab Selector: Participants (Default) / Chats */}
              <div className="flex items-center gap-1.5 p-1 bg-[#1C143B] border border-violet-500/20 rounded-2xl mb-3">
                <button
                  type="button"
                  className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeSidebarTab === 'participants'
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md'
                      : 'text-[#C5BCDC] hover:text-white'
                  }`}
                  onClick={() => setActiveSidebarTab('participants')}
                >
                  <Users size={13} />
                  <span>{lang === 'ta' ? `மாணவர்கள் (${currentStudentCount})` : `Students (${currentStudentCount})`}</span>
                </button>
                <button
                  type="button"
                  className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeSidebarTab === 'chat'
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md'
                      : 'text-[#C5BCDC] hover:text-white'
                  }`}
                  onClick={() => setActiveSidebarTab('chat')}
                >
                  <MessageSquare size={13} />
                  <span>{lang === 'ta' ? 'சாட் (விருப்பத்தேர்வு)' : 'Chats'}</span>
                </button>
              </div>

              {activeSidebarTab === 'participants' ? (
                /* Card 1: Meeting Participants (${currentStudentCount}) */
                <div className="figma-participants-roster-card" id="figma-participants-roster">
                <div className="figma-roster-header">
                  <div className="figma-roster-title-wrap">
                    <h3 className="figma-roster-heading">Meeting Participants</h3>
                    <span className="figma-roster-count-badge">{currentStudentCount}</span>
                  </div>
                  <button type="button" className="figma-dots-btn">⋯</button>
                </div>

                <div className="figma-roster-list">
                  {/* Host Row (Shown only when Host is actually in the room) */}
                  {isHostActuallyConnected && (
                    <div className="figma-participant-item">
                      <div className="figma-item-left">
                        <div className="figma-item-avatar" style={{ background: '#F59E0B', color: '#FFF' }}>👑</div>
                        <div className="figma-item-info">
                          <div className="figma-item-name-row">
                            <span className="figma-item-name">{remoteHostEntry?.name || (isInstructorRole ? localDisplayName : (activeClass?.instructor || 'Host'))}</span>
                            <span className="figma-host-tag">Host</span>
                          </div>
                          <span className="figma-item-status">
                            <span className="figma-status-green-dot"></span>
                            Lead Instructor
                          </span>
                        </div>
                      </div>
                      <div className="figma-item-media-status">
                        <span className="figma-media-pill active"><Mic size={13} /></span>
                        <span className="figma-media-pill active"><VideoIcon size={13} /></span>
                      </div>
                    </div>
                  )}

                  {/* For Students: Show You in Roster */}
                  {!isInstructorRole && (
                    <div className="figma-participant-item">
                      <div className="figma-item-left">
                        <div className="figma-item-avatar" style={{ background: '#7C3AED', color: '#FFF' }}>
                          {(user?.name || 'Y').charAt(0).toUpperCase()}
                        </div>
                        <div className="figma-item-info">
                          <div className="figma-item-name-row">
                            <span className="figma-item-name">{user?.name || (lang === 'ta' ? 'நீங்கள்' : 'You')}</span>
                            <span className="figma-host-tag" style={{ background: 'rgba(124, 58, 237, 0.1)', color: '#7C3AED' }}>You</span>
                          </div>
                          <span className="figma-item-status">
                            <span className="figma-status-green-dot"></span>
                            {lang === 'ta' ? 'வகுப்பில் உள்ளீர்கள்' : 'Active Practitioner'}
                          </span>
                        </div>
                      </div>
                      <div className="figma-item-media-status">
                        <span className={`figma-media-pill ${isMicOn ? 'active' : 'muted'}`}>
                          {isMicOn ? <Mic size={13} /> : <MicOff size={13} />}
                        </span>
                        <span className={`figma-media-pill ${isVideoOn ? 'active' : 'muted'}`}>
                          {isVideoOn ? <VideoIcon size={13} /> : <VideoOff size={13} />}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Connected Students List */}
                  {realStudentsList.length > 0 ? (
                    realStudentsList
                      .filter(st => isInstructorRole || !isSameAsLocalUser(st))
                      .map((st, idx) => (
                        <div key={st.phone || idx} className="figma-participant-item">
                          <div className="figma-item-left">
                            <div className="figma-item-avatar" style={{ background: '#8B5CF6', color: '#FFF' }}>
                              {(st.name || 'S').charAt(0).toUpperCase()}
                            </div>
                            <div className="figma-item-info">
                              <span className="figma-item-name">{st.name || 'Student'}</span>
                              <span className="figma-item-status">
                                <span className="figma-status-green-dot"></span>
                                {st.phone ? `+91 ${st.phone.slice(-4).padStart(st.phone.length, '•')}` : 'Online'}
                              </span>
                            </div>
                          </div>
                          <div className="figma-item-media-status">
                            <span className="figma-media-pill active"><Mic size={13} /></span>
                            <span className="figma-media-pill active"><VideoIcon size={13} /></span>
                            {isInstructorRole && (
                              <button
                                type="button"
                                className="figma-item-delete-btn"
                                onClick={() => handleDeleteLiveStudent(st.phone)}
                                title="Remove Student"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                  ) : null}

                  {/* Empty state if 0 real students joined */}
                  {realStudentsList.length === 0 && (
                    <div className="figma-roster-empty-notice" style={{ padding: '24px 16px', textAlign: 'center' }}>
                      <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>🧘‍♀️</div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#FFFFFF', marginBottom: '4px' }}>
                        {lang === 'ta' ? 'மாணவர்கள் யாரும் இன்னும் இணையவில்லை (0)' : 'No students joined yet (0)'}
                      </div>
                      <p style={{ margin: 0, fontSize: '0.76rem', color: '#C5BCDC', lineHeight: 1.4 }}>
                        {lang === 'ta'
                          ? 'மாணவர்கள் லிங்க்கைப் பயன்படுத்தி அல்லது மொபைல் எண் மூலம் இணைந்ததும் இங்கு தோன்றுவர்.'
                          : 'Students will appear here live once they register and join the room.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Card 2: Chats */
              <div className="figma-chats-card">
                <div className="figma-chats-header">
                  <h3 className="figma-chats-heading">Chats</h3>
                  <button type="button" className="figma-dots-btn">⋯</button>
                </div>

                <div className="figma-chats-stream" ref={chatStreamRef}>
                  {chatMessages.map(msg => (
                    <div
                      key={msg.id}
                      className={`figma-chat-bubble-wrap ${msg.isLocal ? 'sent' : 'received'} ${msg.isSystem ? 'system' : ''}`}
                    >
                      {!msg.isLocal && !msg.isSystem && (
                        <div className="figma-chat-author-avatar">
                          {(msg.sender || 'U').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="figma-chat-bubble">
                        <div className="figma-bubble-meta">
                          <span className="figma-bubble-sender">{msg.sender}</span>
                          <span className="figma-bubble-time">{msg.time}</span>
                        </div>
                        <p className="figma-bubble-text">{msg.text}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendChatMessage} className="figma-chat-input-form">
                  <input
                    type="text"
                    className="figma-chat-input"
                    placeholder={lang === 'ta' ? 'செய்தியைத் தட்டச்சு செய்க...' : 'Type a message...'}
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                  />
                  <button type="submit" className="figma-chat-send-btn" aria-label="Send Message">
                    <Send size={15} />
                  </button>
                </form>
              </div>
            )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Asana Guide Modal */}
      {showAsanaGuide && (
        <div className="livekit-modal-backdrop" onClick={() => setShowAsanaGuide(false)}>
          <div className="livekit-modal-card max-w-xl p-6 ya-card bg-card border border-subtle shadow-2xl rounded-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-subtle mb-4">
              <div className="flex items-center gap-2">
                <Layers size={20} className="text-violet-500" />
                <h3 className="text-base font-bold text-heading m-0">Live Asana Posture Reference</h3>
              </div>
              <button type="button" className="close-x-btn" onClick={() => setShowAsanaGuide(false)}>✕</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1">
              {[
                { name: 'Surya Namaskar', sanskrit: 'சூரிய நமஸ்காரம்', tip: 'Sync movement with inhalation and exhalation.', duration: '5 - 10 Rounds' },
                { name: 'Vrikshasana (Tree Pose)', sanskrit: 'விருக்ஷாசனம்', tip: 'Fix your gaze on a steady point ahead for balance.', duration: '30s per leg' },
                { name: 'Bhujangasana (Cobra Pose)', sanskrit: 'புஜங்காசனம்', tip: 'Roll shoulders back, gently expand the chest.', duration: '3 - 5 Breaths' },
                { name: 'Virabhadrasana II (Warrior)', sanskrit: 'வீரபத்ராசனம் II', tip: 'Keep front knee stacked over ankle, hips open.', duration: '30s each side' },
                { name: 'Tadasana (Mountain Pose)', sanskrit: 'தாடாசனம்', tip: 'Ground all four corners of both feet into the mat.', duration: '1 Minute' },
                { name: 'Padmasana (Lotus Pose)', sanskrit: 'பத்மாசனம்', tip: 'Spine erect, hands in Chin Mudra for meditation.', duration: '5 - 10 Minutes' }
              ].map((item, i) => (
                <div key={i} className="p-3 rounded-xl bg-violet-500/5 border border-violet-500/20 flex flex-col gap-1">
                  <div className="flex justify-between items-center">
                    <strong className="text-xs text-heading font-bold">{item.name}</strong>
                    <span className="text-[10px] text-violet-500 font-semibold">{item.duration}</span>
                  </div>
                  <span className="text-[11px] text-muted font-medium">{item.sanskrit}</span>
                  <p className="text-[11px] text-muted m-0 leading-snug">{item.tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Student View: Class Ended Notice Overlay */}
      {classEndedNotice && (
        <div className="livekit-modal-backdrop" style={{ zIndex: 9999 }}>
          <div className="livekit-modal-card text-center p-6 max-w-md mx-auto ya-card bg-card border border-subtle shadow-2xl rounded-2xl" onClick={e => e.stopPropagation()}>
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <CheckCircle2 size={36} />
            </div>
            <h3 className="text-xl font-bold text-heading mb-2">
              {lang === 'ta' ? 'யோகா வகுப்பு நிறைவடைந்தது 🙏' : 'Yoga Class Concluded 🙏'}
            </h3>
            <p className="text-xs text-muted mb-6 leading-relaxed">
              {lang === 'ta'
                ? 'பயிற்றுநர் இந்த நேரலை யோகா வகுப்பை நிறைவு செய்தார். இன்றைய பயிற்சிக்காக வாழ்த்துகள்! உங்கள் வருகை பதிவு செய்யப்பட்டது.'
                : 'The instructor has concluded this live yoga session. Thank you for your practice today! Your attendance has been logged.'}
            </p>
            <button
              type="button"
              className="ya-btn ya-btn--primary w-full py-2.5 rounded-xl font-bold text-xs"
              onClick={() => {
                setClassEndedNotice(false);
                handleLeave();
              }}
            >
              {lang === 'ta' ? 'முகப்பிற்குத் திரும்பு' : 'Return to Dashboard'}
            </button>
          </div>
        </div>
      )}

      {/* Phase 7: Instructor Live Class Attendance Register Drawer */}
      {showAttendanceDrawer && (
        <div className="livekit-modal-backdrop" onClick={() => setShowAttendanceDrawer(false)}>
          <div className="livekit-modal-card attendance-register-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-bar">
              <div className="flex items-center gap-2">
                <FileText size={20} className="text-primary" />
                <h3 className="modal-title m-0">Live Class Attendance Register</h3>
              </div>
              <button
                type="button"
                className="close-x-btn"
                onClick={() => setShowAttendanceDrawer(false)}
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-subtle/50 rounded-xl mb-3 flex items-center justify-between flex-wrap gap-2 text-xs">
              <div>
                <strong>{activeClass?.title || activeClass?.name || 'Hatha Yoga Flow'}</strong>
                <div className="text-muted text-[11px]">
                  Instructor: {activeClass?.instructor || 'NITHYA Master'} • Duration: {classDurationMins}m
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-card border border-subtle font-mono text-[11px]">
                  Timer: {formatTimer(sessionSeconds)}
                </span>
                <button
                  type="button"
                  className="ya-btn ya-btn--soft text-xs px-2.5 py-1.5 flex items-center gap-1 text-rose-500 border border-rose-500/20 hover:bg-rose-500/10 cursor-pointer font-bold"
                  onClick={handleClearLiveRegister}
                  title="Clear Test Register"
                >
                  <Trash2 size={13} />
                  <span>Clear</span>
                </button>
                <button
                  type="button"
                  className="ya-btn ya-btn--primary text-xs px-3 py-1.5 flex items-center gap-1.5"
                  onClick={() => {
                    const text = `NITHYA YOGA — ATTENDANCE REGISTER\nClass: ${activeClass?.title || 'Hatha Yoga Flow'}\nDate: ${new Date().toLocaleDateString()}\nInstructor: ${activeClass?.instructor || 'NITHYA Master'}\n----------------------------------------\n` +
                      (connectedStudentsList.length
                        ? connectedStudentsList.map((s, i) => `${i + 1}. ${s.name} (${s.phone}) - Joined ${s.joinedAt || 'Active'} - ${currentAttendancePct >= 70 ? 'Present (70%+)' : 'Incomplete'}`).join('\n')
                        : (lang === 'ta' ? 'மாணவர்கள் யாரும் இன்னும் இணையவில்லை (0 மாணவர்கள்)' : 'No students joined yet (0 students)')) +
                      `\n----------------------------------------\nVerified WebRTC Attendance Session`;
                    navigator.clipboard.writeText(text);
                    alert('Attendance Register copied to clipboard!');
                  }}
                >
                  <Copy size={13} />
                  <span>Copy Register</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-64 overflow-y-auto rounded-xl border border-subtle">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-subtle bg-subtle/40 text-muted font-bold text-[11px]">
                    <th className="p-2">Student Name</th>
                    <th className="p-2">Mobile Phone</th>
                    <th className="p-2">Joined Time</th>
                    <th className="p-2">Duration</th>
                    <th className="p-2">Status</th>
                    <th className="p-2 text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {connectedStudentsList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-xs text-muted">
                        {lang === 'ta' ? 'மாணவர்கள் யாரும் இன்னும் இணையவில்லை (0 மாணவர்கள்)' : 'No students joined yet (0 active students)'}
                      </td>
                    </tr>
                  ) : (
                    connectedStudentsList.map((s, idx) => (
                      <tr key={idx} className="border-b border-subtle/50">
                        <td className="p-2 font-bold text-heading">{s.name}</td>
                        <td className="p-2 text-muted">{s.phone}</td>
                        <td className="p-2 text-muted">{s.joinedAt || 'Just now'}</td>
                        <td className="p-2 font-mono">{formatTimer(sessionSeconds)}</td>
                        <td className="p-2">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            currentAttendancePct >= 70
                              ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                          }`}>
                            {currentAttendancePct >= 70 ? '✓ Present (70%+)' : `Incomplete (${currentAttendancePct}%)`}
                          </span>
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            onClick={() => handleDeleteLiveStudent(s.phone)}
                            title={lang === 'ta' ? 'மாணவரை நீக்கு' : 'Delete Student'}
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="modal-actions-bar mt-4">
              <button
                type="button"
                className="ya-btn ya-btn--soft"
                onClick={() => setShowAttendanceDrawer(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LiveKit Cloud / Server Credentials Modal */}
      {showConfigModal && (
        <div className="livekit-modal-backdrop" onClick={() => setShowConfigModal(false)}>
          <div className="livekit-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-bar">
              <div className="flex items-center gap-2">
                <Settings size={20} className="text-violet" />
                <h3 className="modal-title m-0">LiveKit Server Configuration</h3>
              </div>
              <button
                type="button"
                className="close-x-btn"
                onClick={() => setShowConfigModal(false)}
              >
                ✕
              </button>
            </div>

            <p className="modal-explanation-text">
              LiveKit powers real-time WebRTC audio and video streaming. Your API Secret is stored securely in the local backend (<code className="bg-slate-100 px-1 py-0.5 rounded text-xs">.env</code>) and is never exposed to frontend code.
            </p>

            <form onSubmit={handleSaveConfig} className="livekit-credentials-form">
              <div className="form-group-field">
                <label className="form-label font-bold text-heading">
                  Backend API Server URL
                  <span className="text-muted text-xs block font-normal">
                    Required when hosted on static GitHub Pages. Leave empty if hosted on same domain.
                  </span>
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    placeholder="e.g. http://localhost:8080 or https://your-backend.onrender.com"
                    value={backendUrl}
                    onChange={(e) => {
                      setBackendUrlState(e.target.value);
                      setTestBackendStatus('idle');
                    }}
                    className="modal-text-input flex-1"
                  />
                  <button
                    type="button"
                    onClick={handleTestBackend}
                    disabled={testBackendStatus === 'testing'}
                    className="ya-btn ya-btn--soft text-xs px-3 py-2 whitespace-nowrap cursor-pointer"
                  >
                    {testBackendStatus === 'testing' ? 'Testing...' : testBackendStatus === 'success' ? '✓ Online' : testBackendStatus === 'error' ? '✕ Offline' : 'Test Server'}
                  </button>
                </div>
                {testBackendStatus === 'success' && (
                  <span className="text-emerald-500 text-[11px] block mt-1 font-semibold">✓ Backend server is active and reachable!</span>
                )}
                {testBackendStatus === 'error' && (
                  <span className="text-rose-500 text-[11px] block mt-1 font-medium">✕ Cannot reach backend at this URL. Make sure server is deployed &amp; running.</span>
                )}
              </div>

              <div className="form-group-field">
                <label className="form-label">
                  LiveKit WebSocket URL
                  <span className="text-muted text-xs block font-normal">
                    e.g. <code>wss://your-project.livekit.cloud</code> or <code>ws://localhost:7880</code>
                  </span>
                </label>
                <input
                  type="text"
                  placeholder="wss://your-project.livekit.cloud"
                  value={configUrl}
                  onChange={(e) => setConfigUrl(e.target.value)}
                  className="modal-text-input"
                />
              </div>

              <div className="form-group-field">
                <label className="form-label">
                  LiveKit API Key
                  <span className="text-muted text-xs block font-normal">
                    e.g. <code>APIxxxxxxxxxxxx</code>
                  </span>
                </label>
                <input
                  type="text"
                  placeholder="APIxxxxxxxxxxxx"
                  value={configApiKey}
                  onChange={(e) => setConfigApiKey(e.target.value)}
                  className="modal-text-input"
                />
              </div>

              <div className="form-group-field">
                <label className="form-label">
                  LiveKit API Secret
                  <span className="text-muted text-xs block font-normal">
                    Kept safely on the server to sign WebRTC tokens
                  </span>
                </label>
                <input
                  type="password"
                  placeholder="••••••••••••••••••••••••"
                  value={configApiSecret}
                  onChange={(e) => setConfigApiSecret(e.target.value)}
                  className="modal-text-input"
                />
              </div>

              <div className="free-cloud-help-card">
                <strong>💡 Don't have LiveKit credentials yet?</strong>
                <p>
                  1. Visit <a href="https://cloud.livekit.io" target="_blank" rel="noopener noreferrer">cloud.livekit.io</a> and sign in with GitHub or Google.<br />
                  2. Create a free project (includes 50 GB/month free bandwidth).<br />
                  3. Copy your WebSocket URL, API Key, and Secret and paste them above.
                </p>
              </div>

              <div className="modal-actions-bar">
                <button
                  type="button"
                  className="ya-btn ya-btn--soft"
                  onClick={() => setShowConfigModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingConfig}
                  className="ya-btn ya-ripple"
                >
                  {isSavingConfig ? 'Saving...' : 'Save & Connect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

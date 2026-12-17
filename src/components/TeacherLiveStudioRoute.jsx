import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RefreshCw, ArrowLeft, ShieldAlert } from 'lucide-react';
import LiveYogaClassRoom from './LiveYogaClassRoom';
import { apiFetch } from '../utils/api';
import { DEFAULT_USER } from '../utils/storage';
import { getCurrentAccount } from '../utils/accounts';

export default function TeacherLiveStudioRoute({ lang = 'en' }) {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [isVerifying, setIsVerifying] = useState(true);
  const [authError, setAuthError] = useState('');
  const [teacher, setTeacher] = useState(null);
  const [classData, setClassData] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadCachedSession = () => {
      try {
        const list1 = JSON.parse(localStorage.getItem('nithya_classes') || '[]');
        const list2 = JSON.parse(localStorage.getItem('nithya_local_classes') || '[]');
        const match = [...list1, ...list2].find(c => c && c.id === sessionId);
        if (match && isMounted) {
          setClassData(match);
        }
      } catch (_) {}
    };

    async function verifyAndLoad() {
      const token = localStorage.getItem('nithya_teacher_token') || localStorage.getItem('nithya_admin_token');
      const localAcc = getCurrentAccount();

      if (!token && !localAcc) {
        if (isMounted) {
          navigate('/teacher/login');
        }
        return;
      }

      // Support client-side / static GitHub Pages account sessions directly
      if (localAcc && (!token || token.startsWith('nithya_acct_'))) {
        if (isMounted) {
          setTeacher(localAcc);
          loadCachedSession();
          setIsVerifying(false);
        }
        return;
      }

      try {
        const verifyRes = await apiFetch('/api/teacher/verify', {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!isMounted) return;

        if (!verifyRes || !verifyRes.ok || !verifyRes.user) {
          throw new Error('Teacher authorization rejected.');
        }

        setTeacher(localAcc ? { ...verifyRes.user, phone: localAcc.phone || verifyRes.user.phone, proofId: localAcc.proofId } : verifyRes.user);

        // Fetch or fallback to locally cached class session info
        try {
          const sessRes = await apiFetch(`/api/live/session/${encodeURIComponent(sessionId)}`);
          if (isMounted && sessRes && sessRes.class) {
            setClassData(sessRes.class);
          } else {
            loadCachedSession();
          }
        } catch (_) {
          loadCachedSession();
        }

        setIsVerifying(false);
      } catch (err) {
        console.warn('Teacher live authorization note:', err);
        if (isMounted) {
          if (localAcc) {
            // Resilient static GitHub Pages / offline fallback
            setTeacher(localAcc);
            loadCachedSession();
            setIsVerifying(false);
            return;
          }
          localStorage.removeItem('nithya_teacher_token');
          localStorage.removeItem('nithya_admin_token');
          setAuthError(lang === 'ta' ? 'அனுமதி மறுக்கப்பட்டது. மீண்டும் உள்நுழையவும்.' : 'Unauthorized. Please log in to your account.');
          setIsVerifying(false);
          setTimeout(() => navigate('/teacher/login'), 1200);
        }
      }
    }

    verifyAndLoad();
    return () => { isMounted = false; };
  }, [sessionId, navigate, lang]);

  if (isVerifying) {
    return (
      <div style={{
        minHeight: '100vh', background: '#080C1A', color: '#F8FAFC',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center'
      }}>
        <RefreshCw size={36} style={{ color: '#A78BFA', marginBottom: '14px' }} />
        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#EDE9FE' }}>
          {lang === 'ta' ? 'பயிற்றுநர் அறை திறக்கப்படுகிறது...' : 'Preparing Host Live Studio...'}
        </h3>
        <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#94A3B8' }}>NITHYA Studio Verification</p>
      </div>
    );
  }

  if (authError) {
    return (
      <div style={{
        minHeight: '100vh', background: '#080C1A', color: '#F8FAFC',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center'
      }}>
        <ShieldAlert size={44} style={{ color: '#FB7185', marginBottom: '12px' }} />
        <h3 style={{ margin: '0 0 10px', fontSize: '18px', fontWeight: 700, color: '#FDA4AF' }}>{authError}</h3>
        <button
          type="button"
          onClick={() => navigate('/teacher/login')}
          style={{
            marginTop: '12px', padding: '10px 20px', borderRadius: '12px', border: 'none',
            background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', color: '#FFFFFF', fontWeight: 700, fontSize: '14px', cursor: 'pointer'
          }}
        >
          {lang === 'ta' ? 'பயிற்றுநர் உள்நுழைவு' : 'Go to Account Sign In'}
        </button>
      </div>
    );
  }

  const activeClass = classData || {
    id: sessionId,
    title: 'Hatha Yoga Flow & Alignment',
    name: 'Hatha Yoga Flow & Alignment',
    courseName: 'Live Yoga Studio',
    room_name: sessionId?.startsWith('nithya-') ? sessionId : `nithya-${sessionId}`,
    status: 'live',
    instructor: teacher?.name || 'NITHYA Master'
  };

  const user = {
    ...DEFAULT_USER,
    name: teacher?.name || 'NITHYA Master',
    email: teacher?.email || 'master@nithyayoga.com',
    phone: teacher?.phone || '',
    proofId: teacher?.proofId || '',
    role: 'trainer',
    isInstructor: true
  };

  return (
    <div className="studio-route-shell">
      {/* Studio Top Banner Bar */}
      <div className="studio-route-topbar">
        <button
          onClick={() => navigate('/teacher/dashboard')}
          className="studio-route-back-btn"
        >
          <ArrowLeft size={16} />
          <span>{lang === 'ta' ? 'கட்டுப்பாட்டு அறைக்குத் திரும்பு' : 'Back to Teacher Dashboard'}</span>
        </button>
        <div className="student-join-badge">
          <span style={{ width: '8px', height: '8px', borderRadius: '999px', background: '#34D399' }}></span>
          <span>
            {lang === 'ta' ? 'பயிற்றுநர் கட்டுப்பாட்டு அறை (Host)' : 'Host Studio: Teacher Mode'}
          </span>
        </div>
      </div>

      <div style={{ padding: '10px 12px', maxWidth: '1320px', margin: '0 auto' }}>
        <LiveYogaClassRoom
          activeClass={activeClass}
          user={user}
          sessionId={sessionId}
          isTeacherMode={true}
          onLeaveClass={() => navigate('/teacher/dashboard')}
          onNavigateAdmin={() => navigate('/teacher/dashboard')}
          onRecordAttendance={() => {}}
          lang={lang}
        />
      </div>
    </div>
  );
}

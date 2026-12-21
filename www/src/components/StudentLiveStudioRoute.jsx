import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RefreshCw, ArrowLeft, Radio } from 'lucide-react';
import LiveYogaClassRoom from './LiveYogaClassRoom';
import { apiFetch } from '../utils/api';
import { DEFAULT_USER } from '../utils/storage';

export default function StudentLiveStudioRoute({ lang = 'en' }) {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [sessionData, setSessionData] = useState(null);
  const [studentSession, setStudentSession] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function checkStudentAndSession() {
      // 1. Check if student has filled their Name and Mobile Number
      let storedStudent = null;
      try {
        const raw = localStorage.getItem('nithya_student_session');
        if (raw) storedStudent = JSON.parse(raw);
      } catch (_) {}

      const cleanPhone = (storedStudent?.phone || '').replace(/\D/g, '');
      const isValidStudent = storedStudent && storedStudent.name && cleanPhone.length >= 10 &&
        !['Yoga Practitioner', 'Yoga Practice', 'Practitioner', 'Kavitha Ram', 'NITHYA Master', 'Student'].includes(storedStudent.name);

      if (!isValidStudent) {
        if (isMounted) {
          navigate(`/student/join/${encodeURIComponent(sessionId)}`);
        }
        return;
      }

      setStudentSession(storedStudent);

      // 2. Verify session status on backend (or fall back to local cache on GitHub Pages)
      try {
        const res = await apiFetch(`/api/live/session/${encodeURIComponent(sessionId)}`);
        if (isMounted) {
          if (res && res.exists && res.class) {
            if (res.status === 'ended' || res.ended) {
              navigate(`/student/join/${encodeURIComponent(sessionId)}`);
              return;
            }
            setSessionData(res.class);
          }
          setIsLoading(false);
        }
      } catch (err) {
        console.warn('Live session lookup error:', err);
        if (isMounted) {
          try {
            const list1 = JSON.parse(localStorage.getItem('nithya_classes') || '[]');
            const list2 = JSON.parse(localStorage.getItem('nithya_local_classes') || '[]');
            const cached = [...list1, ...list2].find(c => c && c.id === sessionId);
            if (cached) setSessionData(cached);
          } catch (_) {}
          setIsLoading(false);
        }
      }
    }

    checkStudentAndSession();
    return () => { isMounted = false; };
  }, [sessionId, navigate]);

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh', background: '#080C1A', color: '#F8FAFC',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center'
      }}>
        <RefreshCw size={36} style={{ color: '#A78BFA', marginBottom: '14px' }} />
        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#EDE9FE' }}>
          {lang === 'ta' ? 'வகுப்பறையுடன் இணைக்கப்படுகிறது...' : 'Connecting to Live Yoga Classroom...'}
        </h3>
        <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#94A3B8' }}>NITHYA Yoga Live Stream</p>
      </div>
    );
  }

  const activeClass = sessionData || {
    id: sessionId,
    title: 'Live Yoga Class',
    name: 'Live Yoga Class',
    courseName: 'Live Yoga Session',
    room_name: sessionId?.startsWith('nithya-') ? sessionId : `nithya-${sessionId}`,
    status: 'live',
    instructor: 'NITHYA Master'
  };

  const user = {
    ...DEFAULT_USER,
    name: studentSession?.name || 'Yoga Student',
    phone: studentSession?.phone || '',
    role: 'student',
    isInstructor: false
  };

  return (
    <div className="studio-route-shell">
      {/* Student Studio Header */}
      <div className="studio-route-topbar">
        <button
          onClick={() => navigate('/')}
          className="studio-route-back-btn"
        >
          <ArrowLeft size={16} />
          <span>{lang === 'ta' ? 'முகப்பிற்குத் திரும்பு' : 'Back to Home'}</span>
        </button>
        <div className="student-join-badge">
          <Radio size={14} style={{ color: '#34D399' }} />
          <span>
            {lang === 'ta' ? 'நேரலை யோகா வகுப்பு (மாணவர் பகுதி)' : 'Live Yoga Classroom (Student)'}
          </span>
        </div>
      </div>

      <div style={{ padding: '10px 12px', maxWidth: '1320px', margin: '0 auto' }}>
        <LiveYogaClassRoom
          activeClass={activeClass}
          user={user}
          sessionId={sessionId}
          isTeacherMode={false}
          onLeaveClass={() => navigate('/')}
          onNavigateAdmin={() => {}}
          onRecordAttendance={() => {}}
          lang={lang}
        />
      </div>
    </div>
  );
}

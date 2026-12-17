import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMsg: error?.message || 'Unexpected error rendering view.' };
  }

  componentDidCatch(error, info) {
    console.error('Nithya App UI ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(155deg, #070A17 0%, #0D1128 100%)',
          color: '#F8FAFC',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          textAlign: 'center',
          fontFamily: "'Poppins', 'Inter', sans-serif"
        }}>
          <div style={{
            maxWidth: '420px',
            width: '100%',
            padding: '24px',
            borderRadius: '20px',
            background: 'rgba(19, 17, 46, 0.92)',
            border: '1px solid rgba(167, 139, 250, 0.3)'
          }}>
            <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 800 }}>NITHYA Studio Recovery</h2>
            <p style={{ margin: '0 0 16px', fontSize: '12.5px', color: '#CBD5E1', lineHeight: 1.5 }}>
              {this.state.errorMsg}
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => { window.location.hash = '#/'; window.location.reload(); }}
                style={{
                  padding: '10px 16px', borderRadius: '12px', border: 'none',
                  background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', color: '#FFFFFF',
                  fontWeight: 700, fontSize: '13px', cursor: 'pointer'
                }}
              >
                Back to Home & Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}

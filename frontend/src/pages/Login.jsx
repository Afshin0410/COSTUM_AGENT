import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../components/AuthContext';
import { Shield, Zap, Globe, BarChart3, FileText, Cpu } from 'lucide-react';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export default function Login() {
  const { loginWithGoogle } = useAuth();
  const googleBtnRef = useRef(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id) return;

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleResponse,
        auto_select: false,
        ux_mode: 'popup',
      });

      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'large',
        width: 320,
        text: 'signin_with',
        shape: 'pill',
        logo_alignment: 'left',
      });
    };

    // Check if GSI script already loaded
    if (window.google?.accounts?.id) {
      initGoogle();
    } else {
      // Wait for script to load
      const interval = setInterval(() => {
        if (window.google?.accounts?.id) {
          clearInterval(interval);
          initGoogle();
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, []);

  const handleGoogleResponse = async (response) => {
    if (!response.credential) {
      setError('Google login failed - no credential received');
      return;
    }
    setLoading(true);
    setError('');
    const result = await loginWithGoogle(response.credential);
    if (!result.success) {
      setError(result.message || 'Login failed');
    }
    setLoading(false);
  };

  const features = [
    { icon: Cpu, title: 'AI Document Extraction', desc: 'Gemini 2.5 Pro vision-powered OCR' },
    { icon: BarChart3, title: 'HS Classification', desc: 'Intelligent tariff code assignment' },
    { icon: Shield, title: 'Compliance Screening', desc: 'OFAC, EU & UN sanctions checks' },
    { icon: FileText, title: 'Declaration Generation', desc: 'Automated JSON & XML declarations' },
    { icon: Globe, title: 'Carbon Footprint', desc: 'CO₂ emissions by transport mode' },
    { icon: Zap, title: 'Duty Estimation', desc: 'Real-time duty & VAT calculations' },
  ];

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: 'var(--bg-primary)',
      fontFamily: 'var(--font-family)',
    }}>
      {/* Left - Branding panel */}
      <div style={{
        flex: '1 1 55%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '60px 80px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Animated background blobs */}
        <div style={{
          position: 'absolute', top: '-120px', left: '-120px',
          width: '400px', height: '400px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.15), transparent 70%)',
          animation: 'float 8s ease-in-out infinite',
        }} />
        <div style={{
          position: 'absolute', bottom: '-80px', right: '-80px',
          width: '300px', height: '300px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.12), transparent 70%)',
          animation: 'float 6s ease-in-out infinite reverse',
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
            <div style={{
              width: '52px', height: '52px', borderRadius: '14px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.6rem', boxShadow: '0 8px 32px rgba(99,102,241,0.3)',
            }}>⚡</div>
            <div>
              <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>ClearanceAI</h1>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                Customs Intelligence Platform
              </div>
            </div>
          </div>

          <p style={{
            fontSize: '1.15rem', color: 'var(--text-secondary)', lineHeight: 1.6,
            maxWidth: '500px', margin: '24px 0 40px',
          }}>
            AI-powered customs declaration automation. Classify goods, validate compliance, and generate declarations in seconds — not hours.
          </p>

          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '16px', maxWidth: '520px',
          }}>
            {features.map((f, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: '10px',
                padding: '14px', borderRadius: 'var(--radius-md)',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.04)',
                transition: 'all 200ms ease',
              }}>
                <f.icon size={18} color="var(--accent-primary)" style={{ marginTop: '2px', flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.82rem', marginBottom: '2px' }}>{f.title}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right - Login form */}
      <div style={{
        flex: '1 1 45%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px',
      }}>
        <div style={{
          width: '100%', maxWidth: '400px',
          padding: '48px 40px',
          borderRadius: '20px',
          background: 'var(--bg-glass)',
          border: '1px solid var(--border-color)',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 24px 80px rgba(0,0,0,0.4)',
        }}>
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px' }}>Welcome Back</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Sign in to access your customs intelligence dashboard
            </p>
          </div>

          {error && (
            <div style={{
              padding: '10px 14px', borderRadius: 'var(--radius-md)',
              background: 'var(--error-bg)', border: '1px solid rgba(239,68,68,0.2)',
              color: 'var(--error)', fontSize: '0.8rem', marginBottom: '20px',
              textAlign: 'center',
            }}>
              {error}
            </div>
          )}

          {loading && (
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div className="spinner" style={{ margin: '0 auto' }} />
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '8px' }}>
                Verifying credentials...
              </div>
            </div>
          )}

          {GOOGLE_CLIENT_ID ? (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div ref={googleBtnRef} />
            </div>
          ) : (
            <div style={{
              padding: '16px', borderRadius: 'var(--radius-md)',
              background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)',
              fontSize: '0.78rem', color: 'var(--warning)', textAlign: 'center',
              lineHeight: 1.6,
            }}>
              <strong>Google OAuth not configured.</strong><br />
              Set <code style={{ background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.72rem' }}>
                VITE_GOOGLE_CLIENT_ID
              </code> in your frontend environment.
            </div>
          )}

          <div style={{
            marginTop: '32px', paddingTop: '24px',
            borderTop: '1px solid var(--border-color)',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.8 }}>
              Powered by Gemini 2.5 Pro • Google OAuth 2.0<br />
              Protected by enterprise-grade encryption
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, ShieldCheck, AlertCircle, Eye, EyeOff, KeyRound, RefreshCw } from 'lucide-react';
import { useBiometric } from './BiometricContext';
import { useAuth } from './AuthContext';

export default function LockScreen() {
  const { showLockScreen, lockMessage, hasPasskey, verifyPasskey, setupPasskey, changePasskey, setShowLockScreen, setPendingPath } = useBiometric();
  const { user } = useAuth();
  const [passkey, setPasskey] = useState('');
  const [confirmPasskey, setConfirmPasskey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPasskey, setShowPasskey] = useState(false);
  const [mode, setMode] = useState('unlock'); // 'unlock', 'setup', 'change'
  const [oldPasskey, setOldPasskey] = useState('');
  const [newPasskey, setNewPasskey] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!showLockScreen) return null;

  const resetForm = () => {
    setPasskey(''); setConfirmPasskey(''); setOldPasskey(''); setNewPasskey('');
    setError(''); setSuccessMsg(''); setShowPasskey(false);
  };

  const handleCancel = () => {
    setShowLockScreen(false);
    setPendingPath(null);
    resetForm(); setMode('unlock');
  };

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!passkey) { setError('Please enter your passkey'); return; }
    setError(''); setLoading(true);
    try {
      await verifyPasskey(passkey);
      resetForm();
    } catch (err) {
      setError(err.message || 'Incorrect passkey');
    } finally { setLoading(false); }
  };

  const handleSetup = async (e) => {
    e.preventDefault();
    if (passkey.length < 4) { setError('Passkey must be at least 4 characters'); return; }
    if (passkey !== confirmPasskey) { setError('Passkeys do not match'); return; }
    setError(''); setLoading(true);
    try {
      await setupPasskey(passkey);
      resetForm();
    } catch (err) {
      setError(err.message || 'Setup failed');
    } finally { setLoading(false); }
  };

  const handleChange = async (e) => {
    e.preventDefault();
    if (!oldPasskey) { setError('Enter your current passkey'); return; }
    if (newPasskey.length < 4) { setError('New passkey must be at least 4 characters'); return; }
    setError(''); setLoading(true);
    try {
      await changePasskey(oldPasskey, newPasskey);
      setSuccessMsg('Passkey changed successfully!');
      setTimeout(() => { setMode('unlock'); resetForm(); }, 1500);
    } catch (err) {
      setError(err.message || 'Change failed');
    } finally { setLoading(false); }
  };

  const currentMode = !hasPasskey ? 'setup' : mode;

  const inputStyle = {
    width: '100%', padding: '12px 40px 12px 14px', borderRadius: '10px',
    border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.04)',
    color: 'var(--text-primary)', fontSize: '1rem', outline: 'none',
    letterSpacing: showPasskey ? 'normal' : '0.3em',
    fontFamily: 'var(--font-mono, monospace)',
  };

  const btnStyle = (disabled) => ({
    width: '100%', padding: '13px', borderRadius: '10px', border: 'none',
    background: disabled ? 'rgba(99,102,241,0.2)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    color: 'white', fontSize: '0.9rem', fontWeight: 700,
    cursor: disabled ? 'wait' : 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
    boxShadow: disabled ? 'none' : '0 4px 20px rgba(99,102,241,0.3)',
  });

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(8,10,18,0.94)', backdropFilter: 'blur(20px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          style={{ width: '400px', padding: '36px', borderRadius: '20px', background: 'linear-gradient(145deg, rgba(30,33,50,0.95), rgba(20,22,35,0.98))', border: '1px solid rgba(99,102,241,0.15)', boxShadow: '0 25px 80px rgba(0,0,0,0.5)', textAlign: 'center' }}>

          {/* Icon */}
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', margin: '0 auto 16px', background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.1))', border: '2px solid rgba(99,102,241,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {currentMode === 'change' ? <RefreshCw size={28} color="var(--accent-primary)" /> : <Lock size={28} color="var(--accent-primary)" />}
          </div>

          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '6px', color: 'var(--text-primary)' }}>
            {currentMode === 'setup' ? 'Create Your Passkey' : currentMode === 'change' ? 'Change Passkey' : 'Protected Area'}
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
            {currentMode === 'setup' ? 'Set a passkey to protect sensitive sections'
              : currentMode === 'change' ? 'Enter current passkey, then set a new one'
              : lockMessage || 'Enter your passkey to continue'}
          </p>

          {/* User */}
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', margin: '10px auto 20px', padding: '6px 14px', borderRadius: '20px', background: 'rgba(255,255,255,0.03)', width: 'fit-content' }}>
              {user.picture && <img src={user.picture} alt="" style={{ width: '20px', height: '20px', borderRadius: '50%' }} />}
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{user.email}</span>
            </div>
          )}

          {/* ═══ UNLOCK ═══ */}
          {currentMode === 'unlock' && (
            <form onSubmit={handleUnlock}>
              <div style={{ position: 'relative', marginBottom: '14px' }}>
                <input type={showPasskey ? 'text' : 'password'} value={passkey} onChange={e => setPasskey(e.target.value)} placeholder="Enter passkey" autoFocus style={inputStyle} />
                <button type="button" onClick={() => setShowPasskey(!showPasskey)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}>
                  {showPasskey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button type="submit" disabled={loading} style={btnStyle(loading)}>
                <KeyRound size={18} /> {loading ? 'Verifying...' : 'Unlock'}
              </button>
              <button type="button" onClick={() => { resetForm(); setMode('change'); }} style={{ marginTop: '14px', background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: '0.73rem', cursor: 'pointer', textDecoration: 'underline' }}>
                Change passkey
              </button>
            </form>
          )}

          {/* ═══ SETUP ═══ */}
          {currentMode === 'setup' && (
            <form onSubmit={handleSetup}>
              <div style={{ position: 'relative', marginBottom: '10px' }}>
                <input type={showPasskey ? 'text' : 'password'} value={passkey} onChange={e => setPasskey(e.target.value)} placeholder="Create passkey (min 4 characters)" autoFocus style={inputStyle} />
                <button type="button" onClick={() => setShowPasskey(!showPasskey)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}>
                  {showPasskey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div style={{ marginBottom: '14px' }}>
                <input type={showPasskey ? 'text' : 'password'} value={confirmPasskey} onChange={e => setConfirmPasskey(e.target.value)} placeholder="Confirm passkey" style={inputStyle} />
              </div>
              <button type="submit" disabled={loading} style={btnStyle(loading)}>
                <ShieldCheck size={18} /> {loading ? 'Creating...' : 'Create Passkey'}
              </button>
            </form>
          )}

          {/* ═══ CHANGE ═══ */}
          {currentMode === 'change' && (
            <form onSubmit={handleChange}>
              <div style={{ marginBottom: '10px' }}>
                <input type="password" value={oldPasskey} onChange={e => setOldPasskey(e.target.value)} placeholder="Current passkey" autoFocus style={inputStyle} />
              </div>
              <div style={{ position: 'relative', marginBottom: '14px' }}>
                <input type={showPasskey ? 'text' : 'password'} value={newPasskey} onChange={e => setNewPasskey(e.target.value)} placeholder="New passkey (min 4 characters)" style={inputStyle} />
                <button type="button" onClick={() => setShowPasskey(!showPasskey)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}>
                  {showPasskey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button type="submit" disabled={loading} style={btnStyle(loading)}>
                <RefreshCw size={18} /> {loading ? 'Changing...' : 'Change Passkey'}
              </button>
              <button type="button" onClick={() => { resetForm(); setMode('unlock'); }} style={{ marginTop: '14px', background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.73rem', cursor: 'pointer', textDecoration: 'underline' }}>
                Back to unlock
              </button>
            </form>
          )}

          {/* Error */}
          {error && (
            <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: '12px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: 'var(--error)', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertCircle size={14} /> {error}
            </motion.div>
          )}

          {/* Success */}
          {successMsg && (
            <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: '12px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: 'var(--success)', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldCheck size={14} /> {successMsg}
            </motion.div>
          )}

          {/* Security note */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', justifyContent: 'center', marginTop: '14px', fontSize: '0.65rem', color: 'var(--text-muted)' }}>
            <ShieldCheck size={10} /> Passkey is encrypted and never stored in plain text
          </div>

          {/* Cancel */}
          <button onClick={handleCancel} style={{ marginTop: '8px', padding: '6px 16px', background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '0.73rem', cursor: 'pointer', textDecoration: 'underline' }}>
            Go back to Dashboard
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { useAuth } from './AuthContext';

const BiometricContext = createContext(null);
export const useBiometric = () => useContext(BiometricContext);

// Pages that DON'T require passkey (open to any logged-in user)
const OPEN_PAGES = ['/', '/login'];

// Auto-lock after this many minutes of inactivity
const LOCK_TIMEOUT_MIN = 15;

export function BiometricProvider({ children }) {
  const { token } = useAuth();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [hasPasskey, setHasPasskey] = useState(false);
  const [showLockScreen, setShowLockScreen] = useState(false);
  const [lockMessage, setLockMessage] = useState('');
  const [pendingPath, setPendingPath] = useState(null);
  const lastActivityRef = useRef(Date.now());
  const lockTimerRef = useRef(null);

  // Check if user has a passkey set up
  useEffect(() => {
    if (!token) return;
    fetch('/api/passkey/status', {
      headers: { 'Authorization': `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => {
        if (data.success) setHasPasskey(data.data.has_passkey);
      })
      .catch(() => {});
  }, [token]);

  // Inactivity auto-lock timer (15 min)
  useEffect(() => {
    if (!isUnlocked) return;

    const checkInactivity = () => {
      const elapsed = Date.now() - lastActivityRef.current;
      if (elapsed >= LOCK_TIMEOUT_MIN * 60 * 1000) {
        setIsUnlocked(false);
        setShowLockScreen(true);
        setLockMessage('Session locked due to 15 minutes of inactivity');
      }
    };

    lockTimerRef.current = setInterval(checkInactivity, 30000);
    const resetActivity = () => { lastActivityRef.current = Date.now(); };
    window.addEventListener('mousemove', resetActivity);
    window.addEventListener('keypress', resetActivity);
    window.addEventListener('click', resetActivity);

    return () => {
      clearInterval(lockTimerRef.current);
      window.removeEventListener('mousemove', resetActivity);
      window.removeEventListener('keypress', resetActivity);
      window.removeEventListener('click', resetActivity);
    };
  }, [isUnlocked]);

  const setupPasskey = useCallback(async (passkey) => {
    const res = await fetch('/api/passkey/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ passkey }),
    });
    const data = await res.json();
    if (data.success) {
      setHasPasskey(true);
      setIsUnlocked(true);
      setShowLockScreen(false);
      lastActivityRef.current = Date.now();
      return true;
    }
    throw new Error(data.message || 'Setup failed');
  }, [token]);

  const verifyPasskey = useCallback(async (passkey) => {
    const res = await fetch('/api/passkey/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ passkey }),
    });
    const data = await res.json();
    if (data.success) {
      setIsUnlocked(true);
      setShowLockScreen(false);
      setPendingPath(null);
      lastActivityRef.current = Date.now();
      return true;
    }
    throw new Error(data.message || 'Incorrect passkey');
  }, [token]);

  const changePasskey = useCallback(async (oldPasskey, newPasskey) => {
    const res = await fetch('/api/passkey/change', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ old_passkey: oldPasskey, new_passkey: newPasskey }),
    });
    const data = await res.json();
    if (data.success) return true;
    throw new Error(data.message || 'Change failed');
  }, [token]);

  const lock = useCallback(() => {
    setIsUnlocked(false);
    setShowLockScreen(true);
    setLockMessage('Session locked');
  }, []);

  const requiresBiometric = useCallback((path) => {
    return !OPEN_PAGES.includes(path);
  }, []);

  const requestAccess = useCallback(async (path) => {
    if (!requiresBiometric(path)) return true;
    if (isUnlocked) return true;
    setPendingPath(path);
    setShowLockScreen(true);
    setLockMessage('Enter your passkey to access this section');
    return false;
  }, [isUnlocked, requiresBiometric]);

  const value = {
    isUnlocked, hasPasskey, showLockScreen, lockMessage, pendingPath,
    setupPasskey, verifyPasskey, changePasskey, lock,
    requiresBiometric, requestAccess,
    setShowLockScreen, setPendingPath,
  };

  return (
    <BiometricContext.Provider value={value}>
      {children}
    </BiometricContext.Provider>
  );
}

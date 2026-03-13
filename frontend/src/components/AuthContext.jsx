import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('clearance_token'));
  const [loading, setLoading] = useState(true);

  // Verify stored token on mount
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(res => {
        if (res.success) {
          setUser(res.data);
        } else {
          localStorage.removeItem('clearance_token');
          setToken(null);
        }
      })
      .catch(() => {
        localStorage.removeItem('clearance_token');
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const loginWithGoogle = useCallback(async (googleToken) => {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: googleToken }),
      });
      const json = await res.json();
      if (json.success) {
        localStorage.setItem('clearance_token', json.data.token);
        setToken(json.data.token);
        setUser(json.data.user);
        return { success: true };
      }
      return { success: false, message: json.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('clearance_token');
    setToken(null);
    setUser(null);
    // Revoke Google session
    if (window.google?.accounts?.id) {
      window.google.accounts.id.disableAutoSelect();
    }
  }, []);

  // Helper: fetch with auth header
  const apiFetch = useCallback(async (url, options = {}) => {
    const headers = { ...options.headers };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
      logout();
      throw new Error('Session expired');
    }
    return res;
  }, [token, logout]);

  return (
    <AuthContext.Provider value={{ user, token, loading, loginWithGoogle, logout, apiFetch, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

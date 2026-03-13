import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Upload, Tags, ShieldCheck, FileText,
  Calculator, Leaf, AlertTriangle, Zap, LogOut, History, Lock, Unlock, Navigation
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useBiometric } from './BiometricContext';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/upload', icon: Upload, label: 'Document Upload' },
  { path: '/classification', icon: Tags, label: 'HS Classification' },
  { path: '/validation', icon: ShieldCheck, label: 'Validation' },
  { path: '/declaration', icon: FileText, label: 'Declaration' },
  { path: '/duty', icon: Calculator, label: 'Duty Estimator' },
  { path: '/carbon', icon: Leaf, label: 'Carbon Footprint' },
  { path: '/sanctions', icon: AlertTriangle, label: 'Sanctions' },
  { path: '/audit', icon: History, label: 'Audit Trail' },
  { path: '/tracking', icon: Navigation, label: 'Tracking' },
];

export default function Sidebar() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { isUnlocked, requiresBiometric, lock } = useBiometric();

  return (
    <aside style={styles.sidebar}>
      <div style={styles.logoSection}>
        <div style={styles.logoIcon}>
          <Zap size={22} color="white" />
        </div>
        <div>
          <div style={styles.logoText}>ClearanceAI</div>
          <div style={styles.logoSub}>Customs Intelligence</div>
        </div>
      </div>

      <nav style={styles.nav}>
        <div style={styles.navLabel}>MAIN MENU</div>
        {navItems.map(({ path, icon: Icon, label }) => {
          const isActive = path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);
          return (
            <NavLink
              key={path}
              to={path}
              style={{
                ...styles.navLink,
                ...(isActive ? styles.navLinkActive : {})
              }}
            >
              <div style={{
                ...styles.iconWrap,
                ...(isActive ? styles.iconWrapActive : {})
              }}>
                <Icon size={18} />
              </div>
              <span>{label}</span>
              {/* Lock badge for protected pages */}
              {path !== '/' && (
                <span style={{
                  marginLeft: 'auto', display: 'flex', alignItems: 'center',
                  opacity: 0.5, fontSize: '0.7rem',
                }}>
                  {isUnlocked ? (
                    <Unlock size={12} color="var(--success)" />
                  ) : (
                    <Lock size={12} color="var(--warning)" />
                  )}
                </span>
              )}
              {isActive && <div style={styles.activeIndicator} />}
            </NavLink>
          );
        })}
      </nav>

      <div style={styles.footer}>
        {/* User profile section */}
        {user && (
          <div style={styles.userSection}>
            <div style={styles.userInfo}>
              {user.picture ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  style={styles.userAvatar}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div style={styles.userAvatarPlaceholder}>
                  {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <div style={{ overflow: 'hidden' }}>
                <div style={styles.userName}>{user.name || 'User'}</div>
                <div style={styles.userEmail}>{user.email}</div>
              </div>
            </div>
            <button onClick={logout} style={styles.logoutBtn} title="Sign out">
              <LogOut size={15} />
            </button>
            {isUnlocked && (
              <button onClick={lock} style={{ ...styles.logoutBtn, marginLeft: '4px' }} title="Lock session">
                <Lock size={15} />
              </button>
            )}
          </div>
        )}

        <div style={styles.statusCard}>
          <div style={styles.footerDot} />
          <div>
            <div style={styles.footerTitle}>System Status</div>
            <div style={styles.footerValue}>All Services Online</div>
          </div>
        </div>
        <div style={styles.version}>v2.0.0 · ClearanceAI</div>
      </div>
    </aside>
  );
}

const styles = {
  sidebar: {
    width: 'var(--sidebar-width)',
    height: '100vh',
    position: 'fixed',
    top: 0,
    left: 0,
    background: 'rgba(7, 11, 22, 0.95)',
    backdropFilter: 'blur(24px)',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    padding: '24px 14px',
    zIndex: 100,
    overflowY: 'auto',
  },
  logoSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '0 8px',
    marginBottom: '32px',
  },
  logoIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    background: 'var(--accent-gradient)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)',
  },
  logoText: {
    fontSize: '1.1rem',
    fontWeight: 800,
    color: 'var(--text-primary)',
    letterSpacing: '-0.02em',
  },
  logoSub: {
    fontSize: '0.65rem',
    color: 'var(--text-muted)',
    fontWeight: 500,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
  },
  nav: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  navLabel: {
    fontSize: '0.65rem',
    fontWeight: 600,
    color: 'var(--text-muted)',
    letterSpacing: '0.1em',
    padding: '0 12px',
    marginBottom: '8px',
  },
  navLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    borderRadius: 'var(--radius-md)',
    color: 'var(--text-secondary)',
    textDecoration: 'none',
    fontSize: '0.85rem',
    fontWeight: 500,
    transition: 'all 200ms ease',
    position: 'relative',
  },
  navLinkActive: {
    color: 'white',
    background: 'rgba(99, 102, 241, 0.12)',
  },
  iconWrap: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(255,255,255,0.04)',
    transition: 'all 200ms ease',
  },
  iconWrapActive: {
    background: 'var(--accent-gradient)',
    color: 'white',
    boxShadow: '0 2px 10px rgba(99, 102, 241, 0.3)',
  },
  activeIndicator: {
    position: 'absolute',
    right: '0',
    top: '50%',
    transform: 'translateY(-50%)',
    width: '3px',
    height: '20px',
    borderRadius: '3px',
    background: 'var(--accent-primary)',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: '16px',
    borderTop: '1px solid var(--border-color)',
  },
  userSection: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 10px 14px',
    marginBottom: '8px',
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    overflow: 'hidden',
    flex: 1,
  },
  userAvatar: {
    width: '34px',
    height: '34px',
    borderRadius: '10px',
    objectFit: 'cover',
    border: '2px solid rgba(99,102,241,0.3)',
    flexShrink: 0,
  },
  userAvatarPlaceholder: {
    width: '34px',
    height: '34px',
    borderRadius: '10px',
    background: 'var(--accent-gradient)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontWeight: 700,
    fontSize: '0.85rem',
    flexShrink: 0,
  },
  userName: {
    fontSize: '0.8rem',
    fontWeight: 600,
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  userEmail: {
    fontSize: '0.65rem',
    color: 'var(--text-muted)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  logoutBtn: {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '7px',
    cursor: 'pointer',
    color: 'var(--text-muted)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 200ms ease',
    flexShrink: 0,
  },
  statusCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
  },
  footerDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: 'var(--success)',
    boxShadow: '0 0 8px var(--success)',
  },
  footerTitle: {
    fontSize: '0.7rem',
    color: 'var(--text-muted)',
  },
  footerValue: {
    fontSize: '0.78rem',
    color: 'var(--success)',
    fontWeight: 600,
  },
  version: {
    fontSize: '0.65rem',
    color: 'var(--text-muted)',
    textAlign: 'center',
    padding: '8px',
  },
};

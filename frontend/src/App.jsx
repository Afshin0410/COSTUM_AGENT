import React from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './components/AuthContext';
import { BiometricProvider, useBiometric } from './components/BiometricContext';
import { DocumentProvider } from './components/DocumentContext';
import LockScreen from './components/LockScreen';
import Sidebar from './components/Sidebar';
import ChatbotWidget from './components/ChatbotWidget';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Classification from './pages/Classification';
import Validation from './pages/Validation';
import Declaration from './pages/Declaration';
import DutyEstimator from './pages/DutyEstimator';
import CarbonFootprint from './pages/CarbonFootprint';
import Sanctions from './pages/Sanctions';
import AuditHistory from './pages/AuditHistory';
import Tracking from './pages/Tracking';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg-primary)',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto', width: '40px', height: '40px' }} />
          <div style={{ marginTop: '16px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Loading ClearanceAI...
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

/**
 * Wraps a page that requires biometric verification.
 * If not unlocked, triggers the lock screen and redirects to dashboard.
 */
function BiometricRoute({ children }) {
  const { isUnlocked, requiresBiometric, requestAccess } = useBiometric();
  const location = useLocation();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (requiresBiometric(location.pathname) && !isUnlocked) {
      requestAccess(location.pathname);
      navigate('/', { replace: true });
    }
  }, [location.pathname, isUnlocked]);

  if (requiresBiometric(location.pathname) && !isUnlocked) {
    return null; // Will redirect to dashboard via useEffect
  }

  return children;
}

function AppRoutes() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg-primary)',
      }}>
        <div className="spinner" style={{ margin: '0 auto', width: '40px', height: '40px' }} />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={
        isAuthenticated ? <Navigate to="/" replace /> : <Login />
      } />
      <Route path="/*" element={
        <ProtectedRoute>
          <div className="app-layout">
            <Sidebar />
            <main className="main-content">
              <Routes>
                {/* Dashboard — open to all logged-in users */}
                <Route path="/" element={<Dashboard />} />

                {/* All other pages — require biometric */}
                <Route path="/upload" element={<BiometricRoute><Upload /></BiometricRoute>} />
                <Route path="/classification" element={<BiometricRoute><Classification /></BiometricRoute>} />
                <Route path="/validation" element={<BiometricRoute><Validation /></BiometricRoute>} />
                <Route path="/declaration" element={<BiometricRoute><Declaration /></BiometricRoute>} />
                <Route path="/duty" element={<BiometricRoute><DutyEstimator /></BiometricRoute>} />
                <Route path="/carbon" element={<BiometricRoute><CarbonFootprint /></BiometricRoute>} />
                <Route path="/sanctions" element={<BiometricRoute><Sanctions /></BiometricRoute>} />
                <Route path="/audit" element={<BiometricRoute><AuditHistory /></BiometricRoute>} />
                <Route path="/tracking" element={<BiometricRoute><Tracking /></BiometricRoute>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
          <LockScreen />
          <ChatbotWidget />
        </ProtectedRoute>
      } />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BiometricProvider>
        <DocumentProvider>
          <AppRoutes />
        </DocumentProvider>
      </BiometricProvider>
    </AuthProvider>
  );
}

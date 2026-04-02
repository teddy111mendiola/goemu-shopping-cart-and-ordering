import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

/**
 * ProtectedRoute
 *
 * Wraps routes that require authentication.
 * On first render it calls checkAuth() to validate the server session.
 * While checking: shows a loading indicator.
 * If unauthenticated: redirects to /login (preserving the intended path).
 */
export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { status, checkAuth } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    if (status === 'idle') {
      checkAuth();
    }
  }, [status, checkAuth]);

  if (status === 'idle' || status === 'loading') {
    return <LoadingScreen />;
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

// ─── Loading screen ──────────────────────────────────────────────────────────

function LoadingScreen() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F5F1EB',
        fontFamily: "'DM Sans', system-ui, sans-serif",
        color: '#5A5A5A',
        fontSize: '15px',
      }}
    >
      Loading…
    </div>
  );
}

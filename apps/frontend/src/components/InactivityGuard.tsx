import { useCallback, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useInactivityTimer } from '../hooks/useInactivityTimer';
import InactivityWarningModal from './InactivityWarningModal';

const PROTECTED_PATHS = ['/dashboard', '/profile', '/orders', '/checkout'];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

/**
 * InactivityGuard
 *
 * Mounted globally in App.tsx (inside BrowserRouter, outside Routes).
 * Renders nothing when the user is not authenticated.
 * When authenticated, enforces a configurable inactivity timeout with a
 * warning popup — covers both protected and public pages.
 *
 * On timeout:
 *  - Protected page → redirect to /login
 *  - Public page    → redirect to / (stay on main site)
 */
export default function InactivityGuard() {
  const { status, logout } = useAuthStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Keep a ref so handleTimeout always reads the current path without
  // becoming a dep of useInactivityTimer (which would restart timers on nav).
  const pathnameRef = useRef(pathname);
  useEffect(() => { pathnameRef.current = pathname; }, [pathname]);

  const handleTimeout = useCallback(async () => {
    await logout();
    const destination = isProtectedPath(pathnameRef.current) ? '/login' : '/';
    navigate(destination, { replace: true });
  }, [logout, navigate]);

  const { showWarning, secondsRemaining, extend } = useInactivityTimer({
    onTimeout: handleTimeout,
  });

  // Only active for authenticated users
  if (status !== 'authenticated') return null;

  return showWarning ? (
    <InactivityWarningModal
      secondsRemaining={secondsRemaining}
      onExtend={extend}
      onLogout={handleTimeout}
    />
  ) : null;
}

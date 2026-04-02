import { useEffect, useRef, useState, useCallback } from 'react';

const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes 
const WARNING_BEFORE_MS = 2 * 60 * 1000; // 2 minutes warning

const ACTIVITY_EVENTS = [
  'mousemove',
  'mousedown',
  'keydown',
  'scroll',
  'touchstart',
] as const;

interface UseInactivityTimerOptions {
  timeoutMs?: number;
  warningMs?: number;
  onTimeout: () => void;
}

interface UseInactivityTimerReturn {
  showWarning: boolean;
  secondsRemaining: number;
  extend: () => void;
}

export function useInactivityTimer({
  timeoutMs = INACTIVITY_TIMEOUT_MS,
  warningMs = WARNING_BEFORE_MS,
  onTimeout,
}: UseInactivityTimerOptions): UseInactivityTimerReturn {
  const [showWarning, setShowWarning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(warningMs / 1000);

  const warningTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logoutTimerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef     = useRef<ReturnType<typeof setInterval> | null>(null);
  const onTimeoutRef     = useRef(onTimeout);

  // Keep onTimeout ref current without re-triggering effects
  useEffect(() => { onTimeoutRef.current = onTimeout; }, [onTimeout]);

  const clearAllTimers = useCallback(() => {
    if (warningTimerRef.current)  clearTimeout(warningTimerRef.current);
    if (logoutTimerRef.current)   clearTimeout(logoutTimerRef.current);
    if (countdownRef.current)     clearInterval(countdownRef.current);
    warningTimerRef.current  = null;
    logoutTimerRef.current   = null;
    countdownRef.current     = null;
  }, []);

  const resetTimers = useCallback(() => {
    clearAllTimers();
    setShowWarning(false);
    setSecondsRemaining(warningMs / 1000);

    // Schedule warning popup
    warningTimerRef.current = setTimeout(() => {
      setShowWarning(true);
      setSecondsRemaining(warningMs / 1000);

      // Tick countdown once per second
      countdownRef.current = setInterval(() => {
        setSecondsRemaining((s) => {
          if (s <= 1) {
            if (countdownRef.current) clearInterval(countdownRef.current);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }, timeoutMs - warningMs);

    // Schedule auto-logout
    logoutTimerRef.current = setTimeout(() => {
      if (countdownRef.current) clearInterval(countdownRef.current);
      onTimeoutRef.current();
    }, timeoutMs);
  }, [timeoutMs, warningMs, clearAllTimers]);

  useEffect(() => {
    // Start timers on mount
    resetTimers();

    // Reset timers on any user activity (only while warning is NOT showing)
    const handleActivity = () => {
      // Once the warning is visible, user must explicitly click "Stay Logged In"
      setShowWarning((current) => {
        if (!current) resetTimers();
        return current;
      });
    };

    ACTIVITY_EVENTS.forEach((event) =>
      window.addEventListener(event, handleActivity, { passive: true }),
    );

    return () => {
      clearAllTimers();
      ACTIVITY_EVENTS.forEach((event) =>
        window.removeEventListener(event, handleActivity),
      );
    };
  }, [resetTimers, clearAllTimers]);

  return { showWarning, secondsRemaining, extend: resetTimers };
}

import React, { useState } from 'react';
import type { CSSProperties } from 'react';
import { colors } from '../constants/colors';

interface InactivityWarningModalProps {
  secondsRemaining: number;
  onExtend: () => void;
  onLogout: () => void;
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function InactivityWarningModal({
  secondsRemaining,
  onExtend,
  onLogout,
}: InactivityWarningModalProps) {
  const [stayHovered, setStayHovered] = useState(false);
  const [outHovered, setOutHovered] = useState(false);

  return (
    <div style={styles.overlay}>
      <div style={styles.modal} role="alertdialog" aria-modal="true" aria-labelledby="inactivity-title">
        <div style={styles.iconRow}>⏱</div>

        <h2 id="inactivity-title" style={styles.title}>Session Expiring Soon</h2>
        <p style={styles.body}>
          You've been inactive. You'll be automatically signed out in:
        </p>

        <div style={styles.countdown} aria-live="polite" aria-atomic="true">
          {formatCountdown(secondsRemaining)}
        </div>

        <div style={styles.actions}>
          <button
            onClick={onExtend}
            onMouseEnter={() => setStayHovered(true)}
            onMouseLeave={() => setStayHovered(false)}
            style={{
              ...styles.stayBtn,
              backgroundColor: stayHovered ? '#B05A28' : colors.ochre,
            }}
          >
            Stay Logged In
          </button>
          <button
            onClick={onLogout}
            onMouseEnter={() => setOutHovered(true)}
            onMouseLeave={() => setOutHovered(false)}
            style={{
              ...styles.signOutBtn,
              backgroundColor: outHovered ? 'rgba(220,38,38,0.08)' : 'transparent',
            }}
          >
            Sign Out Now
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles: Record<string, CSSProperties> = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 600,
    backdropFilter: 'blur(2px)',
  },
  modal: {
    backgroundColor: colors.white,
    borderRadius: '20px',
    padding: '40px 48px',
    maxWidth: '420px',
    width: '90%',
    boxShadow: '0 20px 60px rgba(0,0,0,0.20)',
    textAlign: 'center',
  },
  iconRow: {
    fontSize: '36px',
    marginBottom: '12px',
  },
  title: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '22px',
    fontWeight: 700,
    color: colors.charcoal,
    margin: '0 0 12px 0',
    letterSpacing: '-0.3px',
  },
  body: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    color: colors.slate,
    margin: '0 0 24px 0',
    lineHeight: 1.55,
  },
  countdown: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '52px',
    fontWeight: 700,
    color: colors.ochre,
    letterSpacing: '-1px',
    marginBottom: '32px',
    lineHeight: 1,
  },
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  stayBtn: {
    color: colors.white,
    border: 'none',
    borderRadius: '10px',
    padding: '13px 24px',
    fontSize: '15px',
    fontWeight: 700,
    fontFamily: "'DM Sans', sans-serif",
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },
  signOutBtn: {
    color: '#DC2626',
    border: '1.5px solid #DC2626',
    borderRadius: '10px',
    padding: '12px 24px',
    fontSize: '14px',
    fontWeight: 600,
    fontFamily: "'DM Sans', sans-serif",
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },
};

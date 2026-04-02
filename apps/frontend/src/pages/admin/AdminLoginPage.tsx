import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { colors } from '../../constants/colors';

// ─── API ──────────────────────────────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_URL as string;

async function adminLogin(username: string, password: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? 'Login failed');
  }
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: colors.sand,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px 16px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: '16px',
    padding: '40px 36px',
    width: '100%',
    maxWidth: '400px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
  },
  logoLink: {
    textDecoration: 'none',
    marginBottom: '32px',
  },
  heading: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '28px',
    fontWeight: 600,
    color: colors.charcoal,
    margin: '0 0 4px 0',
    letterSpacing: '-0.5px',
  },
  subheading: {
    fontSize: '14px',
    color: colors.slate,
    margin: '0 0 28px 0',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    marginBottom: '18px',
  },
  label: {
    fontSize: '14px',
    fontWeight: 600,
    color: colors.charcoal,
    marginBottom: '6px',
  },
  input: {
    padding: '12px 16px',
    border: `2px solid ${colors.sandDark}`,
    borderRadius: '8px',
    fontSize: '15px',
    color: colors.charcoal,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    outline: 'none',
    backgroundColor: colors.white,
    boxSizing: 'border-box' as const,
    width: '100%',
  },
  errorBanner: {
    backgroundColor: colors.errorBg,
    border: `1px solid ${colors.ochre}`,
    borderRadius: '8px',
    padding: '12px 16px',
    marginBottom: '18px',
    fontSize: '14px',
    color: colors.ochre,
  },
  submitBtn: {
    display: 'block',
    width: '100%',
    padding: '14px',
    backgroundColor: colors.ochre,
    color: colors.white,
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 600,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    marginTop: '8px',
    cursor: 'pointer',
  },
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) return;

    setError('');
    setIsLoading(true);
    try {
      await adminLogin(username.trim(), password);
      navigate('/admin');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div style={s.page}>
      <Link to="/" style={s.logoLink}>
        <img
          src="/logo-light.png"
          alt="GoEmu"
          height={60}
          style={{ height: 60, width: 'auto', objectFit: 'contain', display: 'block', maxWidth: 200 }}
        />
      </Link>

      <div style={s.card}>
        <h1 style={s.heading}>Admin Panel</h1>
        <p style={s.subheading}>
          Staff access only. Sign in with your Splynx admin account.
        </p>

        {error && (
          <div style={s.errorBanner} role="alert">
            {error}
            <div style={{ marginTop: '8px', fontSize: '13px' }}>
              This page is for staff only.{' '}
              <Link to="/login" style={{ color: colors.ochre, fontWeight: 600 }}>
                Go to customer login →
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div style={s.field}>
            <label htmlFor="username" style={s.label}>Username</label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              placeholder="admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={s.input}
              autoFocus
            />
          </div>

          <div style={s.field}>
            <label htmlFor="password" style={s.label}>Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={s.input}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{
              ...s.submitBtn,
              opacity: isLoading ? 0.7 : 1,
              cursor: isLoading ? 'not-allowed' : 'pointer',
            }}
          >
            {isLoading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '13px', color: colors.slate, marginTop: '20px', marginBottom: 0 }}>
          Not a staff member?{' '}
          <Link to="/login" style={{ color: colors.ochre, fontWeight: 600, textDecoration: 'none' }}>
            Customer login
          </Link>
        </p>
      </div>
    </div>
  );
}

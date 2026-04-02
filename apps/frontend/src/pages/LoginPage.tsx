import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import type { Location } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

// ─── Design tokens (from wireframe) ────────────────────────────────────────

const colors = {
  ochre: '#C4652E',
  eucalyptus: '#4A7C59',
  sand: '#F5F1EB',
  sandDark: '#E8E2D9',
  charcoal: '#2C2C2C',
  slate: '#5A5A5A',
  white: '#FFFFFF',
  errorBg: '#FEF2EE',
};

// ─── Schema ──────────────────────────────────────────────────────────────────

const loginSchema = z.object({
  login: z.string().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

// ─── Component ──────────────────────────────────────────────────────────────

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, status, error, clearError } = useAuthStore();

  // ProtectedRoute passes a full Location object; some callers pass a plain string.
  // Always resolve to a pathname string so navigate() works correctly.
  const locationFrom = (location.state as { from?: Location | string } | null)?.from;
  const from = typeof locationFrom === 'string'
    ? locationFrom
    : locationFrom?.pathname ?? '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const isLoading = status === 'loading';

  const onSubmit = async (values: LoginFormValues) => {
    clearError();
    try {
      await login(values.login, values.password);
      navigate(from, { replace: true, state: { from: '/login' } });
    } catch {
      // error is set in the store — rendered below
    }
  };

  return (
    <div style={styles.page}>
      {/* ── Logo ── */}
      <Link to="/" style={styles.logoLink}>
        <img
          src="/logo-light.png"
          alt="GoEmu"
          height={60}
          style={{
            height: 60,
            width: 'auto',
            objectFit: 'contain',
            display: 'block',
            maxWidth: 200,
          }}
        />
      </Link>

      <div style={styles.card}>
        {/* ── Heading ── */}
        <h1 style={styles.heading}>Welcome back</h1>
        <p style={styles.subheading}>Sign in to your customer account to manage your services.</p>

        {/* ── API error ── */}
        {error && (
          <div style={styles.errorBanner} role="alert">
            {error}
          </div>
        )}

        {/* ── Form ── */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          {/* Login */}
          <div style={styles.field}>
            <label htmlFor="login" style={styles.label}>
              Email or username
            </label>
            <input
              id="login"
              type="text"
              autoComplete="username"
              placeholder="you@example.com"
              style={{
                ...styles.input,
                borderColor: errors.login ? colors.ochre : colors.sandDark,
              }}
              {...register('login')}
            />
            {errors.login && <span style={styles.fieldError}>{errors.login.message}</span>}
          </div>

          {/* Password */}
          <div style={styles.field}>
            <label htmlFor="password" style={styles.label}>
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              style={{
                ...styles.input,
                borderColor: errors.password ? colors.ochre : colors.sandDark,
              }}
              {...register('password')}
            />
            {errors.password && <span style={styles.fieldError}>{errors.password.message}</span>}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            style={{
              ...styles.submitBtn,
              opacity: isLoading ? 0.7 : 1,
              cursor: isLoading ? 'not-allowed' : 'pointer',
            }}
          >
            {isLoading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {/* ── Footer links ── */}
        <p style={styles.footerText}>
          New customer?{' '}
          <Link to="/register" style={styles.footerLink}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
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
  logoLink: {
    textDecoration: 'none',
    marginBottom: '32px',
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: '16px',
    padding: '40px 36px',
    width: '100%',
    maxWidth: '440px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
  },
  heading: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '32px',
    fontWeight: 600,
    color: colors.charcoal,
    margin: '0 0 8px 0',
    letterSpacing: '-0.5px',
  },
  subheading: {
    fontFamily: "'DM Sans', system-ui, sans-serif",
    fontSize: '15px',
    color: colors.slate,
    margin: '0 0 28px 0',
    lineHeight: 1.5,
  },
  errorBanner: {
    backgroundColor: colors.errorBg,
    border: `1px solid ${colors.ochre}`,
    borderRadius: '8px',
    padding: '12px 16px',
    marginBottom: '20px',
    fontSize: '14px',
    color: colors.ochre,
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    marginBottom: '20px',
  },
  label: {
    fontSize: '14px',
    fontWeight: 600,
    color: colors.charcoal,
    marginBottom: '6px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  input: {
    padding: '12px 16px',
    border: `2px solid ${colors.sandDark}`,
    borderRadius: '8px',
    fontSize: '15px',
    color: colors.charcoal,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    outline: 'none',
    transition: 'border-color 0.15s ease',
    backgroundColor: colors.white,
  },
  fieldError: {
    fontSize: '13px',
    color: colors.ochre,
    marginTop: '6px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  submitBtn: {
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
    transition: 'background-color 0.15s ease',
  },
  footerText: {
    textAlign: 'center',
    fontSize: '14px',
    color: colors.slate,
    marginTop: '24px',
    marginBottom: 0,
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  footerLink: {
    color: colors.ochre,
    textDecoration: 'none',
    fontWeight: 600,
  },
};

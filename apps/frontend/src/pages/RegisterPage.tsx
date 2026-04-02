import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { registerApi } from '../api/auth';
import { checkEmailApi } from '../api/signup';

// ─── Design tokens ───────────────────────────────────────────────────────────

const colors = {
  ochre: '#C4652E',
  eucalyptus: '#4A7C59',
  sand: '#F5F1EB',
  sandDark: '#E8E2D9',
  charcoal: '#2C2C2C',
  slate: '#5A5A5A',
  white: '#FFFFFF',
  errorBg: '#FEF2EE',
  successBg: '#EEF6F1',
};

// ─── Schema ──────────────────────────────────────────────────────────────────

const registerSchema = z
  .object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    email: z.string().min(1, 'Email is required').email('Invalid email address'),
    phone: z.string().min(1, 'Phone number is required'),
    address: z.string().optional(),
    suburb: z.string().min(1, 'Suburb is required'),
    state: z.string().min(1, 'State is required'),
    postcode: z.string().min(4, 'Postcode is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

// ─── Component ───────────────────────────────────────────────────────────────

export default function RegisterPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [emailStatus, setEmailStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [portalLogin, setPortalLogin] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const handleEmailBlur = async (email: string) => {
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailStatus('idle');
      return;
    }
    setEmailStatus('checking');
    try {
      const { available } = await checkEmailApi(trimmed);
      setEmailStatus(available ? 'available' : 'taken');
      setPortalLogin(available ? trimmed.split('@')[0].replace(/\./g, '_').toLowerCase() : '');
    } catch {
      setEmailStatus('idle');
    }
  };

  const onSubmit = async (values: RegisterFormValues) => {
    setApiError(null);
    setIsLoading(true);
    try {
      await registerApi({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone,
        address: values.address || undefined,
        suburb: values.suburb,
        state: values.state,
        postcode: values.postcode,
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      setSuccess(true);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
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
          style={{ height: 60, width: 'auto', objectFit: 'contain', display: 'block', maxWidth: 200 }}
        />
      </Link>

      <div style={styles.card}>
        {success ? (
          /* ── Success screen ── */
          <div style={{ textAlign: 'center' }}>
            <div style={styles.successIcon}>✓</div>
            <h1 style={styles.heading}>Application received!</h1>
            <p style={{ ...styles.subheading, marginBottom: '8px' }}>
              Thanks for signing up. Our team will call you shortly to verify your identity.
            </p>
            <p style={{ ...styles.subheading, marginBottom: '28px' }}>
              Once verified, your account will be activated and you'll be able to sign in.
            </p>
            <Link to="/" style={styles.submitBtn as React.CSSProperties}>
              Back to home
            </Link>
          </div>
        ) : (
          <>
            {/* ── Heading ── */}
            <h1 style={styles.heading}>Create your account</h1>
            <p style={styles.subheading}>
              Join GoEmu to manage your EmuTel services online.
            </p>

            {/* ── API error ── */}
            {apiError && (
              <div style={styles.errorBanner} role="alert">
                {apiError}
              </div>
            )}

            {/* ── Form ── */}
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              {/* First Name + Last Name */}
              <div style={styles.row}>
                <div style={{ ...styles.field, flex: 1 }}>
                  <label htmlFor="firstName" style={styles.label}>
                    First name
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    autoComplete="given-name"
                    placeholder="Jane"
                    style={{
                      ...styles.input,
                      borderColor: errors.firstName ? colors.ochre : colors.sandDark,
                    }}
                    {...register('firstName')}
                  />
                  {errors.firstName && (
                    <span style={styles.fieldError}>{errors.firstName.message}</span>
                  )}
                </div>

                <div style={{ ...styles.field, flex: 1 }}>
                  <label htmlFor="lastName" style={styles.label}>
                    Last name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    autoComplete="family-name"
                    placeholder="Smith"
                    style={{
                      ...styles.input,
                      borderColor: errors.lastName ? colors.ochre : colors.sandDark,
                    }}
                    {...register('lastName')}
                  />
                  {errors.lastName && (
                    <span style={styles.fieldError}>{errors.lastName.message}</span>
                  )}
                </div>
              </div>

              {/* Email */}
              <div style={styles.field}>
                <label htmlFor="email" style={styles.label}>
                  Email address
                </label>
                {(() => {
                  const emailReg = register('email');
                  return (
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      style={{
                        ...styles.input,
                        borderColor:
                          errors.email || emailStatus === 'taken'
                            ? colors.ochre
                            : emailStatus === 'available'
                            ? colors.eucalyptus
                            : colors.sandDark,
                      }}
                      name={emailReg.name}
                      onChange={emailReg.onChange}
                      ref={emailReg.ref}
                      onBlur={async (e) => {
                        await emailReg.onBlur(e);
                        await handleEmailBlur(e.target.value);
                      }}
                    />
                  );
                })()}
                {emailStatus === 'checking' && (
                  <span style={styles.emailHint}>Checking availability…</span>
                )}
                {emailStatus === 'available' && !errors.email && (
                  <span style={{ ...styles.emailHint, color: colors.eucalyptus }}>
                    ✓ Email is available
                  </span>
                )}
                {emailStatus === 'taken' && !errors.email && (
                  <span style={styles.emailHint}>
                    An account with this email already exists.{' '}
                    <Link to="/login" style={{ color: colors.ochre, fontWeight: 600 }}>
                      Sign in instead
                    </Link>
                  </span>
                )}
                {errors.email && <span style={styles.fieldError}>{errors.email.message}</span>}
              </div>

              {/* Portal login — shown after email verified as available */}
              {emailStatus === 'available' && portalLogin && (
                <div style={styles.field}>
                  <label style={styles.label}>
                    Portal login{' '}
                    <span style={{ fontWeight: 400, color: colors.slate }}>(your username)</span>
                  </label>
                  <div
                    style={{
                      ...styles.input,
                      backgroundColor: colors.sand,
                      color: colors.charcoal,
                      fontFamily: 'monospace',
                      letterSpacing: '0.4px',
                      cursor: 'default',
                      userSelect: 'all',
                    } as React.CSSProperties}
                  >
                    {portalLogin}
                  </div>
                  <span style={styles.emailHint}>
                    This is the username you'll use to sign in to the portal.
                  </span>
                </div>
              )}

              {/* Phone */}
              <div style={styles.field}>
                <label htmlFor="phone" style={styles.label}>Phone number</label>
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="04XX XXX XXX"
                  style={{
                    ...styles.input,
                    borderColor: errors.phone ? colors.ochre : colors.sandDark,
                  }}
                  {...register('phone')}
                />
                {errors.phone && <span style={styles.fieldError}>{errors.phone.message}</span>}
              </div>

              {/* Street address */}
              <div style={styles.field}>
                <label htmlFor="address" style={styles.label}>
                  Street address{' '}
                  <span style={{ fontWeight: 400, color: colors.slate }}>(optional)</span>
                </label>
                <input
                  id="address"
                  type="text"
                  autoComplete="street-address"
                  placeholder="123 Example St"
                  style={{ ...styles.input, borderColor: colors.sandDark }}
                  {...register('address')}
                />
              </div>

              {/* Suburb + State + Postcode */}
              <div style={{ display: 'flex', gap: '10px' }}>
                <div style={{ ...styles.field, flex: 2 }}>
                  <label htmlFor="suburb" style={styles.label}>Suburb</label>
                  <input
                    id="suburb"
                    type="text"
                    autoComplete="address-level2"
                    placeholder="Melbourne"
                    style={{ ...styles.input, borderColor: errors.suburb ? colors.ochre : colors.sandDark }}
                    {...register('suburb')}
                  />
                  {errors.suburb && <span style={styles.fieldError}>{errors.suburb.message}</span>}
                </div>
                <div style={{ ...styles.field, flex: 1 }}>
                  <label htmlFor="state" style={styles.label}>State</label>
                  <input
                    id="state"
                    type="text"
                    autoComplete="address-level1"
                    placeholder="VIC"
                    style={{ ...styles.input, borderColor: errors.state ? colors.ochre : colors.sandDark }}
                    {...register('state')}
                  />
                  {errors.state && <span style={styles.fieldError}>{errors.state.message}</span>}
                </div>
                <div style={{ ...styles.field, flex: 1 }}>
                  <label htmlFor="postcode" style={styles.label}>Postcode</label>
                  <input
                    id="postcode"
                    type="text"
                    autoComplete="postal-code"
                    placeholder="3000"
                    style={{ ...styles.input, borderColor: errors.postcode ? colors.ochre : colors.sandDark }}
                    {...register('postcode')}
                  />
                  {errors.postcode && <span style={styles.fieldError}>{errors.postcode.message}</span>}
                </div>
              </div>

              {/* Password */}
              <div style={styles.field}>
                <label htmlFor="password" style={styles.label}>
                  Password
                </label>
                <div style={styles.passwordWrapper}>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Min. 8 chars, 1 uppercase, 1 number"
                    style={{
                      ...styles.input,
                      ...styles.passwordInput,
                      borderColor: errors.password ? colors.ochre : colors.sandDark,
                    }}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    style={styles.showHideBtn}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {errors.password && (
                  <span style={styles.fieldError}>{errors.password.message}</span>
                )}
              </div>

              {/* Confirm Password */}
              <div style={styles.field}>
                <label htmlFor="confirmPassword" style={styles.label}>
                  Confirm password
                </label>
                <div style={styles.passwordWrapper}>
                  <input
                    id="confirmPassword"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    style={{
                      ...styles.input,
                      ...styles.passwordInput,
                      borderColor: errors.confirmPassword ? colors.ochre : colors.sandDark,
                    }}
                    {...register('confirmPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    style={styles.showHideBtn}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  >
                    {showConfirm ? 'Hide' : 'Show'}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <span style={styles.fieldError}>{errors.confirmPassword.message}</span>
                )}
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
                {isLoading ? 'Creating account…' : 'Create account'}
              </button>
            </form>

            {/* ── Footer ── */}
            <p style={styles.footerText}>
              Already have an account?{' '}
              <Link to="/login" style={styles.footerLink}>
                Sign in
              </Link>
            </p>
          </>
        )}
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
    maxWidth: '480px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
  },
  successIcon: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    backgroundColor: colors.successBg,
    color: colors.eucalyptus,
    fontSize: '28px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 20px',
    fontWeight: 700,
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
  row: {
    display: 'flex',
    gap: '12px',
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
    boxSizing: 'border-box',
    width: '100%',
  },
  passwordWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  passwordInput: {
    paddingRight: '64px',
  },
  showHideBtn: {
    position: 'absolute',
    right: '14px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 600,
    color: colors.ochre,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    padding: 0,
  },
  fieldError: {
    fontSize: '13px',
    color: colors.ochre,
    marginTop: '6px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  emailHint: {
    fontSize: '12px',
    color: colors.slate,
    marginTop: '5px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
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
    transition: 'background-color 0.15s ease',
    textAlign: 'center',
    textDecoration: 'none',
    cursor: 'pointer',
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

import React, { useEffect, useState } from 'react';
import type { ReactNode, CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { colors } from '../constants/colors';
import { getProfileApi, updateProfileApi } from '../api/profile';
import type { ProfileCustomer } from '../api/profile';

// ─── Validation schema ────────────────────────────────────────────────────────

const schema = z.object({
  name:    z.string().min(1, 'Full name is required'),
  email:   z.string().email('Enter a valid email address'),
  phone:   z.string().optional(),
  street:  z.string().optional(),
  city:    z.string().optional(),
  zipCode: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

// ─── Component ────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const navigate = useNavigate();
  const { logout } = useAuthStore();
  const [profile, setProfile] = useState<ProfileCustomer | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  // ── Fetch profile on mount ──────────────────────────────────────────────────
  useEffect(() => {
    getProfileApi()
      .then(({ customer }) => {
        setProfile(customer);
        reset({
          name:    customer.name,
          email:   customer.email,
          phone:   customer.phone,
          street:  customer.street,
          city:    customer.city,
          zipCode: customer.zipCode,
        });
      })
      .catch((err: Error) => setLoadError(err.message));
  }, [reset]);

  // ── Form submit ─────────────────────────────────────────────────────────────
  const onSubmit = async (values: FormValues) => {
    setSaveStatus('saving');
    setSaveError(null);
    try {
      const { customer } = await updateProfileApi(values);
      setProfile(customer);
      reset(values);
      setIsEditing(false);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (err: unknown) {
      setSaveStatus('error');
      setSaveError(err instanceof Error ? err.message : 'Failed to save changes');
    }
  };

  const handleLogout = async () => {
    if (!window.confirm('Sign out of your account?')) return;
    await logout();
    navigate('/login', { replace: true });
  };

  const handleCancel = () => {
    if (profile) {
      reset({
        name:    profile.name,
        email:   profile.email,
        phone:   profile.phone,
        street:  profile.street,
        city:    profile.city,
        zipCode: profile.zipCode,
      });
    }
    setIsEditing(false);
    setSaveStatus('idle');
    setSaveError(null);
  };

  // ── Loading / error states ──────────────────────────────────────────────────
  if (loadError) {
    return (
      <div style={styles.page}>
        <PageHeader onLogout={handleLogout} />
        <main style={styles.main}>
          <div style={{ ...styles.card, textAlign: 'center', padding: '48px' }}>
            <p style={{ color: colors.slate, fontFamily: "'DM Sans', sans-serif" }}>
              Could not load profile: {loadError}
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (!profile) {
    return (
      <div style={styles.page}>
        <PageHeader onLogout={handleLogout} />
        <main style={styles.main}>
          <div style={{ ...styles.card, textAlign: 'center', padding: '48px' }}>
            <p style={{ color: colors.slate, fontFamily: "'DM Sans', sans-serif" }}>
              Loading profile…
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <PageHeader onLogout={handleLogout} />

      <main style={styles.main}>
        {/* Success banner */}
        {saveStatus === 'success' && (
          <div style={styles.successBanner}>
            ✓ Profile updated successfully
          </div>
        )}

        {/* Error banner */}
        {saveStatus === 'error' && saveError && (
          <div style={styles.errorBanner}>
            {saveError}
          </div>
        )}

        <div style={styles.card}>
          {/* Card header */}
          <div style={styles.cardHeader}>
            <div>
              <h2 style={styles.cardTitle}>Account Details</h2>
              <p style={styles.cardSubtitle}>
                {isEditing ? 'Edit your details below' : `Login: ${profile.login}`}
              </p>
            </div>
            {!isEditing && (
              <HoverButton
                baseStyle={styles.editBtn}
                hoverStyle={{ backgroundColor: colors.ochre, color: colors.white }}
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </HoverButton>
            )}
          </div>

          <div style={styles.divider} />

          {isEditing ? (
            /* ── Edit mode ── */
            <form onSubmit={handleSubmit(onSubmit)}>
              <div style={styles.fieldGrid}>
                <Field label="Full Name" error={errors.name?.message}>
                  <input {...register('name')} style={styles.input} placeholder="Jane Smith" />
                </Field>

                <Field label="Email Address" error={errors.email?.message}>
                  <input {...register('email')} style={styles.input} placeholder="jane@example.com" type="email" />
                </Field>

                <Field label="Phone" error={errors.phone?.message}>
                  <input {...register('phone')} style={styles.input} placeholder="+61 4xx xxx xxx" />
                </Field>

                <Field label="Street Address" error={errors.street?.message}>
                  <input {...register('street')} style={styles.input} placeholder="123 Example St" />
                </Field>

                <Field label="City / Suburb" error={errors.city?.message}>
                  <input {...register('city')} style={styles.input} placeholder="Sydney" />
                </Field>

                <Field label="Postcode" error={errors.zipCode?.message}>
                  <input {...register('zipCode')} style={styles.input} placeholder="2000" />
                </Field>
              </div>

              <div style={styles.formActions}>
                <HoverButton
                  type="submit"
                  disabled={saveStatus === 'saving'}
                  baseStyle={{
                    ...styles.saveBtn,
                    opacity: saveStatus === 'saving' ? 0.7 : 1,
                    cursor: saveStatus === 'saving' ? 'not-allowed' : 'pointer',
                  }}
                  hoverStyle={{ backgroundColor: saveStatus === 'saving' ? colors.ochre : '#B05A28' }}
                >
                  {saveStatus === 'saving' ? 'Saving…' : 'Save Changes'}
                </HoverButton>
                <HoverButton
                  type="button"
                  baseStyle={styles.cancelBtn}
                  hoverStyle={{ backgroundColor: colors.sandDark }}
                  onClick={handleCancel}
                >
                  Cancel
                </HoverButton>
              </div>
            </form>
          ) : (
            /* ── Read mode ── */
            <div style={styles.fieldGrid}>
              <ReadField label="Full Name"      value={profile.name} />
              <ReadField label="Email Address"  value={profile.email} />
              <ReadField label="Phone"          value={profile.phone || '—'} />
              <ReadField label="Street Address" value={profile.street || '—'} />
              <ReadField label="City / Suburb"  value={profile.city || '—'} />
              <ReadField label="Postcode"       value={profile.zipCode || '—'} />
            </div>
          )}
        </div>

        {/* Back link */}
        <div style={{ marginTop: '24px' }}>
          <BackLink to="/dashboard">← Back to Dashboard</BackLink>
        </div>
      </main>
    </div>
  );
}

// ─── Hover button helper ──────────────────────────────────────────────────────

function HoverButton({
  baseStyle,
  hoverStyle,
  children,
  ...props
}: { baseStyle?: CSSProperties; hoverStyle?: CSSProperties } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      {...props}
      onMouseEnter={(e) => { setHovered(true); props.onMouseEnter?.(e); }}
      onMouseLeave={(e) => { setHovered(false); props.onMouseLeave?.(e); }}
      style={{ ...baseStyle, ...(hovered ? hoverStyle : {}), transition: 'background-color 0.15s ease' }}
    >
      {children}
    </button>
  );
}

function BackLink({ to, children }: { to: string; children: React.ReactNode }) {
  const [hovered, setHovered] = useState(false);
  return (
    <Link
      to={to}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        fontFamily: "'DM Sans', sans-serif",
        fontSize: '14px',
        color: colors.ochre,
        textDecoration: hovered ? 'underline' : 'none',
        fontWeight: 500,
      }}
    >
      {children}
    </Link>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function PageHeader({ onLogout }: { onLogout: () => void }) {
  const [hovered, setHovered] = useState(false);
  return (
    <header style={styles.header}>
      <span style={styles.headerLogo}>GoEmu</span>
      <button
        onClick={onLogout}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          ...styles.signOutBtn,
          backgroundColor: hovered ? 'rgba(220,38,38,0.08)' : 'transparent',
        }}
      >
        Sign out
      </button>
    </header>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <label style={styles.label}>{label}</label>
      {children}
      {error && (
        <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '12px', color: '#DC2626' }}>
          {error}
        </span>
      )}
    </div>
  );
}

function ReadField({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <span style={styles.label}>{label}</span>
      <span style={styles.readValue}>{value}</span>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: colors.sand,
    fontFamily: "'DM Sans', sans-serif",
  },
  header: {
    position: 'sticky',
    top: 0,
    height: '60px',
    backgroundColor: 'rgba(255,255,255,0.95)',
    backdropFilter: 'blur(8px)',
    borderBottom: `1px solid ${colors.sandDark}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 32px',
    zIndex: 100,
  },
  headerLogo: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '22px',
    fontWeight: 700,
    color: colors.charcoal,
    letterSpacing: '-0.5px',
  },
  main: {
    maxWidth: '680px',
    margin: '0 auto',
    padding: '48px 24px',
  },
  successBanner: {
    backgroundColor: '#DCFCE7',
    border: '1px solid #86EFAC',
    color: '#15803D',
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 500,
    padding: '12px 16px',
    borderRadius: '10px',
    marginBottom: '20px',
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    border: '1px solid #FCA5A5',
    color: '#DC2626',
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 500,
    padding: '12px 16px',
    borderRadius: '10px',
    marginBottom: '20px',
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: '16px',
    padding: '36px 40px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: '20px',
  },
  cardTitle: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '22px',
    fontWeight: 700,
    color: colors.charcoal,
    margin: '0 0 4px 0',
  },
  cardSubtitle: {
    fontSize: '13px',
    color: colors.slate,
    margin: 0,
  },
  divider: {
    borderTop: `1px solid ${colors.sandDark}`,
    marginBottom: '28px',
  },
  fieldGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px 28px',
  },
  label: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '12px',
    fontWeight: 600,
    color: colors.slate,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
  },
  readValue: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '15px',
    color: colors.charcoal,
    fontWeight: 400,
  },
  input: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    color: colors.charcoal,
    backgroundColor: colors.white,
    border: `1.5px solid ${colors.sandDark}`,
    borderRadius: '8px',
    padding: '10px 12px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box' as const,
  },
  formActions: {
    display: 'flex',
    gap: '12px',
    marginTop: '28px',
  },
  saveBtn: {
    backgroundColor: colors.ochre,
    color: colors.white,
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 700,
    border: 'none',
    borderRadius: '8px',
    padding: '11px 24px',
    cursor: 'pointer',
  },
  cancelBtn: {
    backgroundColor: 'transparent',
    color: colors.slate,
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 500,
    border: `1.5px solid ${colors.sandDark}`,
    borderRadius: '8px',
    padding: '11px 20px',
    cursor: 'pointer',
  },
  signOutBtn: {
    border: '1.5px solid #DC2626',
    borderRadius: '8px',
    padding: '8px 16px',
    fontSize: '14px',
    fontWeight: 600,
    color: '#DC2626',
    cursor: 'pointer',
    fontFamily: "'DM Sans', sans-serif",
    transition: 'background-color 0.15s ease',
  },
  editBtn: {
    backgroundColor: 'transparent',
    color: colors.ochre,
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '13px',
    fontWeight: 600,
    border: `1.5px solid ${colors.ochre}`,
    borderRadius: '8px',
    padding: '8px 16px',
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  },
};

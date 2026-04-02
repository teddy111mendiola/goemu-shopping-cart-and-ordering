import React, { useState, useEffect } from 'react';
import type { CSSProperties } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { useAuthStore } from '../stores/authStore';
import { getPaymentMethodApi, setPaymentMethodApi } from '../api/payments';
import type { PaymentMethodResponse } from '../api/payments';
import { colors } from '../constants/colors';

// ─── Stripe init ─────────────────────────────────────────────────────────────

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string);

// ─── Payment Setup Section ────────────────────────────────────────────────────

function CardForm({
  onSaved,
  onCancel,
}: {
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    const card = elements.getElement(CardElement);
    if (!card) return;

    setLoading(true);
    setError(null);

    try {
      const { paymentMethod, error: pmError } = await stripe.createPaymentMethod({
        type: 'card',
        card,
      });

      if (pmError) {
        setError(pmError.message ?? 'Card error. Please try again.');
        setLoading(false);
        return;
      }
      if (!paymentMethod) {
        setError('Card tokenisation failed. Please try again.');
        setLoading(false);
        return;
      }

      await setPaymentMethodApi({ paymentMethodId: paymentMethod.id });
      onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save card. Please try again.');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div style={{
          backgroundColor: colors.errorBg,
          border: `1px solid ${colors.ochre}`,
          borderRadius: '8px',
          padding: '10px 14px',
          marginBottom: '14px',
          fontSize: '13px',
          color: colors.ochre,
          fontFamily: "'DM Sans', sans-serif",
        }}>
          {error}
        </div>
      )}
      <div style={{
        padding: '14px 16px',
        border: `2px solid ${colors.sandDark}`,
        borderRadius: '8px',
        background: colors.white,
        marginBottom: '14px',
      }}>
        <CardElement
          options={{
            style: {
              base: {
                fontSize: '15px',
                color: colors.charcoal,
                fontFamily: "'DM Sans', system-ui, sans-serif",
                '::placeholder': { color: '#9CA3AF' },
              },
              invalid: { color: colors.ochre },
            },
          }}
        />
      </div>
      <p style={{ fontSize: '12px', color: colors.slate, margin: '0 0 14px', fontFamily: "'DM Sans', sans-serif" }}>
        Test card: 4242 4242 4242 4242 · any future date · any CVC
      </p>
      <div style={{ display: 'flex', gap: '10px' }}>
        <button
          type="submit"
          disabled={loading || !stripe}
          style={{
            flex: 1,
            padding: '11px',
            backgroundColor: colors.ochre,
            color: colors.white,
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 700,
            fontFamily: "'DM Sans', sans-serif",
            cursor: loading || !stripe ? 'not-allowed' : 'pointer',
            opacity: loading || !stripe ? 0.7 : 1,
          }}
        >
          {loading ? 'Saving…' : 'Save Card'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            style={{
              padding: '11px 18px',
              background: 'none',
              border: `1.5px solid ${colors.sandDark}`,
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 600,
              color: colors.slate,
              fontFamily: "'DM Sans', sans-serif",
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function PaymentSetup() {
  const [method, setMethod] = useState<PaymentMethodResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saved, setSaved] = useState(false);
  const [cardBtnHovered, setCardBtnHovered] = useState(false);

  useEffect(() => {
    getPaymentMethodApi()
      .then(setMethod)
      .catch(() => setMethod({ success: false, hasMethod: false }))
      .finally(() => setLoading(false));
  }, []);

  const handleSaved = async () => {
    setSaved(true);
    setShowForm(false);
    const updated = await getPaymentMethodApi().catch(() => null);
    if (updated) setMethod(updated);
    setTimeout(() => setSaved(false), 3000);
  };

  const brandLabel = (brand: string) =>
    ({ visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover' }[brand] ?? brand.charAt(0).toUpperCase() + brand.slice(1));

  return (
    <div style={{ ...styles.quickCard, gridColumn: '1 / -1' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div>
          <h3 style={styles.quickTitle}>💳 Payment Method</h3>
          <p style={{ ...styles.quickDesc, margin: 0 }}>
            {loading ? 'Loading…' : method?.hasMethod ? 'Your default card on file.' : 'No payment card on file yet.'}
          </p>
        </div>
        {!loading && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            onMouseEnter={() => setCardBtnHovered(true)}
            onMouseLeave={() => setCardBtnHovered(false)}
            style={{
              backgroundColor: cardBtnHovered ? '#B05A28' : colors.ochre,
              border: 'none',
              borderRadius: '8px',
              padding: '8px 16px',
              fontSize: '13px',
              fontWeight: 600,
              color: colors.white,
              fontFamily: "'DM Sans', sans-serif",
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'background-color 0.15s ease',
            }}
          >
            {method?.hasMethod ? 'Update card' : 'Add card'}
          </button>
        )}
      </div>

      {/* Current card summary */}
      {!loading && method?.hasMethod && method.card && !showForm && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 16px',
          background: colors.sand,
          borderRadius: '10px',
          fontFamily: "'DM Sans', sans-serif",
        }}>
          <span style={{ fontSize: '22px' }}>💳</span>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: colors.charcoal }}>
              {brandLabel(method.card.brand)} •••• {method.card.last4}
            </div>
            <div style={{ fontSize: '12px', color: colors.slate, marginTop: '2px' }}>
              Expires {String(method.card.expMonth).padStart(2, '0')}/{String(method.card.expYear).slice(-2)}
            </div>
          </div>
        </div>
      )}

      {/* Success banner */}
      {saved && (
        <div style={{
          backgroundColor: colors.successBg,
          border: `1px solid ${colors.successGreen}`,
          borderRadius: '8px',
          padding: '10px 14px',
          marginBottom: '14px',
          fontSize: '13px',
          color: colors.successGreen,
          fontFamily: "'DM Sans', sans-serif",
        }}>
          Card saved successfully.
        </div>
      )}

      {/* Card entry form */}
      {showForm && (
        <div style={{ marginTop: '16px' }}>
          <Elements stripe={stripePromise}>
            <CardForm
              onSaved={handleSaved}
              onCancel={method?.hasMethod ? () => setShowForm(false) : undefined}
            />
          </Elements>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const navigate = useNavigate();
  const { customer, logout } = useAuthStore();

  const handleLogout = async () => {
    if (!window.confirm('Sign out of your account?')) return;
    await logout();
    navigate('/login', { replace: true });
  };

  const firstName = customer?.name?.split(' ')[0] ?? 'there';

  return (
    <div style={styles.page}>
      <style>{`
        .dashboard-card-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }
        @media (max-width: 768px) {
          .dashboard-card-row { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 480px) {
          .dashboard-card-row { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* ── Nav bar ── */}
      <PageHeader onLogout={handleLogout} />

      {/* ── Main content ── */}
      <main style={styles.main}>

        <div style={styles.welcomeCard}>
          {/* Top row: name + status badge */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', marginBottom: '4px', flexWrap: 'wrap' as const }}>
            <p style={styles.greeting}>Welcome back,</p>
            <span style={{
              display: 'inline-block',
              padding: '3px 10px',
              borderRadius: '20px',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.4px',
              textTransform: 'uppercase' as const,
              background: '#DCFCE7',
              color: '#15803D',
              border: '1px solid #86EFAC',
              flexShrink: 0,
            }}>
              Active
            </span>
          </div>
          <h1 style={styles.name}>{firstName}</h1>

          {customer && (
            <div style={styles.profileGrid}>
              <ProfileRow label="Email" value={customer.email} />
              <ProfileRow label="Username" value={customer.login} />
              {customer.phone && <ProfileRow label="Phone" value={customer.phone} />}
              {customer.city && <ProfileRow label="City" value={customer.city} />}
            </div>
          )}
        </div>

        {/* ── Quick links ── */}
        <div className="dashboard-card-row" style={styles.cardRow}>
          <Link to="/profile" style={{ textDecoration: 'none' }}>
            <QuickCard
              emoji="👤"
              title="My Profile"
              description="View and edit your contact and address details."
            />
          </Link>
          <QuickCard
            emoji="📡"
            title="My Services"
            description="View your active NBN, mobile, and CloudTalk services."
          />
          <Link to="/orders" style={{ textDecoration: 'none' }}>
            <QuickCard
              emoji="📋"
              title="Orders"
              description="Track your pending and completed orders."
            />
          </Link>
        </div>

        {/* Payment setup — full width row below */}
        <div style={{ marginTop: '16px' }}>
          <PaymentSetup />
        </div>
      </main>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function PageHeader({ onLogout }: { onLogout: () => void }) {
  const [hovered, setHovered] = useState(false);
  return (
    <header style={styles.nav}>
      <Link to="/">
        <img
          src="/logo-light.png"
          alt="GoEmu"
          style={{ height: 40, width: 'auto', objectFit: 'contain', display: 'block' }}
        />
      </Link>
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

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.profileRow}>
      <span style={styles.profileLabel}>{label}</span>
      <span style={styles.profileValue}>{value}</span>
    </div>
  );
}

function QuickCard({
  emoji,
  title,
  description,
}: {
  emoji: string;
  title: string;
  description: string;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        ...styles.quickCard,
        boxShadow: hovered ? '0 4px 20px rgba(0,0,0,0.10)' : '0 2px 12px rgba(0,0,0,0.05)',
        transform: hovered ? 'translateY(-2px)' : 'none',
        transition: 'box-shadow 0.15s ease, transform 0.15s ease',
        cursor: 'pointer',
      }}
    >
      <span style={styles.quickEmoji}>{emoji}</span>
      <h3 style={styles.quickTitle}>{title}</h3>
      <p style={styles.quickDesc}>{description}</p>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: colors.sand,
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  nav: {
    position: 'sticky',
    top: 0,
    backgroundColor: 'rgba(255,255,255,0.95)',
    backdropFilter: 'blur(8px)',
    borderBottom: `1px solid ${colors.sandDark}`,
    padding: '0 32px',
    height: '60px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 100,
  },
  signOutBtn: {
    border: '1.5px solid #DC2626',
    borderRadius: '8px',
    padding: '8px 16px',
    fontSize: '14px',
    fontWeight: 600,
    color: '#DC2626',
    cursor: 'pointer',
    fontFamily: "'DM Sans', system-ui, sans-serif",
    transition: 'background-color 0.15s ease',
  },
  main: {
    maxWidth: '900px',
    margin: '0 auto',
    padding: '48px 24px',
  },
  welcomeCard: {
    backgroundColor: colors.white,
    borderRadius: '16px',
    padding: '36px 40px',
    marginBottom: '24px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
  },
  greeting: {
    fontSize: '15px',
    color: colors.slate,
    margin: '0 0 4px 0',
  },
  name: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '36px',
    fontWeight: 600,
    color: colors.charcoal,
    margin: '0 0 28px 0',
    letterSpacing: '-0.5px',
  },
  profileGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    borderTop: `1px solid ${colors.sandDark}`,
    paddingTop: '24px',
  },
  profileRow: {
    display: 'flex',
    gap: '16px',
  },
  profileLabel: {
    fontSize: '13px',
    fontWeight: 600,
    color: colors.slate,
    minWidth: '80px',
  },
  profileValue: {
    fontSize: '14px',
    color: colors.charcoal,
  },
  cardRow: {
    gap: '16px',
  },
  quickCard: {
    backgroundColor: colors.white,
    borderRadius: '16px',
    padding: '28px 24px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
  },
  quickEmoji: {
    fontSize: '28px',
    display: 'block',
    marginBottom: '12px',
  },
  quickTitle: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '18px',
    fontWeight: 600,
    color: colors.charcoal,
    margin: '0 0 8px 0',
  },
  quickDesc: {
    fontSize: '14px',
    color: colors.slate,
    margin: 0,
    lineHeight: 1.5,
  },
};

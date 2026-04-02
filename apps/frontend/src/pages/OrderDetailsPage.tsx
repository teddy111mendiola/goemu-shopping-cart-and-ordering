import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { getOrderApi, cancelOrderApi } from '../api/orders';
import { colors } from '../constants/colors';
import type { Order, OrderStatus, ProductType } from '../types/orders';

// ─── Workflow definitions ─────────────────────────────────────────────────────

const NBN_STEPS: OrderStatus[] = [
  'SUBMITTED', 'QUALIFYING', 'QUALIFIED', 'APPOINTMENT_REQUIRED',
  'APPOINTMENT_SCHEDULED', 'TECH_VISIT_COMPLETE', 'PENDING_ACTIVATION',
  'ACTIVATED', 'COMPLETE',
];

const SIMPLE_STEPS: OrderStatus[] = [
  'SUBMITTED', 'PROVISIONING', 'COMPLETE',
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  SUBMITTED:             'Order Submitted',
  QUALIFYING:            'Qualifying Address',
  QUALIFIED:             'Address Qualified',
  QUALIFICATION_FAILED:  'Qualification Failed',
  APPOINTMENT_REQUIRED:  'Appointment Required',
  APPOINTMENT_SCHEDULED: 'Appointment Scheduled',
  TECH_VISIT_COMPLETE:   'Tech Visit Complete',
  PENDING_ACTIVATION:    'Pending Activation',
  PROVISIONING:          'Provisioning Service',
  ACTIVATED:             'Service Activated',
  COMPLETE:              'Order Complete',
  CANCELLED:             'Order Cancelled',
  FAILED:                'Order Failed',
  EXCEPTION:             'Exception Raised',
};

type StepState = 'completed' | 'active' | 'pending' | 'failed' | 'warning';

interface TimelineEntry {
  status: OrderStatus;
  state: StepState;
  isTerminal?: boolean;
}

function buildTimeline(order: Order): TimelineEntry[] {
  const steps = order.productType === 'NBN' ? NBN_STEPS : SIMPLE_STEPS;
  const idx = steps.indexOf(order.status);

  if (idx !== -1) {
    return steps.map((s, i): TimelineEntry => ({
      status: s,
      state: i < idx ? 'completed' : i === idx ? 'active' : 'pending',
    }));
  }

  // Terminal/exception state — show workflow steps + terminal node
  const entries: TimelineEntry[] = steps.map((s): TimelineEntry => ({
    status: s,
    state: 'pending',
  }));

  // Mark steps that were definitely completed before terminal state
  if (order.status === 'CANCELLED') {
    const submittedIdx = steps.indexOf('SUBMITTED');
    if (submittedIdx !== -1) entries[submittedIdx].state = 'completed';
  } else if (order.status === 'QUALIFICATION_FAILED') {
    const qualIdx = steps.indexOf('QUALIFYING');
    if (qualIdx !== -1) {
      for (let i = 0; i <= qualIdx; i++) entries[i].state = 'completed';
    }
  }

  const terminalState: StepState =
    order.status === 'CANCELLED' || order.status === 'EXCEPTION' ? 'warning' : 'failed';

  entries.push({ status: order.status, state: terminalState, isTerminal: true });
  return entries;
}

// ─── Badge helpers ────────────────────────────────────────────────────────────

const STATUS_BADGE_MAP: Record<OrderStatus, { bg: string; color: string }> = {
  SUBMITTED:             { bg: '#FEF3EC', color: colors.ochre },
  QUALIFYING:            { bg: '#EFF6FF', color: '#1D4ED8' },
  QUALIFIED:             { bg: '#EFF6FF', color: '#1D4ED8' },
  QUALIFICATION_FAILED:  { bg: '#FEE2E2', color: '#DC2626' },
  APPOINTMENT_REQUIRED:  { bg: '#EFF6FF', color: '#1D4ED8' },
  APPOINTMENT_SCHEDULED: { bg: '#EFF6FF', color: '#1D4ED8' },
  TECH_VISIT_COMPLETE:   { bg: '#EFF6FF', color: '#1D4ED8' },
  PENDING_ACTIVATION:    { bg: '#EFF6FF', color: '#1D4ED8' },
  PROVISIONING:          { bg: '#EFF6FF', color: '#1D4ED8' },
  ACTIVATED:             { bg: '#F0FDF4', color: '#15803D' },
  COMPLETE:              { bg: '#DCFCE7', color: '#166534' },
  CANCELLED:             { bg: '#F3F4F6', color: '#6B7280' },
  FAILED:                { bg: '#FEE2E2', color: '#DC2626' },
  EXCEPTION:             { bg: '#FEF3EC', color: '#9A3412' },
};

const PRODUCT_TYPE_BADGE_MAP: Record<ProductType, { bg: string; color: string }> = {
  NBN:         { bg: '#EFF6FF', color: '#1E40AF' },
  MOBILE:      { bg: '#F5F3FF', color: '#6D28D9' },
  CLOUDTALK:   { bg: '#F0FDFA', color: '#0F766E' },
  IT_SERVICES: { bg: '#FEF3EC', color: '#9A3412' },
};

const BADGE_BASE: CSSProperties = {
  fontFamily: "'DM Sans', sans-serif",
  fontSize: '11px',
  fontWeight: 700,
  letterSpacing: '0.4px',
  padding: '3px 8px',
  borderRadius: '20px',
  textTransform: 'uppercase' as const,
  whiteSpace: 'nowrap' as const,
};

function statusBadgeStyle(status: OrderStatus): CSSProperties {
  const { bg, color } = STATUS_BADGE_MAP[status];
  return { ...BADGE_BASE, backgroundColor: bg, color };
}

function productTypeBadgeStyle(type: ProductType): CSSProperties {
  const { bg, color } = PRODUCT_TYPE_BADGE_MAP[type];
  return { ...BADGE_BASE, backgroundColor: bg, color };
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(amount);
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { logout } = useAuthStore();

  const [order, setOrder] = useState<Order | null>(null);
  const [allowedTransitions, setAllowedTransitions] = useState<OrderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getOrderApi(id)
      .then((res) => {
        setOrder(res.order);
        setAllowedTransitions(res.allowedTransitions ?? []);
      })
      .catch((err: Error) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (!order) return;
    if (!window.confirm(`Cancel order ${order.orderNumber}? This cannot be undone.`)) return;
    setCancelling(true);
    setCancelError(null);
    try {
      const res = await cancelOrderApi(order.id);
      setOrder(res.order);
      setAllowedTransitions([]);
    } catch (err: unknown) {
      setCancelError(err instanceof Error ? err.message : 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  const handleLogout = async () => {
    if (!window.confirm('Sign out of your account?')) return;
    await logout();
    navigate('/login', { replace: true });
  };

  const canCancel = order?.status === 'SUBMITTED' || (allowedTransitions ?? []).includes('CANCELLED');

  // ── Loading state ────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={styles.page}>
        <PageHeader onLogout={handleLogout} />
        <main style={styles.main}>
          <div style={{ ...styles.card, textAlign: 'center', padding: '48px' }}>
            <p style={{ color: colors.slate, fontFamily: "'DM Sans', sans-serif" }}>
              Loading order…
            </p>
          </div>
        </main>
      </div>
    );
  }

  // ── Error state ──────────────────────────────────────────────────────────────
  if (loadError || !order) {
    return (
      <div style={styles.page}>
        <PageHeader onLogout={handleLogout} />
        <main style={styles.main}>
          <Link to="/orders" style={styles.backLink}>← Back to Orders</Link>
          <div style={{ ...styles.card, textAlign: 'center', padding: '48px', marginTop: '24px' }}>
            <p style={{ color: colors.slate, fontFamily: "'DM Sans', sans-serif" }}>
              {loadError ?? 'Order not found.'}
            </p>
          </div>
        </main>
      </div>
    );
  }

  const timeline = useMemo(() => buildTimeline(order), [order]);

  return (
    <div style={styles.page}>
      <PageHeader onLogout={handleLogout} />

      <main style={styles.main}>
        {/* Back link */}
        <Link to="/orders" style={styles.backLink}>← Back to Orders</Link>

        {/* ── Order header ─────────────────────────────────────────────────── */}
        <div style={{ ...styles.card, marginTop: '24px', padding: '24px 28px' }}>
          <div style={styles.orderHeaderRow}>
            <div>
              <h1 style={styles.orderNumber}>{order.orderNumber}</h1>
              <div style={styles.badgeRow}>
                <span style={productTypeBadgeStyle(order.productType)}>
                  {order.productType.replace('_', ' ')}
                </span>
                <span style={statusBadgeStyle(order.status)}>
                  {STATUS_LABELS[order.status]}
                </span>
              </div>
            </div>
            <div style={styles.headerMeta}>
              <span style={styles.totalAmount}>{formatCurrency(order.total)}</span>
              <span style={styles.dateLabel}>Placed {formatDate(order.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* ── Cancel error ─────────────────────────────────────────────────── */}
        {cancelError && (
          <div style={{ ...styles.errorBanner, marginTop: '16px' }}>{cancelError}</div>
        )}

        {/* ── Order reference ───────────────────────────────────────────────── */}
        <div style={{ ...styles.card, marginTop: '16px', padding: '24px 28px' }}>
          <h2 style={styles.sectionTitle}>Order Details</h2>
          <div style={styles.refGrid}>
            <div style={styles.refItem}>
              <span style={styles.refLabel}>Order number</span>
              <span style={styles.refValue}>{order.orderNumber}</span>
            </div>
            <div style={styles.refItem}>
              <span style={styles.refLabel}>Service type</span>
              <span style={styles.refValue}>{order.productType.replace('_', ' ')}</span>
            </div>
            <div style={styles.refItem}>
              <span style={styles.refLabel}>Date placed</span>
              <span style={styles.refValue}>{formatDateTime(order.createdAt)}</span>
            </div>
            <div style={styles.refItem}>
              <span style={styles.refLabel}>Last updated</span>
              <span style={styles.refValue}>{formatDateTime(order.updatedAt)}</span>
            </div>
          </div>
        </div>

        {/* ── Status Timeline ───────────────────────────────────────────────── */}
        <div style={{ ...styles.card, marginTop: '16px', padding: '24px 28px' }}>
          <h2 style={styles.sectionTitle}>Order Status</h2>
          <div style={{ marginTop: '20px' }}>
            {timeline.map((entry, i) => (
              <TimelineStep
                key={`${entry.status}-${i}`}
                entry={entry}
                isLast={i === timeline.length - 1}
              />
            ))}
          </div>
        </div>

        {/* ── Items Ordered ─────────────────────────────────────────────────── */}
        <div style={{ ...styles.card, marginTop: '16px', padding: '24px 28px' }}>
          <h2 style={styles.sectionTitle}>Items Ordered</h2>
          <div style={styles.itemList}>
            {order.items.map((item, i) => (
              <div
                key={item.id}
                style={{
                  ...styles.itemRow,
                  borderBottom: i < order.items.length - 1 ? `1px solid ${colors.sandDark}` : 'none',
                }}
              >
                <div style={styles.itemInfo}>
                  <span style={styles.itemName}>{item.name}</span>
                  {item.description && (
                    <span style={styles.itemDesc}>{item.description}</span>
                  )}
                </div>
                <div style={styles.itemPriceCol}>
                  <span style={styles.itemQty}>× {item.quantity}</span>
                  <span style={styles.itemPrice}>{formatCurrency(item.price * item.quantity)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Pricing ──────────────────────────────────────────────────────── */}
        <div style={{ ...styles.card, marginTop: '16px', padding: '24px 28px' }}>
          <h2 style={styles.sectionTitle}>Pricing Breakdown</h2>
          <div style={styles.pricingList}>
            <div style={styles.pricingRow}>
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div style={styles.pricingRow}>
              <span>GST (10%)</span>
              <span>{formatCurrency(order.tax)}</span>
            </div>
            <div style={{ ...styles.pricingRow, ...styles.pricingTotal }}>
              <span>Total</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>

        {/* ── Notes ────────────────────────────────────────────────────────── */}
        {order.notes && (
          <div style={{ ...styles.card, marginTop: '16px', padding: '24px 28px' }}>
            <h2 style={styles.sectionTitle}>Notes</h2>
            <p style={styles.notesText}>{order.notes}</p>
          </div>
        )}

        {/* ── Actions ──────────────────────────────────────────────────────── */}
        <div style={styles.actionsRow}>
          {canCancel && (
            <button
              onClick={handleCancel}
              disabled={cancelling}
              style={{
                ...styles.cancelBtn,
                opacity: cancelling ? 0.6 : 1,
                cursor: cancelling ? 'not-allowed' : 'pointer',
              }}
            >
              {cancelling ? 'Cancelling…' : 'Cancel Order'}
            </button>
          )}
          <Link to="/contact" style={styles.supportBtn}>
            Contact Support
          </Link>
        </div>
      </main>
    </div>
  );
}

// ─── Timeline Step ────────────────────────────────────────────────────────────

function TimelineStep({ entry, isLast }: { entry: TimelineEntry; isLast: boolean }) {
  const icon = stepIcon(entry.state);
  const labelColor =
    entry.state === 'completed' ? colors.charcoal :
    entry.state === 'active'    ? colors.ochre :
    entry.state === 'failed'    ? '#DC2626' :
    entry.state === 'warning'   ? '#9A3412' :
    colors.slate;

  return (
    <div style={{ display: 'flex', gap: '14px' }}>
      {/* Icon column */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '24px', flexShrink: 0 }}>
        <div style={{
          width: '24px',
          height: '24px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: icon.bg,
          border: `2px solid ${icon.border}`,
          flexShrink: 0,
          fontSize: '11px',
          fontWeight: 800,
          color: icon.text,
        }}>
          {icon.symbol}
        </div>
        {!isLast && (
          <div style={{
            width: '2px',
            flex: 1,
            minHeight: '18px',
            backgroundColor: entry.state === 'completed' ? '#86EFAC' : colors.sandDark,
            marginTop: '3px',
          }} />
        )}
      </div>

      {/* Label column */}
      <div style={{ paddingBottom: isLast ? 0 : '14px', paddingTop: '3px' }}>
        <span style={{
          fontFamily: "'DM Sans', sans-serif",
          fontSize: '14px',
          fontWeight: entry.state === 'active' ? 700 : 500,
          color: labelColor,
          display: 'inline',
        }}>
          {STATUS_LABELS[entry.status]}
        </span>
        {entry.state === 'active' && (
          <span style={{
            marginLeft: '8px',
            fontSize: '10px',
            fontWeight: 700,
            backgroundColor: '#FEF3EC',
            color: colors.ochre,
            padding: '2px 7px',
            borderRadius: '20px',
            letterSpacing: '0.4px',
            verticalAlign: 'middle',
          }}>
            CURRENT
          </span>
        )}
      </div>
    </div>
  );
}

function stepIcon(state: StepState): { bg: string; border: string; text: string; symbol: string } {
  switch (state) {
    case 'completed': return { bg: '#DCFCE7', border: '#86EFAC', text: '#15803D', symbol: '✓' };
    case 'active':    return { bg: '#FEF3EC', border: colors.ochre, text: colors.ochre, symbol: '●' };
    case 'failed':    return { bg: '#FEE2E2', border: '#FCA5A5', text: '#DC2626', symbol: '✕' };
    case 'warning':   return { bg: '#FEF3EC', border: '#FDBA74', text: '#9A3412', symbol: '!' };
    default:          return { bg: colors.white, border: colors.sandDark, text: colors.slate, symbol: '' };
  }
}

// ─── Page Header ──────────────────────────────────────────────────────────────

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
  main: {
    maxWidth: '720px',
    margin: '0 auto',
    padding: '40px 24px 64px',
  },
  backLink: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    color: colors.ochre,
    textDecoration: 'none',
    display: 'inline-block',
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: '16px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
  },
  orderHeaderRow: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '16px',
    flexWrap: 'wrap' as const,
  },
  orderNumber: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '24px',
    fontWeight: 700,
    color: colors.charcoal,
    letterSpacing: '-0.5px',
    margin: '0 0 10px 0',
  },
  badgeRow: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap' as const,
  },
  headerMeta: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '6px',
  },
  totalAmount: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '22px',
    fontWeight: 600,
    color: colors.charcoal,
    whiteSpace: 'nowrap' as const,
  },
  dateLabel: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '13px',
    color: colors.slate,
  },
  sectionTitle: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '16px',
    fontWeight: 600,
    color: colors.charcoal,
    margin: '0',
    letterSpacing: '-0.2px',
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
  },
  refGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: '16px',
    marginTop: '16px',
  },
  refItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  refLabel: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '11px',
    fontWeight: 700,
    color: colors.slate,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
  },
  refValue: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 500,
    color: colors.charcoal,
  },
  itemList: {
    marginTop: '16px',
  },
  itemRow: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '16px',
    padding: '12px 0',
  },
  itemInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    flex: 1,
  },
  itemName: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 600,
    color: colors.charcoal,
  },
  itemDesc: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '13px',
    color: colors.slate,
  },
  itemPriceCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '3px',
    flexShrink: 0,
  },
  itemQty: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '12px',
    color: colors.slate,
  },
  itemPrice: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 600,
    color: colors.charcoal,
  },
  pricingList: {
    marginTop: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  pricingRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    color: colors.slate,
  },
  pricingTotal: {
    fontSize: '16px',
    fontWeight: 700,
    color: colors.charcoal,
    paddingTop: '12px',
    borderTop: `1.5px solid ${colors.sandDark}`,
    marginTop: '4px',
  },
  notesText: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    color: colors.slate,
    margin: '12px 0 0 0',
    lineHeight: 1.6,
  },
  actionsRow: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
    marginTop: '24px',
    flexWrap: 'wrap' as const,
  },
  cancelBtn: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 600,
    color: '#DC2626',
    backgroundColor: '#FEE2E2',
    border: '1.5px solid #FCA5A5',
    borderRadius: '10px',
    padding: '10px 20px',
  },
  supportBtn: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 600,
    color: colors.charcoal,
    backgroundColor: colors.white,
    border: `1.5px solid ${colors.sandDark}`,
    borderRadius: '10px',
    padding: '10px 20px',
    textDecoration: 'none',
    display: 'inline-block',
  },
};

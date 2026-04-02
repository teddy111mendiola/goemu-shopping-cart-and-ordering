import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { getOrdersApi, cancelOrderApi } from '../api/orders';
import { colors } from '../constants/colors';
import type { Order, OrderStatus, ProductType } from '../types/orders';

// ─── Constants ────────────────────────────────────────────────────────────────

const ALL_STATUSES: OrderStatus[] = [
  'SUBMITTED', 'QUALIFYING', 'QUALIFIED', 'QUALIFICATION_FAILED',
  'APPOINTMENT_REQUIRED', 'APPOINTMENT_SCHEDULED', 'TECH_VISIT_COMPLETE',
  'PENDING_ACTIVATION', 'PROVISIONING', 'ACTIVATED', 'COMPLETE',
  'CANCELLED', 'FAILED', 'EXCEPTION',
];

const ALL_PRODUCT_TYPES: ProductType[] = ['NBN', 'MOBILE', 'CLOUDTALK', 'IT_SERVICES'];

const CANCELLABLE_STATUSES: OrderStatus[] = ['SUBMITTED'];

// ─── Badge helpers ────────────────────────────────────────────────────────────

function statusBadgeStyle(status: OrderStatus): CSSProperties {
  const map: Record<OrderStatus, { bg: string; color: string }> = {
    SUBMITTED:              { bg: '#FEF3EC', color: colors.ochre },
    QUALIFYING:             { bg: '#EFF6FF', color: '#1D4ED8' },
    QUALIFIED:              { bg: '#EFF6FF', color: '#1D4ED8' },
    QUALIFICATION_FAILED:   { bg: '#FEE2E2', color: '#DC2626' },
    APPOINTMENT_REQUIRED:   { bg: '#EFF6FF', color: '#1D4ED8' },
    APPOINTMENT_SCHEDULED:  { bg: '#EFF6FF', color: '#1D4ED8' },
    TECH_VISIT_COMPLETE:    { bg: '#EFF6FF', color: '#1D4ED8' },
    PENDING_ACTIVATION:     { bg: '#EFF6FF', color: '#1D4ED8' },
    PROVISIONING:           { bg: '#EFF6FF', color: '#1D4ED8' },
    ACTIVATED:              { bg: '#F0FDF4', color: '#15803D' },
    COMPLETE:               { bg: '#DCFCE7', color: '#166534' },
    CANCELLED:              { bg: '#F3F4F6', color: '#6B7280' },
    FAILED:                 { bg: '#FEE2E2', color: '#DC2626' },
    EXCEPTION:              { bg: '#FEF3EC', color: '#9A3412' },
  };
  const { bg, color } = map[status];
  return {
    backgroundColor: bg,
    color,
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.4px',
    padding: '3px 8px',
    borderRadius: '20px',
    textTransform: 'uppercase' as const,
    whiteSpace: 'nowrap' as const,
  };
}

function productTypeBadgeStyle(type: ProductType): CSSProperties {
  const map: Record<ProductType, { bg: string; color: string }> = {
    NBN:         { bg: '#EFF6FF', color: '#1E40AF' },
    MOBILE:      { bg: '#F5F3FF', color: '#6D28D9' },
    CLOUDTALK:   { bg: '#F0FDFA', color: '#0F766E' },
    IT_SERVICES: { bg: '#FEF3EC', color: '#9A3412' },
  };
  const { bg, color } = map[type];
  return {
    backgroundColor: bg,
    color,
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.4px',
    padding: '3px 8px',
    borderRadius: '20px',
    textTransform: 'uppercase' as const,
    whiteSpace: 'nowrap' as const,
  };
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(amount);
}

function statusLabel(status: OrderStatus): string {
  return status.replace(/_/g, ' ');
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function OrdersPage() {
  const navigate = useNavigate();
  const { logout } = useAuthStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [productTypeFilter, setProductTypeFilter] = useState<ProductType | ''>('');

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = useState<string | null>(null);

  // ── Fetch orders ────────────────────────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    setLoadError(null);

    getOrdersApi({
      ...(statusFilter      && { status: statusFilter }),
      ...(productTypeFilter && { productType: productTypeFilter }),
      page,
      pageSize,
    })
      .then((res) => {
        setOrders(res.data);
        setTotal(res.total);
      })
      .catch((err: Error) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [page, statusFilter, productTypeFilter]);

  // ── Filter change resets to page 1 ──────────────────────────────────────────
  const handleStatusFilter = (value: string) => {
    setStatusFilter(value as OrderStatus | '');
    setPage(1);
  };

  const handleProductTypeFilter = (value: string) => {
    setProductTypeFilter(value as ProductType | '');
    setPage(1);
  };

  // ── Cancel order ────────────────────────────────────────────────────────────
  const handleCancel = async (orderId: string, orderNumber: string) => {
    setCancellingId(orderId);
    setCancelError(null);
    setCancelSuccess(null);

    try {
      await cancelOrderApi(orderId);
      setCancelSuccess(`Order ${orderNumber} has been cancelled.`);
      setTimeout(() => setCancelSuccess(null), 4000);

      // Refresh the list
      const res = await getOrdersApi({
        ...(statusFilter      && { status: statusFilter }),
        ...(productTypeFilter && { productType: productTypeFilter }),
        page,
        pageSize,
      });
      setOrders(res.data);
      setTotal(res.total);
    } catch (err: unknown) {
      setCancelError(err instanceof Error ? err.message : 'Failed to cancel order');
    } finally {
      setCancellingId(null);
    }
  };

  const handleLogout = async () => {
    if (!window.confirm('Sign out of your account?')) return;
    await logout();
    navigate('/login', { replace: true });
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // ── Loading / error states ──────────────────────────────────────────────────
  if (loadError) {
    return (
      <div style={styles.page}>
        <PageHeader onLogout={handleLogout} />
        <main style={styles.main}>
          <div style={{ ...styles.card, textAlign: 'center', padding: '48px' }}>
            <p style={{ color: colors.slate, fontFamily: "'DM Sans', sans-serif" }}>
              Could not load orders: {loadError}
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
        {/* Back link */}
        <div style={{ marginBottom: '20px' }}>
          <Link to="/dashboard" style={styles.backLink}>← Back to Dashboard</Link>
        </div>

        {/* Page title */}
        <div style={styles.pageTitle}>
          <h1 style={styles.heading}>My Orders</h1>
          <p style={styles.subheading}>Track and manage your service orders.</p>
        </div>

        {/* Cancel success banner */}
        {cancelSuccess && (
          <div style={styles.successBanner}>✓ {cancelSuccess}</div>
        )}

        {/* Cancel error banner */}
        {cancelError && (
          <div style={styles.errorBanner}>{cancelError}</div>
        )}

        {/* Filter bar */}
        <div style={styles.filterCard}>
          <div style={styles.filterRow}>
            <div style={styles.filterGroup}>
              <label style={styles.filterLabel}>Status</label>
              <select
                value={statusFilter}
                onChange={(e) => handleStatusFilter(e.target.value)}
                style={styles.select}
              >
                <option value="">All statuses</option>
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>{statusLabel(s)}</option>
                ))}
              </select>
            </div>

            <div style={styles.filterGroup}>
              <label style={styles.filterLabel}>Product Type</label>
              <select
                value={productTypeFilter}
                onChange={(e) => handleProductTypeFilter(e.target.value)}
                style={styles.select}
              >
                <option value="">All types</option>
                {ALL_PRODUCT_TYPES.map((t) => (
                  <option key={t} value={t}>{t.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            {(statusFilter || productTypeFilter) && (
              <button
                onClick={() => { handleStatusFilter(''); handleProductTypeFilter(''); }}
                style={styles.clearBtn}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Orders list */}
        {loading ? (
          <div style={{ ...styles.card, textAlign: 'center', padding: '48px' }}>
            <p style={{ color: colors.slate, fontFamily: "'DM Sans', sans-serif" }}>
              Loading orders…
            </p>
          </div>
        ) : orders.length === 0 ? (
          <div style={{ ...styles.card, textAlign: 'center', padding: '48px' }}>
            <p style={{ color: colors.slate, fontFamily: "'DM Sans', sans-serif", fontSize: '15px' }}>
              No orders found.
            </p>
            {(statusFilter || productTypeFilter) && (
              <p style={{ color: colors.slate, fontFamily: "'DM Sans', sans-serif", fontSize: '13px', marginTop: '8px' }}>
                Try clearing the filters above.
              </p>
            )}
          </div>
        ) : (
          <div style={styles.orderList}>
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onCancel={handleCancel}
                cancellingId={cancellingId}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div style={styles.pagination}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{ ...styles.pageBtn, opacity: page === 1 ? 0.4 : 1 }}
            >
              ← Previous
            </button>
            <span style={styles.pageInfo}>
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              style={{ ...styles.pageBtn, opacity: page === totalPages ? 0.4 : 1 }}
            >
              Next →
            </button>
          </div>
        )}

      </main>
    </div>
  );
}

// ─── Order Card ───────────────────────────────────────────────────────────────

function OrderCard({
  order,
  onCancel,
  cancellingId,
}: {
  order: Order;
  onCancel: (id: string, orderNumber: string) => void;
  cancellingId: string | null;
}) {
  const isCancelling = cancellingId === order.id;
  const canCancel = CANCELLABLE_STATUSES.includes(order.status);
  const itemSummary = order.items.length === 1
    ? order.items[0].name
    : `${order.items[0].name} + ${order.items.length - 1} more`;
  const [hoveredLink, setHoveredLink] = useState(false);
  const [hoveredCancel, setHoveredCancel] = useState(false);

  return (
    <div style={styles.orderCard}>
      {/* Top row: order number + badges */}
      <div style={styles.orderCardTop}>
        <div style={styles.orderMeta}>
          <span style={styles.orderNumber}>{order.orderNumber}</span>
          <div style={styles.badgeRow}>
            <span style={productTypeBadgeStyle(order.productType)}>
              {order.productType.replace('_', ' ')}
            </span>
            <span style={statusBadgeStyle(order.status)}>
              {statusLabel(order.status)}
            </span>
          </div>
        </div>
        <span style={styles.orderTotal}>{formatCurrency(order.total)}</span>
      </div>

      {/* Item summary + date */}
      <div style={styles.orderCardMid}>
        <span style={styles.itemSummary}>{itemSummary}</span>
        <span style={styles.orderDate}>{formatDate(order.createdAt)}</span>
      </div>

      {/* Actions row */}
      <div style={{ ...styles.orderCardActions, justifyContent: 'space-between' }}>
        <Link
          to={`/orders/${order.id}`}
          onMouseEnter={() => setHoveredLink(true)}
          onMouseLeave={() => setHoveredLink(false)}
          style={{ ...styles.viewDetailsLink, textDecoration: hoveredLink ? 'underline' : 'none' }}
        >
          View details →
        </Link>
        {canCancel && (
          <button
            onClick={() => onCancel(order.id, order.orderNumber)}
            disabled={isCancelling || cancellingId !== null}
            onMouseEnter={() => setHoveredCancel(true)}
            onMouseLeave={() => setHoveredCancel(false)}
            style={{
              ...styles.cancelBtn,
              opacity: (isCancelling || cancellingId !== null) ? 0.6 : 1,
              cursor: (isCancelling || cancellingId !== null) ? 'not-allowed' : 'pointer',
              backgroundColor: hoveredCancel && !(isCancelling || cancellingId !== null) ? '#FEE2E2' : '#FFF5F5',
              borderColor: hoveredCancel ? '#F87171' : '#FCA5A5',
            }}
          >
            {isCancelling ? 'Cancelling…' : 'Cancel Order'}
          </button>
        )}
      </div>
    </div>
  );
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
  backLink: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    color: colors.ochre,
    textDecoration: 'none',
    fontWeight: 500,
  },
  main: {
    maxWidth: '900px',
    margin: '0 auto',
    padding: '48px 24px 100px',
  },
  pageTitle: {
    marginBottom: '28px',
  },
  heading: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '32px',
    fontWeight: 700,
    color: colors.charcoal,
    margin: '0 0 6px 0',
    letterSpacing: '-0.5px',
  },
  subheading: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '15px',
    color: colors.slate,
    margin: 0,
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
  filterCard: {
    backgroundColor: colors.white,
    borderRadius: '12px',
    padding: '20px 24px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
    marginBottom: '20px',
  },
  filterRow: {
    display: 'flex',
    gap: '16px',
    alignItems: 'flex-end',
    flexWrap: 'wrap' as const,
  },
  filterGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  filterLabel: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '11px',
    fontWeight: 700,
    color: colors.slate,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
  },
  select: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    color: colors.charcoal,
    backgroundColor: colors.white,
    border: `1.5px solid ${colors.sandDark}`,
    borderRadius: '8px',
    padding: '8px 12px',
    outline: 'none',
    cursor: 'pointer',
    minWidth: '160px',
  },
  clearBtn: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '13px',
    fontWeight: 600,
    color: colors.ochre,
    backgroundColor: 'transparent',
    border: `1.5px solid ${colors.ochre}`,
    borderRadius: '8px',
    padding: '8px 14px',
    cursor: 'pointer',
    alignSelf: 'flex-end' as const,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: '16px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
  },
  orderList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  orderCard: {
    backgroundColor: colors.white,
    borderRadius: '14px',
    padding: '20px 24px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
  },
  orderCardTop: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: '10px',
  },
  orderMeta: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  orderNumber: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '15px',
    fontWeight: 700,
    color: colors.charcoal,
    letterSpacing: '-0.2px',
  },
  badgeRow: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap' as const,
  },
  orderTotal: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '18px',
    fontWeight: 600,
    color: colors.charcoal,
    whiteSpace: 'nowrap' as const,
  },
  orderCardMid: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
  },
  itemSummary: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    color: colors.slate,
  },
  orderDate: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '13px',
    color: colors.slate,
    whiteSpace: 'nowrap' as const,
  },
  orderCardActions: {
    marginTop: '14px',
    paddingTop: '14px',
    borderTop: `1px solid ${colors.sandDark}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  viewDetailsLink: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '13px',
    fontWeight: 600,
    color: colors.ochre,
    textDecoration: 'none',
  },
  cancelBtn: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '13px',
    fontWeight: 600,
    color: '#DC2626',
    backgroundColor: '#FFF5F5',
    border: '1.5px solid #FCA5A5',
    borderRadius: '8px',
    transition: 'background-color 0.15s ease, border-color 0.15s ease',
    padding: '7px 16px',
  },
  pagination: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '16px',
    marginTop: '28px',
  },
  pageBtn: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 600,
    color: colors.charcoal,
    backgroundColor: colors.white,
    border: `1.5px solid ${colors.sandDark}`,
    borderRadius: '8px',
    padding: '8px 16px',
    cursor: 'pointer',
  },
  pageInfo: {
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    color: colors.slate,
  },
};

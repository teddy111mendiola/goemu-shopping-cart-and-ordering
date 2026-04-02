import { useState, useEffect } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { colors } from '../../constants/colors';
import AdminLayout from './AdminLayout';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Stats {
  orders: {
    total: number;
    thisMonth: number;
    byStatus: Record<string, number>;
    byType: Record<string, number>;
  };
  customers: {
    total: number;
    pendingApprovals: number;
  };
  revenue: {
    total: number;
    thisMonth: number;
  };
  recentOrders: RecentOrder[];
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  productType: string;
  status: string;
  total: number;
  createdAt: string;
  customer: {
    id: string;
    splynxId: number | null;
    phone: string | null;
  };
}

// ─── API ──────────────────────────────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_URL as string;

async function fetchStats(): Promise<Stats> {
  const res = await fetch(`${API_BASE}/api/admin/stats`, { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to fetch stats');
  const json = await res.json();
  return json.data as Stats;
}

// ─── Design tokens ────────────────────────────────────────────────────────────

const STATUS_CHIP: Record<string, { bg: string; color: string; border: string }> = {
  SUBMITTED:            { bg: '#EEF2FF', color: '#3730A3', border: '#C7D2FE' },
  QUALIFYING:           { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
  QUALIFIED:            { bg: '#F0F9FF', color: '#0369A1', border: '#BAE6FD' },
  QUALIFICATION_FAILED: { bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA' },
  APPOINTMENT_REQUIRED: { bg: '#FFF7ED', color: '#B45309', border: '#FDE68A' },
  APPOINTMENT_SCHEDULED:{ bg: '#FFFBEB', color: '#92400E', border: '#FDE68A' },
  TECH_VISIT_COMPLETE:  { bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
  PENDING_ACTIVATION:   { bg: '#F0FDFA', color: '#0F766E', border: '#99F6E4' },
  PROVISIONING:         { bg: '#FFF7ED', color: '#9A3412', border: '#FED7AA' },
  ACTIVATED:            { bg: '#F0FDF4', color: '#047857', border: '#6EE7B7' },
  COMPLETE:             { bg: '#F0FDF4', color: '#15803D', border: '#86EFAC' },
  EXCEPTION:            { bg: '#FFFBEB', color: '#B45309', border: '#FCD34D' },
  CANCELLED:            { bg: '#F8FAFC', color: '#475569', border: '#CBD5E1' },
  FAILED:               { bg: '#FEF2F2', color: '#DC2626', border: '#FECACA' },
};

const TYPE_CHIP: Record<string, { bg: string; color: string; border: string }> = {
  NBN:         { bg: '#EEF2FF', color: '#3730A3', border: '#C7D2FE' },
  MOBILE:      { bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
  CLOUDTALK:   { bg: '#FFF7ED', color: '#9A3412', border: '#FED7AA' },
  IT_SERVICES: { bg: '#F5F3FF', color: '#6D28D9', border: '#DDD6FE' },
};

function statusChip(status: string): CSSProperties {
  const t = STATUS_CHIP[status] ?? { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
  return { display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.3px', background: t.bg, color: t.color, border: `1px solid ${t.border}` };
}

function typeChip(type: string): CSSProperties {
  const t = TYPE_CHIP[type] ?? { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
  return { display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.3px', background: t.bg, color: t.color, border: `1px solid ${t.border}` };
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s: Record<string, CSSProperties> = {
  heading: {
    fontFamily: "'Fraunces', serif",
    fontSize: '28px',
    color: colors.charcoal,
    margin: '0 0 4px 0',
  },
  subheading: {
    color: '#64748B',
    fontSize: '14px',
    margin: '0 0 28px 0',
  },
  statGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
    gap: '16px',
    marginBottom: '32px',
  },
  statCard: {
    background: colors.white,
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '20px 22px 18px',
    overflow: 'hidden',
    position: 'relative' as const,
  },
  statLabel: {
    fontSize: '11px',
    fontWeight: 700,
    color: '#64748B',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.7px',
    marginBottom: '10px',
  },
  statValue: {
    fontSize: '34px',
    fontWeight: 700,
    color: colors.charcoal,
    fontFamily: "'Fraunces', serif",
    lineHeight: 1,
    marginBottom: '6px',
  },
  statSub: {
    fontSize: '12px',
    color: '#64748B',
  },
  breakdownGrid: {
    // responsive via CSS class .admin-breakdown-grid
    marginBottom: '32px',
  },
  panel: {
    background: colors.white,
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    padding: '20px 22px',
  },
  panelHeading: {
    fontSize: '13px',
    fontWeight: 700,
    color: '#475569',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.6px',
    marginBottom: '16px',
  },
  breakdownRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '8px',
    fontSize: '13px',
  },
  sectionHeading: {
    fontSize: '13px',
    fontWeight: 700,
    color: '#475569',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.6px',
    margin: '0 0 14px 0',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    background: colors.white,
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    overflow: 'hidden',
    fontSize: '13px',
  },
  th: {
    textAlign: 'left' as const,
    padding: '10px 16px',
    background: '#F8FAFC',
    color: '#475569',
    fontWeight: 700,
    fontSize: '11px',
    letterSpacing: '0.5px',
    textTransform: 'uppercase' as const,
    borderBottom: '1px solid #E2E8F0',
  },
  td: {
    padding: '11px 16px',
    borderBottom: '1px solid #F1F5F9',
    color: colors.charcoal,
    verticalAlign: 'middle' as const,
  },
};

// ─── Inner component ──────────────────────────────────────────────────────────

function DashboardContent() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p style={{ color: '#64748B', fontSize: '14px' }}>Loading…</p>;
  }

  if (error || !stats) {
    return (
      <div style={{ color: '#9A3412', fontSize: '14px', padding: '12px 16px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px' }}>
        {error || 'Failed to load stats'}
      </div>
    );
  }

  // For breakdown bar widths
  const maxStatusCount = Math.max(...Object.values(stats.orders.byStatus), 1);
  const maxTypeCount   = Math.max(...Object.values(stats.orders.byType), 1);

  return (
    <div>
      <style>{`
        .admin-breakdown-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        @media (max-width: 640px) {
          .admin-breakdown-grid { grid-template-columns: 1fr; }
        }
      `}</style>
      <h1 style={s.heading}>Dashboard</h1>
      <p style={s.subheading}>Overview of orders, customers, and revenue.</p>

      {/* ── Stat cards ── */}
      <div style={s.statGrid}>

        {/* Orders */}
        <div style={{ ...s.statCard, borderTop: '3px solid #3B82F6' }}>
          <div style={s.statLabel}>Total Orders</div>
          <div style={{ ...s.statValue, color: '#1E3A5F' }}>{stats.orders.total}</div>
          <div style={s.statSub}>+{stats.orders.thisMonth} this month</div>
        </div>

        {/* Customers */}
        <div style={{ ...s.statCard, borderTop: '3px solid #0891B2' }}>
          <div style={s.statLabel}>Customers</div>
          <div style={{ ...s.statValue, color: '#164E63' }}>{stats.customers.total}</div>
          <div style={s.statSub}>{stats.customers.pendingApprovals} pending approval</div>
        </div>

        {/* Revenue */}
        <div style={{ ...s.statCard, borderTop: '3px solid #16A34A' }}>
          <div style={s.statLabel}>Total Revenue</div>
          <div style={{ ...s.statValue, color: '#14532D' }}>${stats.revenue.total.toLocaleString('en-AU', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
          <div style={s.statSub}>${stats.revenue.thisMonth.toLocaleString('en-AU', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} this month</div>
        </div>

        {/* Pending approvals alert */}
        {stats.customers.pendingApprovals > 0 ? (
          <div style={{ ...s.statCard, borderTop: '3px solid #DC2626', background: '#FEF2F2' }}>
            <div style={{ ...s.statLabel, color: '#991B1B' }}>Needs Attention</div>
            <div style={{ ...s.statValue, color: '#DC2626' }}>{stats.customers.pendingApprovals}</div>
            <div style={{ ...s.statSub }}>
              <Link to="/admin/approvals" style={{ color: '#DC2626', fontWeight: 600, textDecoration: 'none' }}>
                Review approvals →
              </Link>
            </div>
          </div>
        ) : (
          <div style={{ ...s.statCard, borderTop: '3px solid #16A34A', background: '#F0FDF4' }}>
            <div style={{ ...s.statLabel, color: '#166534' }}>Approvals</div>
            <div style={{ ...s.statValue, color: '#16A34A' }}>All clear</div>
            <div style={{ ...s.statSub, color: '#15803D' }}>No pending accounts</div>
          </div>
        )}
      </div>

      {/* ── Breakdowns ── */}
      <div className="admin-breakdown-grid" style={s.breakdownGrid}>

        {/* By status */}
        <div style={s.panel}>
          <div style={s.panelHeading}>Orders by Status</div>
          {Object.entries(stats.orders.byStatus).map(([status, count]) => {
            const chip = STATUS_CHIP[status] ?? { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
            const pct = Math.round((count / maxStatusCount) * 100);
            return (
              <div key={status} style={s.breakdownRow}>
                <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, background: chip.bg, color: chip.color, border: `1px solid ${chip.border}` }}>
                  {status}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '80px', height: '6px', borderRadius: '3px', background: '#F1F5F9', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: chip.color, borderRadius: '3px' }} />
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: colors.charcoal, minWidth: '20px', textAlign: 'right' as const }}>{count}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* By type */}
        <div style={s.panel}>
          <div style={s.panelHeading}>Orders by Type</div>
          {Object.entries(stats.orders.byType).map(([type, count]) => {
            const chip = TYPE_CHIP[type] ?? { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
            const pct = Math.round((count / maxTypeCount) * 100);
            return (
              <div key={type} style={s.breakdownRow}>
                <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, background: chip.bg, color: chip.color, border: `1px solid ${chip.border}` }}>
                  {type}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '80px', height: '6px', borderRadius: '3px', background: '#F1F5F9', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: chip.color, borderRadius: '3px' }} />
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: colors.charcoal, minWidth: '20px', textAlign: 'right' as const }}>{count}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Recent orders ── */}
      <div style={s.sectionHeading}>Recent Orders</div>
      <div style={{ overflowX: 'auto', borderRadius: '10px' }}>
      <table style={s.table}>
        <thead>
          <tr>
            <th style={s.th}>Order #</th>
            <th style={s.th}>Type</th>
            <th style={s.th}>Customer</th>
            <th style={s.th}>Status</th>
            <th style={s.th}>Total</th>
            <th style={s.th}>Date</th>
          </tr>
        </thead>
        <tbody>
          {stats.recentOrders.map((order) => (
            <tr key={order.id} style={{ background: colors.white }}>
              <td style={s.td}>
                <span style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 600, color: colors.charcoal }}>
                  {order.orderNumber}
                </span>
              </td>
              <td style={s.td}>
                <span style={typeChip(order.productType)}>{order.productType}</span>
              </td>
              <td style={s.td}>
                {order.customer.splynxId
                  ? <span style={{ background: '#EEF2FF', color: '#3730A3', border: '1px solid #C7D2FE', fontSize: '11px', fontWeight: 700, padding: '2px 7px', borderRadius: '4px' }}>Splynx #{order.customer.splynxId}</span>
                  : <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#64748B' }}>{order.customer.id.slice(0, 8)}</span>
                }
              </td>
              <td style={s.td}>
                <span style={statusChip(order.status)}>{order.status}</span>
              </td>
              <td style={{ ...s.td, fontWeight: 600 }}>${order.total.toFixed(2)}</td>
              <td style={{ ...s.td, color: '#64748B', fontSize: '12px' }}>
                {new Date(order.createdAt).toLocaleDateString('en-AU')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

// ─── Page export ──────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  return (
    <AdminLayout>
      <DashboardContent />
    </AdminLayout>
  );
}

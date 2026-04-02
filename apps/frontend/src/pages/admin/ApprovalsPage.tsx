import { useState, useEffect, useCallback } from 'react';
import type { CSSProperties } from 'react';
import { colors } from '../../constants/colors';
import AdminLayout from './AdminLayout';

// ─── Types ────────────────────────────────────────────────────────────────────

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

interface PendingOrder {
  id: string;
  orderNumber: string;
  productType: string;
  status: string;
  total: number;
  createdAt: string;
  items: OrderItem[];
}

interface PendingCustomer {
  id: string;
  splynxId: number | null;
  splynxStatus: string;
  phone: string | null;
  street: string | null;
  suburb: string | null;
  state: string | null;
  postcode: string | null;
  createdAt: string;
  orders: PendingOrder[];
  // Enriched from Splynx
  splynxName: string | null;
  splynxEmail: string | null;
  splynxLogin: string | null;
  splynxPhone: string | null;
}

// ─── Avatar helpers ───────────────────────────────────────────────────────────

const AVATAR_COLORS = ['#3B82F6', '#8B5CF6', '#0891B2', '#D97706', '#DC2626', '#059669'];

function getAvatarColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

// ─── CSV export ───────────────────────────────────────────────────────────────

function exportApprovalsCSV(customers: PendingCustomer[]) {
  const headers = ['Name', 'Email', 'Login', 'Phone', 'Address', 'Splynx ID', 'Signed Up', 'Order Count', 'Order Types'];
  const rows = customers.map((c) => [
    c.splynxName ?? '',
    c.splynxEmail ?? '',
    c.splynxLogin ?? '',
    c.splynxPhone ?? c.phone ?? '',
    [c.street, c.suburb, c.state, c.postcode].filter(Boolean).join(', '),
    c.splynxId ?? '',
    new Date(c.createdAt).toLocaleDateString('en-AU'),
    c.orders.length,
    [...new Set(c.orders.map((o) => o.productType))].join(' / '),
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pending-approvals-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── API helpers ──────────────────────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_URL as string;

async function fetchPending(): Promise<PendingCustomer[]> {
  const res = await fetch(`${API_BASE}/api/admin/approvals`, { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to fetch pending customers');
  const json = await res.json();
  return json.data as PendingCustomer[];
}

async function approveCustomer(customerId: string): Promise<{
  advancedOrders: string[];
  pendingNBNOrders: string[];
}> {
  const res = await fetch(`${API_BASE}/api/admin/approvals/${customerId}/approve`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? 'Approval failed');
  }
  return res.json();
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
    color: colors.slate,
    fontSize: '14px',
    margin: '0 0 24px 0',
  },
  toolbar: {
    display: 'flex',
    gap: '12px',
    marginBottom: '20px',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
  },
  searchInput: {
    padding: '8px 12px',
    border: '1px solid #E2E8F0',
    borderRadius: '6px',
    fontSize: '13px',
    color: colors.charcoal,
    background: colors.white,
    minWidth: '260px',
    outline: 'none',
  },
  exportBtn: {
    padding: '8px 16px',
    background: colors.eucalyptus,
    color: colors.white,
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  card: {
    background: colors.white,
    border: '1px solid #E2E8F0',
    borderRadius: '10px',
    marginBottom: '14px',
    overflow: 'hidden',
  },
  cardTop: {
    padding: '16px 20px 14px',
  },
  cardMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '10px',
    flexWrap: 'wrap' as const,
  },
  cardBody: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '14px',
  },
  nameRow: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
    gap: '6px 14px',
    marginBottom: '5px',
  },
  contactRow: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
    gap: '4px 18px',
    marginBottom: '4px',
  },
  addressRow: {
    fontSize: '12px',
    color: '#64748B',
    marginTop: '2px',
  },
  ordersSection: {
    borderTop: '1px solid #F1F5F9',
    padding: '10px 20px 12px',
    background: '#FAFBFC',
  },
  orderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '6px 10px',
    borderRadius: '6px',
    marginBottom: '4px',
    background: colors.white,
    border: '1px solid #E2E8F0',
    fontSize: '13px',
  },
  approveBtn: {
    padding: '9px 20px',
    background: colors.eucalyptus,
    color: colors.white,
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
    flexShrink: 0,
  },
  empty: {
    textAlign: 'center',
    padding: '60px 24px',
    color: colors.slate,
    fontSize: '14px',
  },
};

const badge = (type: string): CSSProperties => {
  const map: Record<string, { bg: string; color: string; border: string }> = {
    NBN:         { bg: '#EEF2FF', color: '#3730A3', border: '#C7D2FE' },
    MOBILE:      { bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
    CLOUDTALK:   { bg: '#FFF7ED', color: '#9A3412', border: '#FED7AA' },
    IT_SERVICES: { bg: '#F5F3FF', color: '#6D28D9', border: '#DDD6FE' },
  };
  const style = map[type] ?? { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
  return {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.4px',
    background: style.bg,
    color: style.color,
    border: `1px solid ${style.border}`,
  };
};

const toastStyle = (type: 'success' | 'error'): CSSProperties => ({
  padding: '10px 16px',
  borderRadius: '6px',
  fontSize: '13px',
  marginBottom: '8px',
  background: type === 'success' ? colors.successBg : colors.errorBg,
  color: type === 'success' ? colors.successGreen : '#9A3412',
  border: `1px solid ${type === 'success' ? '#BBF7D0' : '#FECACA'}`,
});

// ─── Inner component ──────────────────────────────────────────────────────────

function ApprovalsContent() {
  const [customers, setCustomers] = useState<PendingCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [approving, setApproving] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ id: string; type: 'success' | 'error'; msg: string }[]>([]);
  const [search, setSearch] = useState('');

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await fetchPending();
      setCustomers(data);
    } catch (err: unknown) {
      setFetchError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCustomers(); }, [loadCustomers]);

  function addToast(id: string, type: 'success' | 'error', msg: string) {
    setToasts((prev) => [...prev, { id: `${id}-${Date.now()}`, type, msg }]);
    setTimeout(
      () => setToasts((prev) => prev.filter((t) => !t.id.startsWith(`${id}-`))),
      5000,
    );
  }

  async function handleApprove(customerId: string, customerLabel: string) {
    if (!window.confirm(`Approve account for customer ${customerLabel}?`)) return;
    setApproving(customerId);
    try {
      const result = await approveCustomer(customerId);
      const nbnNote =
        result.pendingNBNOrders.length > 0
          ? ` (${result.pendingNBNOrders.length} NBN order(s) require qualification)`
          : '';
      addToast(
        customerId,
        'success',
        `Customer approved. ${result.advancedOrders.length} order(s) advanced to PROVISIONING.${nbnNote}`,
      );
      setCustomers((prev) => prev.filter((c) => c.id !== customerId));
    } catch (err: unknown) {
      addToast(customerId, 'error', err instanceof Error ? err.message : 'Approval failed');
    } finally {
      setApproving(null);
    }
  }

  const filteredCustomers = search.trim()
    ? customers.filter((c) => {
        const q = search.toLowerCase();
        return (
          c.splynxName?.toLowerCase().includes(q) ||
          c.splynxEmail?.toLowerCase().includes(q) ||
          c.splynxLogin?.toLowerCase().includes(q) ||
          (c.splynxPhone ?? c.phone)?.includes(q)
        );
      })
    : customers;

  return (
    <div>
      <h1 style={s.heading}>Account Approvals</h1>
      <p style={s.subheading}>
        Customers pending identity verification — call to confirm, then approve.
      </p>

      {/* ── Toolbar ── */}
      <div style={s.toolbar}>
        <input
          type="text"
          placeholder="Search name, email, login or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={s.searchInput}
        />
        <span style={{ fontSize: '13px', color: colors.slate, marginRight: 'auto' }}>
          {filteredCustomers.length} of {customers.length} pending
        </span>
        <button
          onClick={() => exportApprovalsCSV(filteredCustomers)}
          disabled={filteredCustomers.length === 0}
          style={{
            ...s.exportBtn,
            cursor: filteredCustomers.length === 0 ? 'not-allowed' : 'pointer',
            opacity: filteredCustomers.length === 0 ? 0.6 : 1,
          }}
        >
          Export CSV
        </button>
      </div>

      {toasts.map((t) => (
        <div key={t.id} style={toastStyle(t.type)}>{t.msg}</div>
      ))}

      {loading && <p style={{ color: colors.slate, fontSize: '14px' }}>Loading…</p>}
      {fetchError && <div style={toastStyle('error')}>{fetchError}</div>}

      {!loading && !fetchError && customers.length === 0 && (
        <div style={s.empty}>No pending customers — all accounts are verified.</div>
      )}
      {!loading && !fetchError && customers.length > 0 && filteredCustomers.length === 0 && (
        <div style={s.empty}>No customers match your search.</div>
      )}

      {filteredCustomers.map((customer) => {
        const label = customer.splynxName || (customer.splynxId ? `Splynx #${customer.splynxId}` : customer.id.slice(0, 8));
        const isApproving = approving === customer.id;
        const phone = customer.splynxPhone ?? customer.phone;
        const address = [customer.street, customer.suburb, customer.state, customer.postcode].filter(Boolean).join(', ');

        // Waiting time
        const waitDays = Math.floor((Date.now() - new Date(customer.createdAt).getTime()) / 86_400_000);
        const waitColor = waitDays >= 7 ? '#DC2626' : waitDays >= 3 ? '#D97706' : '#16A34A';
        const waitBg    = waitDays >= 7 ? '#FEF2F2' : waitDays >= 3 ? '#FFFBEB' : '#F0FDF4';
        const waitLabel = waitDays === 0 ? 'Today' : waitDays === 1 ? '1 day waiting' : `${waitDays} days waiting`;

        // Avatar
        const avatarColor = getAvatarColor(label);
        const initials = getInitials(label);

        return (
          <div key={customer.id} style={{ ...s.card, borderLeft: `4px solid ${waitColor}` }}>

            {/* ── Card top ── */}
            <div style={s.cardTop}>

              {/* Row 1: meta chips */}
              <div style={s.cardMeta}>
                {customer.splynxId && (
                  <span style={{ background: '#EEF2FF', color: '#3730A3', border: '1px solid #C7D2FE', fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', letterSpacing: '0.3px' }}>
                    Splynx #{customer.splynxId}
                  </span>
                )}
                {customer.splynxLogin && (
                  <span style={{ fontFamily: 'monospace', fontSize: '11px', color: '#475569', background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '2px 7px', borderRadius: '4px' }}>
                    {customer.splynxLogin}
                  </span>
                )}
                <span style={{ marginLeft: 'auto', fontSize: '11px', fontWeight: 700, color: waitColor, background: waitBg, border: `1px solid ${waitColor}30`, padding: '2px 8px', borderRadius: '4px' }}>
                  ⏱ {waitLabel}
                </span>
              </div>

              {/* Row 2: avatar + info + approve */}
              <div style={s.cardBody}>

                {/* Avatar */}
                <div style={{
                  width: 44, height: 44, borderRadius: '50%',
                  background: avatarColor,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                  color: '#fff', fontSize: '15px', fontWeight: 700,
                  letterSpacing: '0.5px',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.12)',
                }}>
                  {initials}
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  {/* Name */}
                  <div style={s.nameRow}>
                    <span style={{ fontSize: '15px', fontWeight: 700, color: colors.charcoal }}>
                      {label}
                    </span>
                  </div>

                  {/* Contact */}
                  <div style={s.contactRow}>
                    {phone && (
                      <a href={`tel:${phone}`} style={{ fontSize: '13px', color: '#15803D', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '12px' }}>📞</span> {phone}
                      </a>
                    )}
                    {customer.splynxEmail && (
                      <a href={`mailto:${customer.splynxEmail}`} style={{ fontSize: '13px', color: '#2563EB', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '12px' }}>✉</span> {customer.splynxEmail}
                      </a>
                    )}
                  </div>

                  {/* Address */}
                  {address && (
                    <div style={s.addressRow}>
                      <span style={{ marginRight: '4px' }}>📍</span>{address}
                    </div>
                  )}
                </div>

                {/* Approve button */}
                <button
                  style={{ ...s.approveBtn, opacity: isApproving ? 0.6 : 1, cursor: isApproving ? 'not-allowed' : 'pointer' }}
                  disabled={isApproving}
                  onClick={() => handleApprove(customer.id, label)}
                >
                  {isApproving ? 'Approving…' : 'Approve'}
                </button>
              </div>
            </div>

            {/* ── Orders section ── */}
            {customer.orders.length > 0 && (
              <div style={s.ordersSection}>
                {customer.orders.map((order) => (
                  <div key={order.id} style={s.orderRow}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 600, color: colors.charcoal, fontSize: '12px', fontFamily: 'monospace' }}>
                        {order.orderNumber}
                      </span>
                      <span style={badge(order.productType)}>{order.productType}</span>
                    </span>
                    <span style={{ fontSize: '12px', color: '#64748B' }}>
                      ${order.total.toFixed(2)} · <span style={{ fontWeight: 600 }}>{order.status}</span>
                    </span>
                  </div>
                ))}
                {customer.orders.some((o) => o.productType === 'NBN') && (
                  <p style={{ margin: '8px 0 0', fontSize: '12px', color: '#2563EB', fontStyle: 'italic' }}>
                    ℹ NBN order(s) stay SUBMITTED after approval — qualification triggered separately.
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Page export ──────────────────────────────────────────────────────────────

export default function ApprovalsPage() {
  return (
    <AdminLayout>
      <ApprovalsContent />
    </AdminLayout>
  );
}

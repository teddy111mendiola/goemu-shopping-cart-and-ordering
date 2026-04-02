import { useState, useEffect, useCallback } from 'react';
import type { CSSProperties } from 'react';
import { colors } from '../../constants/colors';
import AdminLayout from './AdminLayout';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AdminOrder {
  id: string;
  orderNumber: string;
  productType: string;
  status: string;
  total: number;
  createdAt: string;
  updatedAt: string;
  customer: {
    id: string;
    splynxId: number | null;
    splynxStatus: string;
    phone: string | null;
  };
  items: { id: string; name: string; quantity: number; price: number }[];
}

interface PagedResponse {
  data: AdminOrder[];
  total: number;
  page: number;
  totalPages: number;
}

// ─── API ──────────────────────────────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_URL as string;

async function fetchOrders(
  params: { status?: string; productType?: string; search?: string; page: number; pageSize: number },
): Promise<PagedResponse> {
  const qs = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
    ...(params.status ? { status: params.status } : {}),
    ...(params.productType ? { productType: params.productType } : {}),
    ...(params.search ? { search: params.search } : {}),
  });
  const res = await fetch(`${API_BASE}/api/admin/orders?${qs}`, { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to fetch orders');
  return res.json();
}

function exportOrdersCSV(orders: AdminOrder[]) {
  const headers = ['Order Number', 'Type', 'Status', 'Total ($)', 'Customer', 'Phone', 'Created'];
  const rows = orders.map((o) => [
    o.orderNumber,
    o.productType,
    o.status,
    o.total.toFixed(2),
    o.customer.splynxId ? `Splynx #${o.customer.splynxId}` : o.customer.id.slice(0, 8),
    o.customer.phone ?? '',
    new Date(o.createdAt).toLocaleDateString('en-AU'),
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

async function updateStatus(orderId: string, status: string, notes: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/admin/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ status, notes }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? 'Failed to update status');
  }
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ALL_STATUSES = [
  'SUBMITTED', 'QUALIFYING', 'QUALIFIED', 'QUALIFICATION_FAILED',
  'APPOINTMENT_REQUIRED', 'APPOINTMENT_SCHEDULED', 'TECH_VISIT_COMPLETE',
  'PENDING_ACTIVATION', 'PROVISIONING', 'ACTIVATED', 'COMPLETE',
  'EXCEPTION', 'CANCELLED', 'FAILED',
];

const ALL_TYPES = ['NBN', 'MOBILE', 'CLOUDTALK', 'IT_SERVICES'];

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

function chip(map: Record<string, { bg: string; color: string; border: string }>, key: string): CSSProperties {
  const t = map[key] ?? { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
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
    margin: '0 0 20px 0',
  },
  toolbar: {
    display: 'flex',
    gap: '10px',
    marginBottom: '16px',
    flexWrap: 'wrap' as const,
    alignItems: 'center',
  },
  input: {
    padding: '8px 12px',
    border: '1px solid #E2E8F0',
    borderRadius: '6px',
    fontSize: '13px',
    color: colors.charcoal,
    background: colors.white,
    minWidth: '200px',
    outline: 'none',
  },
  select: {
    padding: '8px 12px',
    border: '1px solid #E2E8F0',
    borderRadius: '6px',
    fontSize: '13px',
    color: colors.charcoal,
    background: colors.white,
    cursor: 'pointer',
    outline: 'none',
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
  editBtn: {
    padding: '4px 12px',
    background: 'none',
    border: '1px solid #CBD5E1',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '12px',
    color: '#475569',
    fontWeight: 600,
    fontFamily: "'DM Sans', sans-serif",
  },
  pagination: {
    display: 'flex',
    gap: '6px',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: '20px',
    fontSize: '13px',
  },
  modal: {
    position: 'fixed' as const,
    inset: 0,
    background: 'rgba(15,23,42,0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modalCard: {
    background: colors.white,
    borderRadius: '12px',
    padding: '32px',
    width: '100%',
    maxWidth: '440px',
    boxShadow: '0 20px 60px rgba(15,23,42,0.18)',
    border: '1px solid #E2E8F0',
  },
  modalHeading: {
    fontSize: '18px',
    fontWeight: 700,
    color: colors.charcoal,
    margin: '0 0 4px 0',
  },
  modalSub: {
    fontSize: '13px',
    color: '#64748B',
    margin: '0 0 20px 0',
  },
  modalLabel: {
    display: 'block',
    fontSize: '12px',
    fontWeight: 700,
    color: '#475569',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
    marginBottom: '6px',
  },
  modalSelect: {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #E2E8F0',
    borderRadius: '6px',
    fontSize: '14px',
    marginBottom: '16px',
    boxSizing: 'border-box' as const,
    outline: 'none',
    color: colors.charcoal,
  },
  modalTextarea: {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #E2E8F0',
    borderRadius: '6px',
    fontSize: '14px',
    marginBottom: '20px',
    boxSizing: 'border-box' as const,
    resize: 'vertical' as const,
    fontFamily: "'DM Sans', sans-serif",
    minHeight: '72px',
    outline: 'none',
    color: colors.charcoal,
  },
  modalActions: {
    display: 'flex',
    gap: '10px',
    justifyContent: 'flex-end',
  },
  cancelBtn: {
    padding: '9px 18px',
    background: 'none',
    border: '1px solid #E2E8F0',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    color: '#475569',
    fontWeight: 600,
  },
  saveBtn: {
    padding: '9px 20px',
    background: colors.ochre,
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 600,
    color: colors.white,
  },
};

const pageBtn = (active: boolean, disabled: boolean): CSSProperties => ({
  padding: '6px 12px',
  border: `1px solid ${active ? '#3B82F6' : '#E2E8F0'}`,
  borderRadius: '5px',
  background: active ? '#3B82F6' : colors.white,
  color: active ? colors.white : disabled ? '#CBD5E1' : '#475569',
  cursor: disabled ? 'not-allowed' : 'pointer',
  fontSize: '13px',
  fontWeight: active ? 700 : 400,
});

// ─── Status modal ─────────────────────────────────────────────────────────────

interface StatusModalProps {
  order: AdminOrder;
  onClose: () => void;
  onSave: (orderId: string, status: string, notes: string) => Promise<void>;
}

function StatusModal({ order, onClose, onSave }: StatusModalProps) {
  const [status, setStatus] = useState(order.status);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    if (status === order.status) { onClose(); return; }
    setSaving(true);
    setError('');
    try {
      await onSave(order.id, status, notes);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={s.modal} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={s.modalCard}>
        <h2 style={s.modalHeading}>Update Order Status</h2>
        <p style={s.modalSub}>
          <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{order.orderNumber}</span>
          {' · '}
          <span style={chip(TYPE_CHIP, order.productType)}>{order.productType}</span>
          {' · current: '}
          <span style={chip(STATUS_CHIP, order.status)}>{order.status}</span>
        </p>

        <label style={s.modalLabel}>New Status</label>
        <select style={s.modalSelect} value={status} onChange={(e) => setStatus(e.target.value)}>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>

        <label style={s.modalLabel}>Notes (optional)</label>
        <textarea
          style={s.modalTextarea}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Reason for status change…"
        />

        {error && (
          <p style={{ color: '#DC2626', fontSize: '13px', margin: '-12px 0 14px', background: '#FEF2F2', padding: '8px 12px', borderRadius: '6px', border: '1px solid #FECACA' }}>{error}</p>
        )}

        <div style={s.modalActions}>
          <button style={s.cancelBtn} onClick={onClose} disabled={saving}>Cancel</button>
          <button style={{ ...s.saveBtn, opacity: saving ? 0.7 : 1 }} onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Inner component ──────────────────────────────────────────────────────────

function OrdersContent() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;

  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const [editingOrder, setEditingOrder] = useState<AdminOrder | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchOrders({
        status: statusFilter || undefined,
        productType: typeFilter || undefined,
        search: search || undefined,
        page,
        pageSize: PAGE_SIZE,
      });
      setOrders(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, search, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [statusFilter, typeFilter, search]);

  async function handleExport() {
    setExporting(true);
    try {
      const result = await fetchOrders({
        status: statusFilter || undefined,
        productType: typeFilter || undefined,
        search: search || undefined,
        page: 1,
        pageSize: 10000,
      });
      exportOrdersCSV(result.data);
    } catch (err: unknown) {
      setToastMsg(err instanceof Error ? err.message : 'Export failed');
      setTimeout(() => setToastMsg(''), 4000);
    } finally {
      setExporting(false);
    }
  }

  async function handleStatusSave(orderId: string, status: string, notes: string) {
    await updateStatus(orderId, status, notes);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    setToastMsg(`Order status updated to ${status}`);
    setTimeout(() => setToastMsg(''), 4000);
  }

  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1);

  return (
    <div>
      <h1 style={s.heading}>Orders</h1>
      <p style={s.subheading}>All orders — {total} total. Filter, search, and update status.</p>

      {/* Toast */}
      {toastMsg && (
        <div style={{ padding: '10px 16px', borderRadius: '6px', fontSize: '13px', marginBottom: '16px', background: '#F0FDF4', color: '#15803D', border: '1px solid #BBF7D0' }}>
          {toastMsg}
        </div>
      )}

      {/* Toolbar */}
      <div style={s.toolbar}>
        <input
          type="text"
          placeholder="Search order number…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          style={s.input}
        />
        <select style={s.select} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {ALL_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
        <select style={s.select} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">All types</option>
          {ALL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <span style={{ fontSize: '13px', color: '#64748B', marginRight: 'auto' }}>
          {total} result{total !== 1 ? 's' : ''}
        </span>
        <button
          onClick={handleExport}
          disabled={exporting || loading}
          style={{
            padding: '8px 16px',
            background: colors.eucalyptus,
            color: colors.white,
            border: 'none',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: 600,
            cursor: exporting || loading ? 'not-allowed' : 'pointer',
            opacity: exporting || loading ? 0.7 : 1,
          }}
        >
          {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>

      {loading && <p style={{ color: '#64748B', fontSize: '14px' }}>Loading…</p>}
      {error && (
        <div style={{ color: '#9A3412', fontSize: '14px', padding: '12px 16px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Order #</th>
                <th style={s.th}>Type</th>
                <th style={s.th}>Customer</th>
                <th style={s.th}>Status</th>
                <th style={s.th}>Total</th>
                <th style={s.th}>Created</th>
                <th style={s.th}></th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ ...s.td, textAlign: 'center', color: '#64748B', padding: '40px' }}>
                    No orders found.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id}>
                    <td style={s.td}>
                      <span style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 600 }}>
                        {order.orderNumber}
                      </span>
                    </td>
                    <td style={s.td}>
                      <span style={chip(TYPE_CHIP, order.productType)}>{order.productType}</span>
                    </td>
                    <td style={s.td}>
                      {order.customer.splynxId
                        ? <span style={{ background: '#EEF2FF', color: '#3730A3', border: '1px solid #C7D2FE', fontSize: '11px', fontWeight: 700, padding: '2px 7px', borderRadius: '4px' }}>Splynx #{order.customer.splynxId}</span>
                        : <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#64748B' }}>{order.customer.id.slice(0, 8)}</span>
                      }
                      {order.customer.phone && (
                        <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>{order.customer.phone}</div>
                      )}
                    </td>
                    <td style={s.td}>
                      <span style={chip(STATUS_CHIP, order.status)}>{order.status}</span>
                    </td>
                    <td style={{ ...s.td, fontWeight: 600 }}>${order.total.toFixed(2)}</td>
                    <td style={{ ...s.td, color: '#64748B', fontSize: '12px' }}>
                      {new Date(order.createdAt).toLocaleDateString('en-AU')}
                    </td>
                    <td style={s.td}>
                      <button style={s.editBtn} onClick={() => setEditingOrder(order)}>
                        Edit status
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={s.pagination}>
              <button style={pageBtn(false, page === 1)} disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                ‹ Prev
              </button>
              {pages.map((p) => (
                <button key={p} style={pageBtn(p === page, false)} onClick={() => setPage(p)}>{p}</button>
              ))}
              {totalPages > 7 && page < totalPages && (
                <>
                  <span style={{ color: '#94A3B8' }}>…</span>
                  <button style={pageBtn(page === totalPages, false)} onClick={() => setPage(totalPages)}>{totalPages}</button>
                </>
              )}
              <button style={pageBtn(false, page === totalPages)} disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
                Next ›
              </button>
            </div>
          )}
        </>
      )}

      {editingOrder && (
        <StatusModal
          order={editingOrder}
          onClose={() => setEditingOrder(null)}
          onSave={handleStatusSave}
        />
      )}
    </div>
  );
}

// ─── Page export ──────────────────────────────────────────────────────────────

export default function AdminOrdersPage() {
  return (
    <AdminLayout>
      <OrdersContent />
    </AdminLayout>
  );
}

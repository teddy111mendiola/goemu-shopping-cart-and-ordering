/**
 * AdminLayout
 *
 * Shared layout for all admin pages.
 * - Checks admin session on mount via GET /api/admin/auth/me
 * - Redirects to /admin/login if not authenticated
 * - Desktop: fixed 220px sidebar + main content area
 * - Mobile (≤768px): top bar with hamburger → sidebar slides in as overlay
 */

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { colors } from '../../constants/colors';

// ─── API ──────────────────────────────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_URL as string;

async function checkAdminSession(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/admin/auth/me`, { credentials: 'include' });
    return res.ok;
  } catch {
    return false;
  }
}

async function adminLogout(): Promise<void> {
  await fetch(`${API_BASE}/api/admin/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
}

// ─── Nav items ────────────────────────────────────────────────────────────────

const NAV_ITEMS = [
  { label: 'Dashboard',  icon: '📊', path: '/admin' },
  { label: 'Approvals',  icon: '✅', path: '/admin/approvals' },
  { label: 'Orders',     icon: '📋', path: '/admin/orders' },
];

// ─── Component ────────────────────────────────────────────────────────────────

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [authState, setAuthState] = useState<'checking' | 'ok' | 'unauth'>('checking');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    checkAdminSession().then((ok) => {
      if (ok) setAuthState('ok');
      else navigate('/admin/login', { replace: true });
    });
  }, [navigate]);

  // Close sidebar on route change (mobile)
  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  async function handleSignOut() {
    await adminLogout();
    navigate('/admin/login', { replace: true });
  }

  const isActive = (path: string) =>
    path === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(path);

  if (authState === 'checking') {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: "'DM Sans', sans-serif", color: colors.slate, fontSize: '14px', background: '#F8FAFC',
      }}>
        Loading…
      </div>
    );
  }

  return (
    <>
      <style>{`
        /* ── Mobile top bar ── */
        .admin-mobile-bar {
          display: none;
          position: fixed;
          top: 0; left: 0; right: 0;
          height: 56px;
          background: ${colors.charcoal};
          align-items: center;
          justify-content: space-between;
          padding: 0 16px;
          z-index: 300;
          box-shadow: 0 2px 12px rgba(0,0,0,0.2);
        }
        .admin-sidebar-backdrop {
          display: none;
        }
        @media (max-width: 768px) {
          .admin-mobile-bar { display: flex; }
          .admin-shell { flex-direction: column !important; padding-top: 56px; }
          .admin-sidebar {
            position: fixed !important;
            top: 0; left: 0; bottom: 0;
            transform: translateX(-100%);
            transition: transform 0.25s ease;
            z-index: 400;
            width: 260px !important;
          }
          .admin-sidebar.open { transform: translateX(0); }
          .admin-sidebar-backdrop {
            display: block;
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.45);
            z-index: 390;
          }
          .admin-main { padding: 24px 16px !important; }
        }
      `}</style>

      {/* Mobile top bar */}
      <div className="admin-mobile-bar">
        <div>
          <p style={{ fontFamily: "'Fraunces', serif", fontSize: '16px', color: colors.white, margin: 0 }}>GoEmu</p>
          <p style={{ fontSize: '10px', color: 'rgba(255,255,255,0.45)', margin: 0 }}>Admin Panel</p>
        </div>
        <button
          onClick={() => setSidebarOpen((o) => !o)}
          aria-label="Toggle menu"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px', color: colors.white, display: 'flex', alignItems: 'center' }}
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            {sidebarOpen
              ? <path d="M4 4L18 18M18 4L4 18" stroke="white" strokeWidth="2" strokeLinecap="round" />
              : <path d="M3 6h16M3 11h16M3 16h16" stroke="white" strokeWidth="2" strokeLinecap="round" />
            }
          </svg>
        </button>
      </div>

      {/* Backdrop */}
      {sidebarOpen && <div className="admin-sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}

      <div className="admin-shell" style={{ display: 'flex', minHeight: '100vh', fontFamily: "'DM Sans', sans-serif", background: '#F8FAFC' }}>

        {/* ── Sidebar ── */}
        <aside className={`admin-sidebar${sidebarOpen ? ' open' : ''}`} style={{
          width: '220px',
          flexShrink: 0,
          background: colors.charcoal,
          display: 'flex',
          flexDirection: 'column',
        }}>
          {/* Brand */}
          <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <p style={{ fontFamily: "'Fraunces', serif", fontSize: '18px', color: colors.white, margin: 0, letterSpacing: '-0.3px' }}>
              GoEmu
            </p>
            <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', margin: '2px 0 0 0', fontWeight: 400 }}>
              Admin Panel
            </p>
          </div>

          {/* Nav */}
          <nav style={{ flex: 1, padding: '12px 0' }}>
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 20px',
                    color: active ? colors.white : 'rgba(255,255,255,0.6)',
                    textDecoration: 'none',
                    fontSize: '14px',
                    fontWeight: active ? 600 : 400,
                    background: active ? 'rgba(255,255,255,0.1)' : 'transparent',
                    borderLeft: active ? `3px solid ${colors.ochre}` : '3px solid transparent',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span style={{ fontSize: '15px', opacity: active ? 1 : 0.7 }}>{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Sign out */}
          <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <button
              onClick={handleSignOut}
              style={{
                width: '100%',
                background: 'none',
                border: '1.5px solid #DC2626',
                borderRadius: '8px',
                padding: '8px 16px',
                color: '#F87171',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: "'DM Sans', sans-serif",
                transition: 'background-color 0.15s ease',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(220,38,38,0.15)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              Sign out
            </button>
          </div>
        </aside>

        {/* ── Main content ── */}
        <main className="admin-main" style={{ flex: 1, overflow: 'auto', padding: '40px 32px' }}>
          {children}
        </main>
      </div>
    </>
  );
}

import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { colors } from '../../constants/colors';
import { useAuthStore } from '../../stores/authStore';
import { useCartStore } from '../../stores/cartStore';
import Logo from './Logo';

const navLinks = [
  { name: 'NBN', to: '/nbn' },
  { name: 'Mobile', to: '/mobile' },
  { name: 'CloudTalk', to: '/cloudtalk' },
  { name: 'Build Your Plan', to: '/bundles' },
];

const itDropdownItems = [
  { name: 'IT Overview', to: '/it', subtitle: '' },
  { name: 'Support Packs', to: '/support', subtitle: 'Help when you need it' },
];

const PROTECTED_PREFIXES = ['/dashboard', '/checkout', '/orders', '/profile'];

export default function Navigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const { customer, logout } = useAuthStore();
  const firstName = customer?.name?.split(' ')[0] ?? '';
  const { getItemCount, openCart } = useCartStore();
  const cartCount = getItemCount();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [itOpen, setItOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileUserOpen, setMobileUserOpen] = useState(false);
  const itTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const isActive = (to: string) => location.pathname === to || location.pathname.startsWith(to + '/');
  const isItActive = isActive('/it') || isActive('/support');

  const openIt = () => {
    if (itTimeoutRef.current) clearTimeout(itTimeoutRef.current);
    setItOpen(true);
  };
  const closeIt = () => {
    itTimeoutRef.current = setTimeout(() => setItOpen(false), 200);
  };

  useEffect(() => () => { if (itTimeoutRef.current) clearTimeout(itTimeoutRef.current); }, []);

  // Close user dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    const isProtected = PROTECTED_PREFIXES.some((p) => location.pathname.startsWith(p));
    navigate(isProtected ? '/' : location.pathname, { replace: true });
  };

  const navBtnStyle = (active: boolean): React.CSSProperties => ({
    background: active ? `${colors.ochre}15` : 'transparent',
    border: 'none',
    fontFamily: "'DM Sans', sans-serif",
    fontSize: '14px',
    fontWeight: 500,
    color: active ? colors.ochre : colors.charcoal,
    padding: '10px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    display: 'flex',
    alignItems: 'center',
    height: '40px',
    textDecoration: 'none',
    transition: 'all 0.15s ease',
  });

  return (
    <>
    <style>{`
      .nav-hamburger { display: none; }
      @media (max-width: 768px) { .nav-hamburger { display: flex !important; } }
      @media (max-width: 768px) { .nav-desktop-links { display: none !important; } }
    `}</style>
    <header style={{
      background: 'rgba(255,255,255,0.95)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      padding: '12px 24px',
      position: 'fixed',
      top: '56px',
      left: 0,
      right: 0,
      zIndex: 150,
      boxShadow: '0 2px 20px rgba(0,0,0,0.05)',
      borderBottom: `1px solid ${colors.sandDark}`,
    }}>
      <div style={{
        maxWidth: '1200px', margin: '0 auto',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '24px',
      }}>
        {/* Logo */}
        <Logo size="medium" />

        {/* Desktop Nav */}
        <nav className="nav-desktop-links" style={{ display: 'flex', alignItems: 'center', gap: '4px', flex: 1, justifyContent: 'flex-end' }}>

          {/* IT Services dropdown */}
          <div style={{ position: 'relative' }} onMouseEnter={openIt} onMouseLeave={closeIt}>
            <button style={{ ...navBtnStyle(isItActive), gap: '6px' }}>
              IT Services
              <svg width="10" height="6" viewBox="0 0 10 6" fill="none"
                style={{ transform: itOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            {itOpen && (
              <div
                style={{
                  position: 'absolute', top: '100%', left: 0, marginTop: '6px',
                  background: colors.white, borderRadius: '12px',
                  boxShadow: '0 12px 40px rgba(0,0,0,0.15)',
                  padding: '6px', minWidth: '220px', zIndex: 200,
                  border: `1px solid ${colors.sandDark}`,
                }}
                onMouseEnter={openIt}
                onMouseLeave={closeIt}
              >
                {itDropdownItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setItOpen(false)}
                    style={{
                      display: 'block', padding: '10px 14px',
                      background: isActive(item.to) ? `${colors.ochre}15` : 'transparent',
                      color: isActive(item.to) ? colors.ochre : colors.charcoal,
                      fontFamily: "'DM Sans', sans-serif", fontSize: '14px',
                      fontWeight: isActive(item.to) ? 600 : 500,
                      borderRadius: '8px', textDecoration: 'none',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    <span style={{ display: 'block' }}>{item.name}</span>
                    {item.subtitle && (
                      <span style={{ display: 'block', fontSize: '12px', color: colors.slate, marginTop: '2px' }}>
                        {item.subtitle}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Regular nav links */}
          {navLinks.map((link) => (
            <Link key={link.to} to={link.to} style={navBtnStyle(isActive(link.to))}>
              {link.name}
            </Link>
          ))}

          {/* Cart icon */}
          <button
            onClick={openCart}
            title="View cart"
            style={{
              position: 'relative',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '8px',
              color: colors.charcoal,
              display: 'flex',
              alignItems: 'center',
              marginLeft: '4px',
            }}
            aria-label={`Shopping cart${cartCount > 0 ? `, ${cartCount} items` : ''}`}
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M1 1h3l2 10h12l2-8H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="9" cy="18.5" r="1.8" fill="currentColor" />
              <circle cx="17" cy="18.5" r="1.8" fill="currentColor" />
            </svg>
            {cartCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '2px', right: '2px',
                background: colors.ochre,
                color: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '10px',
                fontWeight: 700,
                minWidth: '16px',
                height: '16px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 3px',
                lineHeight: 1,
              }}>
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </button>

          {/* CTA / Auth */}
          {customer ? (
            <div ref={userMenuRef} style={{ position: 'relative', marginLeft: '12px' }}>
              <button
                onClick={() => setUserMenuOpen((o) => !o)}
                style={{ ...navBtnStyle(userMenuOpen || isActive('/dashboard')), fontWeight: 600, gap: '6px' }}
              >
                {firstName ? `Hi, ${firstName}` : 'My Account'}
                <svg width="10" height="6" viewBox="0 0 10 6" fill="none"
                  style={{ transform: userMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                  <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              {userMenuOpen && (
                <div style={{
                  position: 'absolute', top: '100%', right: 0, marginTop: '6px',
                  background: colors.white, borderRadius: '12px',
                  boxShadow: '0 12px 40px rgba(0,0,0,0.15)',
                  padding: '6px', minWidth: '180px', zIndex: 200,
                  border: `1px solid ${colors.sandDark}`,
                }}>
                  <Link
                    to="/dashboard"
                    onClick={() => setUserMenuOpen(false)}
                    style={{
                      display: 'block', padding: '10px 14px',
                      background: isActive('/dashboard') ? `${colors.ochre}15` : 'transparent',
                      color: isActive('/dashboard') ? colors.ochre : colors.charcoal,
                      fontFamily: "'DM Sans', sans-serif", fontSize: '14px',
                      fontWeight: isActive('/dashboard') ? 600 : 500,
                      borderRadius: '8px', textDecoration: 'none',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    My Account
                  </Link>
                  <button
                    onClick={() => { setUserMenuOpen(false); handleLogout(); }}
                    style={{
                      display: 'block', width: '100%', padding: '10px 14px',
                      background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left',
                      color: colors.slate, fontFamily: "'DM Sans', sans-serif",
                      fontSize: '14px', fontWeight: 500, borderRadius: '8px',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '12px' }}>
              <Link to="/login" state={{ from: location.pathname }} style={{
                ...navBtnStyle(isActive('/login')),
                fontWeight: 600,
              }}>
                Sign in
              </Link>
              <Link to="/bundles" style={{
                background: colors.ochre, border: 'none',
                fontFamily: "'DM Sans', sans-serif", fontSize: '14px', fontWeight: 600,
                color: colors.white, padding: '10px 20px',
                borderRadius: '8px', cursor: 'pointer',
                whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center',
                height: '40px', textDecoration: 'none',
              }}>
                Get Started
              </Link>
            </div>
          )}

        </nav>

        {/* Mobile hamburger — sibling of nav so it's visible when nav is hidden */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="nav-hamburger"
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            padding: '8px', marginLeft: '8px', alignItems: 'center',
          }}
          aria-label="Toggle menu"
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            {mobileOpen
              ? <path d="M4 4L18 18M18 4L4 18" stroke={colors.charcoal} strokeWidth="2" strokeLinecap="round" />
              : <><path d="M3 6h16M3 11h16M3 16h16" stroke={colors.charcoal} strokeWidth="2" strokeLinecap="round" /></>
            }
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div style={{
          borderTop: `1px solid ${colors.sandDark}`, marginTop: '12px',
          paddingTop: '12px', paddingBottom: '8px',
          display: 'flex', flexDirection: 'column', gap: '4px',
        }}>
          {[{ name: 'IT Services', to: '/it' }, ...navLinks].map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              style={{
                ...navBtnStyle(isActive(link.to)),
                justifyContent: 'flex-start',
                width: '100%',
              }}
            >
              {link.name}
            </Link>
          ))}
          {/* Cart link in mobile menu */}
          <button
            onClick={() => { setMobileOpen(false); openCart(); }}
            style={{ ...navBtnStyle(false), justifyContent: 'flex-start', width: '100%', gap: '8px' }}
          >
            <svg width="18" height="18" viewBox="0 0 22 22" fill="none">
              <path d="M1 1h3l2 10h12l2-8H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="9" cy="18.5" r="1.8" fill="currentColor" />
              <circle cx="17" cy="18.5" r="1.8" fill="currentColor" />
            </svg>
            Cart{cartCount > 0 && ` (${cartCount})`}
          </button>

          {customer ? (
            <>
              <button
                onClick={() => setMobileUserOpen((o) => !o)}
                style={{ ...navBtnStyle(mobileUserOpen), justifyContent: 'flex-start', width: '100%', fontWeight: 600, gap: '6px' }}
              >
                {firstName ? `Hi, ${firstName}` : 'My Account'}
                <svg width="10" height="6" viewBox="0 0 10 6" fill="none"
                  style={{ transform: mobileUserOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', marginLeft: 'auto' }}>
                  <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              {mobileUserOpen && (
                <>
                  <Link to="/dashboard" onClick={() => { setMobileOpen(false); setMobileUserOpen(false); }}
                    style={{ ...navBtnStyle(isActive('/dashboard')), justifyContent: 'flex-start', width: '100%', paddingLeft: '28px' }}>
                    My Account
                  </Link>
                  <button onClick={handleLogout} style={{
                    ...navBtnStyle(false), justifyContent: 'flex-start', width: '100%', paddingLeft: '28px',
                  }}>
                    Sign out
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <Link to="/login" state={{ from: location.pathname }} onClick={() => setMobileOpen(false)}
                style={{ ...navBtnStyle(isActive('/login')), justifyContent: 'flex-start', width: '100%', fontWeight: 600 }}>
                Sign in
              </Link>
              <Link to="/bundles" onClick={() => setMobileOpen(false)}
                style={{
                  display: 'block', background: colors.ochre, color: colors.white,
                  fontFamily: "'DM Sans', sans-serif", fontSize: '14px', fontWeight: 600,
                  padding: '12px 16px', borderRadius: '8px', textDecoration: 'none',
                  marginTop: '4px', textAlign: 'center',
                }}>
                Get Started
              </Link>
            </>
          )}
        </div>
      )}
    </header>
    </>
  );
}

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { colors } from '../../constants/colors';
import { useCartStore } from '../../stores/cartStore';
import { useAuthStore } from '../../stores/authStore';
import CartItem from './CartItem';

const GST_RATE = 0.1;

export default function CartDrawer() {
  const { items, isOpen, closeCart, clearCart, getTotal, getItemCount } = useCartStore();
  const isAuthenticated = useAuthStore((s) => s.status === 'authenticated');
  const checkoutPath = isAuthenticated ? '/checkout' : '/signup';

  const subtotal = getTotal();
  const gst = subtotal * GST_RATE;
  const total = subtotal + gst;
  const itemCount = getItemCount();

  // Lock body scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeCart(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeCart]);

  return (
    <>
      <style>{`
        .cart-drawer {
          transform: translateX(100%);
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .cart-drawer.cart-drawer--open {
          transform: translateX(0);
        }
        .cart-overlay {
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.3s ease;
        }
        .cart-overlay.cart-overlay--visible {
          opacity: 1;
          pointer-events: auto;
        }
      `}</style>

      {/* Backdrop overlay */}
      <div
        className={`cart-overlay${isOpen ? ' cart-overlay--visible' : ''}`}
        onClick={closeCart}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(44,44,44,0.45)',
          zIndex: 400,
        }}
      />

      {/* Drawer panel */}
      <div
        className={`cart-drawer${isOpen ? ' cart-drawer--open' : ''}`}
        style={{
          position: 'fixed',
          top: 0, right: 0, bottom: 0,
          width: '420px',
          maxWidth: '100vw',
          background: colors.white,
          boxShadow: '-4px 0 40px rgba(0,0,0,0.15)',
          zIndex: 401,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 24px',
          borderBottom: `1px solid ${colors.sandDark}`,
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M1 1h2.5l1.75 8.75h10.5L17.5 5H5" stroke={colors.charcoal} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="8" cy="16.5" r="1.5" fill={colors.charcoal} />
              <circle cx="15" cy="16.5" r="1.5" fill={colors.charcoal} />
            </svg>
            <h2 style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontSize: '20px', fontWeight: 700,
              color: colors.charcoal, margin: 0,
            }}>
              Your Cart
            </h2>
            {itemCount > 0 && (
              <span style={{
                background: colors.ochre, color: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '12px', fontWeight: 700,
                padding: '2px 8px', borderRadius: '20px',
              }}>
                {itemCount}
              </span>
            )}
          </div>
          <button
            onClick={closeCart}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              padding: '6px', color: colors.slate,
              display: 'flex', alignItems: 'center',
            }}
            aria-label="Close cart"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Items list or empty state */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
          {items.length === 0 ? (
            <div style={{
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              height: '100%', gap: '16px',
              padding: '48px 0',
            }}>
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" style={{ opacity: 0.25 }}>
                <path d="M4 4h8l6 30h34l6-24H16" stroke={colors.charcoal} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="26" cy="54" r="5" stroke={colors.charcoal} strokeWidth="2.5" />
                <circle cx="48" cy="54" r="5" stroke={colors.charcoal} strokeWidth="2.5" />
              </svg>
              <p style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '16px', color: colors.slate,
                margin: 0, textAlign: 'center',
              }}>
                Your cart is empty
              </p>
              <p style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '13px', color: colors.slate,
                margin: 0, textAlign: 'center', opacity: 0.7,
              }}>
                Browse our plans and add services to get started.
              </p>
              <button
                onClick={closeCart}
                style={{
                  background: 'none',
                  border: `1.5px solid ${colors.ochre}`,
                  color: colors.ochre,
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: '14px', fontWeight: 600,
                  padding: '10px 20px', borderRadius: '8px',
                  cursor: 'pointer', marginTop: '8px',
                }}
              >
                Browse Plans
              </button>
            </div>
          ) : (
            <div>
              {items.map((item) => (
                <CartItem key={item.id} item={item} />
              ))}
              {/* Clear cart */}
              <button
                onClick={clearCart}
                style={{
                  background: 'none', border: 'none',
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: '12px', color: colors.slate,
                  cursor: 'pointer', padding: '12px 0',
                  textDecoration: 'underline',
                }}
              >
                Clear cart
              </button>
            </div>
          )}
        </div>

        {/* Footer: totals + actions */}
        {items.length > 0 && (
          <div style={{
            borderTop: `1px solid ${colors.sandDark}`,
            padding: '20px 24px',
            flexShrink: 0,
            background: colors.sand,
          }}>
            {/* Price breakdown */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '14px', color: colors.slate }}>
                  Subtotal
                </span>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '14px', color: colors.charcoal }}>
                  ${subtotal.toFixed(2)}/mo
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '14px', color: colors.slate }}>
                  GST (10%)
                </span>
                <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '14px', color: colors.charcoal }}>
                  ${gst.toFixed(2)}/mo
                </span>
              </div>
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                paddingTop: '10px', borderTop: `1px solid ${colors.sandDark}`,
              }}>
                <span style={{
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: '16px', fontWeight: 700, color: colors.charcoal,
                }}>
                  Total
                </span>
                <span style={{
                  fontFamily: "'Fraunces', Georgia, serif",
                  fontSize: '20px', fontWeight: 700, color: colors.charcoal,
                }}>
                  ${total.toFixed(2)}<span style={{ fontSize: '13px', fontWeight: 400, color: colors.slate }}>/mo</span>
                </span>
              </div>
            </div>

            {/* CTA buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <Link
                to={checkoutPath}
                onClick={closeCart}
                style={{
                  display: 'block', textAlign: 'center',
                  background: colors.ochre, color: colors.white,
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: '15px', fontWeight: 700,
                  padding: '14px 20px', borderRadius: '10px',
                  textDecoration: 'none',
                }}
              >
                Proceed to Checkout →
              </Link>
              <button
                onClick={closeCart}
                style={{
                  background: 'none',
                  border: `1.5px solid ${colors.sandDark}`,
                  color: colors.slate,
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: '14px', fontWeight: 500,
                  padding: '12px 20px', borderRadius: '10px',
                  cursor: 'pointer',
                }}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

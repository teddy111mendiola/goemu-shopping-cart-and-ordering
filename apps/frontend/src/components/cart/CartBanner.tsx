import { useEffect, useRef, useState } from 'react';
import { colors } from '../../constants/colors';
import { useCartStore } from '../../stores/cartStore';

export default function CartBanner() {
  const { getItemCount, getTotal, openCart } = useCartStore();
  const itemCount = getItemCount();
  const total = getTotal();

  // Animate the banner in/out and pulse on item add
  const [visible, setVisible] = useState(false);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    setVisible(itemCount > 0);
  }, [itemCount]);

  // Pulse the banner briefly when itemCount increases
  const prevCountRef = useRef(itemCount);
  useEffect(() => {
    if (itemCount > prevCountRef.current) {
      setPulse(true);
      const t = setTimeout(() => setPulse(false), 500);
      prevCountRef.current = itemCount;
      return () => clearTimeout(t);
    }
    prevCountRef.current = itemCount;
  }, [itemCount]);

  const gstInclusiveTotal = total * 1.1;

  return (
    <>
      <style>{`
        .cart-banner {
          transform: translateY(100%);
          opacity: 0;
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease;
          pointer-events: none;
        }
        .cart-banner--visible {
          transform: translateY(0);
          opacity: 1;
          pointer-events: auto;
        }
        .cart-banner--pulse {
          animation: cart-banner-pulse 0.5s ease;
        }
        @keyframes cart-banner-pulse {
          0%   { transform: translateY(0) scale(1); }
          30%  { transform: translateY(-4px) scale(1.01); }
          100% { transform: translateY(0) scale(1); }
        }
      `}</style>

      <div
        className={`cart-banner${visible ? ' cart-banner--visible' : ''}${pulse ? ' cart-banner--pulse' : ''}`}
        style={{
          position: 'fixed',
          bottom: 0, left: 0, right: 0,
          background: colors.charcoal,
          zIndex: 350,
          padding: '0 24px',
        }}
      >
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '60px',
          gap: '16px',
        }}>
          {/* Item count */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M1 1h2.5l1.75 8.75h10.5L17.5 5H5" stroke={colors.white} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="8" cy="16.5" r="1.5" fill={colors.white} />
              <circle cx="15" cy="16.5" r="1.5" fill={colors.white} />
            </svg>
            <span style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '14px', fontWeight: 500,
              color: colors.white,
            }}>
              <strong style={{ fontWeight: 700 }}>{itemCount}</strong>{' '}
              {itemCount === 1 ? 'item' : 'items'} in your cart
            </span>
          </div>

          {/* Total + CTA */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ textAlign: 'right' }}>
              <span style={{
                fontFamily: "'Fraunces', Georgia, serif",
                fontSize: '18px', fontWeight: 700,
                color: colors.white,
              }}>
                ${gstInclusiveTotal.toFixed(2)}
              </span>
              <span style={{
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '12px', color: 'rgba(255,255,255,0.6)',
                marginLeft: '4px',
              }}>
                /mo incl. GST
              </span>
            </div>

            <button
              onClick={openCart}
              style={{
                background: colors.ochre,
                border: 'none',
                color: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '14px', fontWeight: 700,
                padding: '10px 20px', borderRadius: '8px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              View Cart →
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

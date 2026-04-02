import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { colors } from '../constants/colors';
import { useIndustryStore } from '../stores/industryStore';
import { useCartStore } from '../stores/cartStore';
import { industries } from '../data/industries';
import { getITServicesApi } from '../api/products';
import type { Product } from '../types/products';
import type { CartItem } from '../types/cart';

const ACCENT = colors.eucalyptus;

export default function ITServicesPage() {
  const { selectedIndustry } = useIndustryStore();
  const industry = industries[selectedIndustry];
  const { addItem, openCart } = useCartStore();

  const [services, setServices] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getITServicesApi()
      .then((data) => {
        if (!cancelled) setServices(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || 'Failed to load IT services');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleAddToCart = useCallback((service: Product) => {
    const cartId = `it-${service.id}`;
    const item: Omit<CartItem, 'quantity'> = {
      id: cartId,
      type: 'IT_SERVICES',
      name: service.name,
      price: service.price,
      metadata: {
        splynxTariffId: String(service.id),
        ...(service.description ? { description: service.description } : {}),
      },
    };
    if (addedIds.has(cartId)) {
      openCart();
      return;
    }
    addItem(item);
    setAddedIds((prev) => new Set(prev).add(cartId));
    setTimeout(() => {
      setAddedIds((prev) => {
        const next = new Set(prev);
        next.delete(cartId);
        return next;
      });
    }, 1500);
  }, [addItem, openCart, addedIds]);

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @keyframes industryFadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      {/* Hero */}
      <section
        style={{
          background: `linear-gradient(135deg, ${colors.sand} 0%, ${colors.sandDark} 100%)`,
          padding: '72px 24px 80px',
        }}
      >
        <div style={{ maxWidth: '960px', margin: '0 auto', textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              background: `${ACCENT}15`,
              color: ACCENT,
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '13px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              padding: '6px 16px',
              borderRadius: '100px',
              marginBottom: '20px',
            }}
          >
            🖥️ IT Services
          </span>
          <h1
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: 'clamp(32px, 4.5vw, 56px)',
              fontWeight: 700,
              color: colors.charcoal,
              lineHeight: 1.15,
              marginBottom: '16px',
            }}
          >
            Managed IT Services for Business
          </h1>
          <p
            key={selectedIndustry}
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '17px',
              color: colors.slate,
              maxWidth: '620px',
              margin: '0 auto',
              lineHeight: 1.6,
              animation: 'industryFadeIn 0.3s ease',
            }}
          >
            {industry.itPitch}
          </p>
        </div>
      </section>

      {/* Services */}
      <section style={{ background: colors.sand, padding: '64px 24px' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          {loading && (
            <div style={{ textAlign: 'center', padding: '80px 0', color: colors.slate, fontSize: '15px' }}>
              Loading IT services…
            </div>
          )}

          {error && !loading && (
            <div
              style={{
                textAlign: 'center',
                padding: '60px 24px',
                background: '#FFF5F5',
                border: '1px solid #FEB2B2',
                borderRadius: '12px',
              }}
            >
              <p style={{ color: '#C53030', fontSize: '15px', marginBottom: '16px' }}>{error}</p>
              <button
                onClick={() => window.location.reload()}
                style={{
                  background: ACCENT,
                  color: colors.white,
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 24px',
                  fontFamily: "'DM Sans', sans-serif",
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && services.length === 0 && (
            <div style={{ textAlign: 'center', padding: '80px 0', color: colors.slate, fontSize: '15px' }}>
              <p style={{ marginBottom: '12px' }}>No IT services available right now.</p>
              <Link
                to="/contact"
                style={{ color: ACCENT, fontWeight: 600, textDecoration: 'none' }}
              >
                Contact us to discuss your IT needs →
              </Link>
            </div>
          )}

          {!loading && !error && services.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '24px',
              }}
            >
              {services.map((service) => {
                const cartId = `it-${service.id}`;
                const isAdded = addedIds.has(cartId);

                return (
                  <div
                    key={service.id}
                    style={{
                      background: colors.white,
                      borderRadius: '16px',
                      padding: '28px 24px',
                      boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
                      border: `1px solid ${colors.sandDark}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      <span
                        style={{
                          fontSize: '22px',
                          background: `${ACCENT}15`,
                          borderRadius: '10px',
                          width: '44px',
                          height: '44px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        🖥️
                      </span>
                      <h3
                        style={{
                          fontFamily: "'DM Sans', sans-serif",
                          fontSize: '17px',
                          fontWeight: 700,
                          color: colors.charcoal,
                          margin: 0,
                          lineHeight: 1.3,
                        }}
                      >
                        {service.name}
                      </h3>
                    </div>

                    {service.description && (
                      <p
                        style={{
                          fontFamily: "'DM Sans', sans-serif",
                          fontSize: '14px',
                          color: colors.slate,
                          lineHeight: 1.55,
                          margin: 0,
                          flex: 1,
                        }}
                      >
                        {service.description}
                      </p>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        marginTop: 'auto',
                        paddingTop: '12px',
                        borderTop: `1px solid ${colors.sandDark}`,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontFamily: "'Fraunces', serif",
                            fontSize: '26px',
                            fontWeight: 700,
                            color: colors.charcoal,
                          }}
                        >
                          ${service.price}
                        </span>
                        <span
                          style={{
                            fontFamily: "'DM Sans', sans-serif",
                            fontSize: '13px',
                            color: colors.slate,
                            marginLeft: '4px',
                          }}
                        >
                          /mo
                        </span>
                      </div>
                      <button
                        onClick={() => handleAddToCart(service)}
                        style={{
                          background: isAdded ? colors.eucalyptus : ACCENT,
                          color: colors.white,
                          border: 'none',
                          borderRadius: '8px',
                          padding: '10px 20px',
                          fontFamily: "'DM Sans', sans-serif",
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {isAdded ? '✓ Added' : 'Add to Cart'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Bottom CTA */}
      <section
        style={{
          background: colors.white,
          padding: '56px 24px',
          textAlign: 'center',
          borderTop: `1px solid ${colors.sandDark}`,
        }}
      >
        <div style={{ maxWidth: '560px', margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: '28px',
              fontWeight: 700,
              color: colors.charcoal,
              marginBottom: '12px',
            }}
          >
            Need a custom IT solution?
          </h2>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '15px',
              color: colors.slate,
              marginBottom: '28px',
              lineHeight: 1.6,
            }}
          >
            Our team can build a tailored IT support package for your business.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              to="/contact"
              style={{
                background: ACCENT,
                color: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '15px',
                fontWeight: 600,
                padding: '12px 28px',
                borderRadius: '8px',
                textDecoration: 'none',
              }}
            >
              Talk to Us
            </Link>
            <Link
              to="/bundles"
              style={{
                background: 'transparent',
                color: colors.charcoal,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '15px',
                fontWeight: 500,
                padding: '12px 28px',
                borderRadius: '8px',
                border: `1.5px solid ${colors.sandDark}`,
                textDecoration: 'none',
              }}
            >
              View Bundles
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

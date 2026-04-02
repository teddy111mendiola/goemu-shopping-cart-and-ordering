import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { colors } from '../constants/colors';
import { useIndustryStore } from '../stores/industryStore';
import { useCartStore } from '../stores/cartStore';
import { industries } from '../data/industries';
import {
  getNBNPlansApi,
  getMobilePlansApi,
  getCloudTalkPlansApi,
  getITServicesApi,
} from '../api/products';
import type { Product } from '../types/products';
import type { CartItem, ProductType } from '../types/cart';

// ─── Bundle Definitions ───────────────────────────────────────────────────────

interface BundleItem {
  type: ProductType;
  label: string;
  icon: string;
  accentColor: string;
  plan: Product | null;
}

interface BundleDefinition {
  id: string;
  name: string;
  tagline: string;
  discountPct: number;
  types: ProductType[];
}

const BUNDLE_DEFS: BundleDefinition[] = [
  {
    id: 'business-essentials',
    name: 'Business Essentials',
    tagline: 'Fast internet with managed IT support — the foundation of a productive business.',
    discountPct: 10,
    types: ['NBN', 'IT_SERVICES'],
  },
  {
    id: 'connected-business',
    name: 'Connected Business',
    tagline: 'Reliable internet and mobile, keeping your team connected wherever they are.',
    discountPct: 10,
    types: ['NBN', 'MOBILE'],
  },
  {
    id: 'full-comms',
    name: 'Full Communications Suite',
    tagline: 'Internet, mobile, and a cloud phone system — everything your team needs to communicate.',
    discountPct: 15,
    types: ['NBN', 'MOBILE', 'CLOUDTALK'],
  },
  {
    id: 'complete-bundle',
    name: 'Complete Business Bundle',
    tagline: 'All four services under one roof — one bill, one support team, maximum savings.',
    discountPct: 20,
    types: ['NBN', 'MOBILE', 'CLOUDTALK', 'IT_SERVICES'],
  },
];

const TYPE_META: Record<ProductType, { label: string; icon: string; accentColor: string }> = {
  NBN: { label: 'Internet (NBN)', icon: '📡', accentColor: colors.ochre },
  MOBILE: { label: 'Mobile', icon: '📱', accentColor: '#3B7DD8' },
  CLOUDTALK: { label: 'CloudTalk', icon: '☎️', accentColor: '#7B5EA7' },
  IT_SERVICES: { label: 'IT Services', icon: '🖥️', accentColor: colors.eucalyptus },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function cheapest(plans: Product[]): Product | null {
  if (plans.length === 0) return null;
  return plans.reduce((min, p) => (p.price < min.price ? p : min), plans[0]);
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function BundlesPage() {
  const { selectedIndustry } = useIndustryStore();
  const industry = industries[selectedIndustry];
  const { addItem, openCart } = useCartStore();

  const [plansByType, setPlansByType] = useState<Record<ProductType, Product[]>>({
    NBN: [],
    MOBILE: [],
    CLOUDTALK: [],
    IT_SERVICES: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedBundles, setAddedBundles] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      getNBNPlansApi(),
      getMobilePlansApi(),
      getCloudTalkPlansApi(),
      getITServicesApi(),
    ])
      .then(([nbn, mobile, cloudtalk, it]) => {
        if (!cancelled) {
          setPlansByType({ NBN: nbn, MOBILE: mobile, CLOUDTALK: cloudtalk, IT_SERVICES: it });
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || 'Failed to load plan data');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  function buildBundleItems(def: BundleDefinition): BundleItem[] {
    return def.types.map((type) => ({
      type,
      ...TYPE_META[type],
      plan: cheapest(plansByType[type]),
    }));
  }

  function bundleTotal(items: BundleItem[]): number {
    return items.reduce((sum, item) => sum + (item.plan?.price ?? 0), 0);
  }

  function bundlePrice(items: BundleItem[], discountPct: number): number {
    return Math.round(bundleTotal(items) * (1 - discountPct / 100));
  }

  function handleAddBundle(def: BundleDefinition) {
    if (addedBundles.has(def.id)) {
      openCart();
      return;
    }

    const items = buildBundleItems(def);
    const discount = 1 - def.discountPct / 100;

    items.forEach((item) => {
      if (!item.plan) return;
      const discountedPrice = Math.round(item.plan.price * discount);
      const cartItem: Omit<CartItem, 'quantity'> = {
        id: `bundle-${def.id}-${item.type.toLowerCase()}-${item.plan.id}`,
        type: item.type,
        name: item.plan.name,
        price: discountedPrice,
        metadata: {
          bundle: def.name,
          savings: `${def.discountPct}% off`,
        },
      };
      addItem(cartItem);
    });

    setAddedBundles((prev) => new Set(prev).add(def.id));
    setTimeout(() => {
      setAddedBundles((prev) => {
        const next = new Set(prev);
        next.delete(def.id);
        return next;
      });
    }, 2000);
  }

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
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
              background: `${colors.ochre}15`,
              color: colors.ochre,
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
            🎁 Build Your Bundle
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
            {industry.hero.headline}
          </h1>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '17px',
              color: colors.slate,
              maxWidth: '640px',
              margin: '0 auto',
              lineHeight: 1.6,
            }}
          >
            Bundle your services and save up to 20%. One bill, one support team, no lock-in.
          </p>
        </div>
      </section>

      {/* Bundles */}
      <section style={{ background: colors.sand, padding: '64px 24px' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          {loading && (
            <div style={{ textAlign: 'center', padding: '80px 0', color: colors.slate, fontSize: '15px' }}>
              Loading bundle pricing…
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
                  background: colors.ochre,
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

          {!loading && !error && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              {BUNDLE_DEFS.map((def) => {
                const items = buildBundleItems(def);
                const hasAllPlans = items.every((item) => item.plan !== null);
                const total = bundleTotal(items);
                const discounted = bundlePrice(items, def.discountPct);
                const savings = total - discounted;
                const isAdded = addedBundles.has(def.id);

                return (
                  <div
                    key={def.id}
                    style={{
                      background: colors.white,
                      borderRadius: '20px',
                      padding: '32px',
                      boxShadow: '0 2px 20px rgba(0,0,0,0.07)',
                      border: `1px solid ${colors.sandDark}`,
                    }}
                  >
                    {/* Bundle header */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '16px',
                        flexWrap: 'wrap',
                        marginBottom: '20px',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: '200px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                          <h2
                            style={{
                              fontFamily: "'Fraunces', serif",
                              fontSize: '22px',
                              fontWeight: 700,
                              color: colors.charcoal,
                              margin: 0,
                            }}
                          >
                            {def.name}
                          </h2>
                          <span
                            style={{
                              background: `${colors.ochre}15`,
                              color: colors.ochre,
                              fontSize: '12px',
                              fontWeight: 700,
                              padding: '3px 10px',
                              borderRadius: '100px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Save {def.discountPct}%
                          </span>
                        </div>
                        <p
                          style={{
                            fontFamily: "'DM Sans', sans-serif",
                            fontSize: '14px',
                            color: colors.slate,
                            margin: 0,
                            lineHeight: 1.55,
                            maxWidth: '480px',
                          }}
                        >
                          {def.tagline}
                        </p>
                      </div>

                      {/* Pricing */}
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        {hasAllPlans ? (
                          <>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', justifyContent: 'flex-end' }}>
                              <span
                                style={{
                                  fontFamily: "'DM Sans', sans-serif",
                                  fontSize: '14px',
                                  color: colors.slate,
                                  textDecoration: 'line-through',
                                }}
                              >
                                {formatCurrency(total)}/mo
                              </span>
                              <span
                                style={{
                                  fontFamily: "'Fraunces', serif",
                                  fontSize: '32px',
                                  fontWeight: 700,
                                  color: colors.charcoal,
                                  lineHeight: 1,
                                }}
                              >
                                {formatCurrency(discounted)}
                              </span>
                              <span
                                style={{
                                  fontFamily: "'DM Sans', sans-serif",
                                  fontSize: '14px',
                                  color: colors.slate,
                                }}
                              >
                                /mo
                              </span>
                            </div>
                            <p
                              style={{
                                fontFamily: "'DM Sans', sans-serif",
                                fontSize: '13px',
                                color: colors.eucalyptus,
                                fontWeight: 600,
                                margin: '4px 0 0',
                              }}
                            >
                              You save {formatCurrency(savings)}/mo
                            </p>
                          </>
                        ) : (
                          <span
                            style={{
                              fontFamily: "'DM Sans', sans-serif",
                              fontSize: '14px',
                              color: colors.slate,
                            }}
                          >
                            Pricing unavailable
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Included plans */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                        gap: '12px',
                        marginBottom: '24px',
                      }}
                    >
                      {items.map((item) => (
                        <div
                          key={item.type}
                          style={{
                            background: colors.sand,
                            borderRadius: '12px',
                            padding: '14px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '18px',
                              background: `${item.accentColor}15`,
                              borderRadius: '8px',
                              width: '36px',
                              height: '36px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {item.icon}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <p
                              style={{
                                fontFamily: "'DM Sans', sans-serif",
                                fontSize: '12px',
                                fontWeight: 600,
                                color: item.accentColor,
                                margin: '0 0 2px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.04em',
                              }}
                            >
                              {item.label}
                            </p>
                            {item.plan ? (
                              <>
                                <p
                                  style={{
                                    fontFamily: "'DM Sans', sans-serif",
                                    fontSize: '13px',
                                    fontWeight: 600,
                                    color: colors.charcoal,
                                    margin: '0 0 1px',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {item.plan.name}
                                </p>
                                <p
                                  style={{
                                    fontFamily: "'DM Sans', sans-serif",
                                    fontSize: '12px',
                                    color: colors.slate,
                                    margin: 0,
                                  }}
                                >
                                  {formatCurrency(item.plan.price)}/mo
                                </p>
                              </>
                            ) : (
                              <p
                                style={{
                                  fontFamily: "'DM Sans', sans-serif",
                                  fontSize: '12px',
                                  color: colors.slate,
                                  margin: 0,
                                }}
                              >
                                Unavailable
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* CTA */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => handleAddBundle(def)}
                        disabled={!hasAllPlans}
                        style={{
                          background: isAdded ? colors.eucalyptus : colors.ochre,
                          color: colors.white,
                          border: 'none',
                          borderRadius: '10px',
                          padding: '12px 28px',
                          fontFamily: "'DM Sans', sans-serif",
                          fontSize: '14px',
                          fontWeight: 600,
                          cursor: hasAllPlans ? 'pointer' : 'not-allowed',
                          opacity: hasAllPlans ? 1 : 0.5,
                          transition: 'all 0.2s ease',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {isAdded ? '✓ Bundle Added to Cart' : 'Add Bundle to Cart'}
                      </button>
                      <span
                        style={{
                          fontFamily: "'DM Sans', sans-serif",
                          fontSize: '13px',
                          color: colors.slate,
                        }}
                      >
                        No lock-in · Cancel anytime
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Custom bundle prompt */}
      <section
        style={{
          background: `linear-gradient(135deg, ${colors.charcoal} 0%, #3a3a3a 100%)`,
          padding: '64px 24px',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: '580px', margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: '28px',
              fontWeight: 700,
              color: colors.white,
              marginBottom: '12px',
            }}
          >
            Want a custom bundle?
          </h2>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '15px',
              color: 'rgba(255,255,255,0.72)',
              marginBottom: '28px',
              lineHeight: 1.6,
            }}
          >
            Our team can build a package tailored to your specific needs. No pressure, no lock-in.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              to="/contact"
              style={{
                background: colors.ochre,
                color: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '15px',
                fontWeight: 600,
                padding: '12px 28px',
                borderRadius: '8px',
                textDecoration: 'none',
              }}
            >
              Talk to Our Team
            </Link>
            <Link
              to="/"
              style={{
                background: 'transparent',
                color: 'rgba(255,255,255,0.85)',
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '15px',
                fontWeight: 500,
                padding: '12px 28px',
                borderRadius: '8px',
                border: '1.5px solid rgba(255,255,255,0.25)',
                textDecoration: 'none',
              }}
            >
              Back to Home
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

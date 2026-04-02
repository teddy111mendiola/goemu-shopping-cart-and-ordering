/**
 * CheckoutPage — Authenticated Returning Customer Checkout
 *
 * Flow:
 *   1. Guard: if cart is empty, redirect to /
 *   2. Two-column layout: cart summary (left) + payment form (right)
 *   3. Payment: createPaymentMethod → createOrderApi → createPaymentIntentApi → confirmCardPayment
 *   4. Success screen with order number
 *
 * Requires: authenticated session with stripeCustomerId (from /signup wizard)
 * Route: /checkout (ProtectedRoute)
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { useCartStore } from '../stores/cartStore';
import { createOrderApi } from '../api/orders';
import { createPaymentIntentApi, getPaymentMethodApi } from '../api/payments';
import type { PaymentMethodResponse } from '../api/payments';
import type { CartItem } from '../types/cart';

// ─── Stripe init ─────────────────────────────────────────────────────────────

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string);

// ─── Design tokens ───────────────────────────────────────────────────────────

const colors = {
  ochre: '#C4652E',
  eucalyptus: '#4A7C59',
  sand: '#F5F1EB',
  sandDark: '#E8E2D9',
  charcoal: '#2C2C2C',
  slate: '#5A5A5A',
  white: '#FFFFFF',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function cartItemsToOrderItems(items: CartItem[]) {
  return items.map(({ name, price, quantity, metadata }) => ({
    name,
    price,
    quantity,
    ...(metadata ? { metadata } : {}),
  }));
}

const brandLabel = (brand: string) =>
  ({ visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover' }[brand] ??
    brand.charAt(0).toUpperCase() + brand.slice(1));

// ─── Cart Summary (left column) ───────────────────────────────────────────────

function CartSummary({ items, onBack }: { items: CartItem[]; onBack: () => void }) {
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const gst = subtotal * 0.1;
  const total = subtotal + gst;

  return (
    <div style={styles.panel}>
      <h2 style={styles.panelHeading}>Order Summary</h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
        {items.map((item) => (
          <div key={item.id} style={styles.itemRow}>
            <div style={{ flex: 1 }}>
              <div style={styles.itemName}>{item.name}</div>
              <div style={styles.itemMeta}>
                {item.type} · Qty {item.quantity}
              </div>
            </div>
            <div style={styles.itemPrice}>${(item.price * item.quantity).toFixed(2)}/mo</div>
          </div>
        ))}
      </div>

      <div style={styles.totalsBox}>
        <div style={styles.totalRow}>
          <span style={{ color: colors.slate }}>Subtotal</span>
          <span>${subtotal.toFixed(2)}/mo</span>
        </div>
        <div style={styles.totalRow}>
          <span style={{ color: colors.slate }}>GST (10%)</span>
          <span>${gst.toFixed(2)}/mo</span>
        </div>
        <div
          style={{
            ...styles.totalRow,
            borderTop: `1px solid ${colors.sandDark}`,
            paddingTop: '12px',
            marginTop: '4px',
          }}
        >
          <span style={{ fontWeight: 700, color: colors.charcoal }}>Total</span>
          <span
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontSize: '20px',
              fontWeight: 700,
            }}
          >
            ${total.toFixed(2)}
            <span style={{ fontSize: '13px', fontWeight: 400, color: colors.slate }}>/mo</span>
          </span>
        </div>
      </div>

      <button onClick={onBack} style={styles.backBtn}>
        ← Back to Cart
      </button>
    </div>
  );
}

// ─── Payment Form Inner (right column — needs Stripe hooks) ───────────────────

function PaymentFormInner({
  items,
  onSuccess,
}: {
  items: CartItem[];
  onSuccess: (orderNumber: string) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();

  // Saved payment method state
  const [savedMethod, setSavedMethod] = useState<PaymentMethodResponse | null>(null);
  const [loadingMethod, setLoadingMethod] = useState(true);
  const [useNewCard, setUseNewCard] = useState(false);

  // Form state
  const [billingName, setBillingName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = subtotal * 1.1; // inc. GST

  // Load saved payment method on mount
  useEffect(() => {
    getPaymentMethodApi()
      .then(setSavedMethod)
      .catch(() => setUseNewCard(true)) // fallback: show card form
      .finally(() => setLoadingMethod(false));
  }, []);

  const usingSavedCard = !!(savedMethod?.hasMethod && !useNewCard);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe) return;

    setLoading(true);
    setError(null);
    setCardError(null);

    try {
      let paymentMethodId: string;

      if (usingSavedCard) {
        // ── Saved card path — use the stored Stripe PaymentMethod ID ──
        if (!savedMethod?.paymentMethodId) {
          setError('Saved card not available. Please use a different card.');
          setLoading(false);
          return;
        }
        paymentMethodId = savedMethod.paymentMethodId;
      } else {
        // ── New card path — tokenise card client-side ──
        if (!elements) return;
        const card = elements.getElement(CardElement);
        if (!card) return;

        const { paymentMethod, error: pmError } = await stripe.createPaymentMethod({
          type: 'card',
          card,
          billing_details: { name: billingName },
        });

        if (pmError) {
          setCardError(pmError.message ?? 'Card declined. Please try another card.');
          setLoading(false);
          return;
        }
        if (!paymentMethod) {
          setCardError('Card tokenisation failed. Please try again.');
          setLoading(false);
          return;
        }
        paymentMethodId = paymentMethod.id;
      }

      // Create order
      let orderResult;
      try {
        orderResult = await createOrderApi({
          productType: items[0].type,
          items: cartItemsToOrderItems(items),
        });
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to create order. Please try again.');
        setLoading(false);
        return;
      }

      // Create payment intent
      let intentResult;
      try {
        intentResult = await createPaymentIntentApi({ orderId: orderResult.order.id });
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : 'Failed to initialise payment. Please try again.'
        );
        setLoading(false);
        return;
      }

      // Confirm card payment
      const { error: confirmError } = await stripe.confirmCardPayment(intentResult.clientSecret, {
        payment_method: paymentMethodId,
      });

      if (confirmError) {
        setCardError(confirmError.message ?? 'Payment failed. Please try again.');
        setLoading(false);
        return;
      }

      onSuccess(orderResult.order.orderNumber);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Payment failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div style={styles.panel}>
      <h2 style={styles.panelHeading}>Payment</h2>
      <p style={styles.subheading}>Billed monthly — A${total.toFixed(2)}/mo including GST.</p>

      {error && (
        <div style={styles.errorBanner} role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {loadingMethod ? (
          <p style={{ fontSize: '14px', color: colors.slate, fontFamily: "'DM Sans', sans-serif", margin: '0 0 20px' }}>
            Loading payment details…
          </p>
        ) : usingSavedCard ? (
          /* ── Saved card chip ── */
          <div style={styles.field}>
            <label style={styles.label}>Payment method</label>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '14px 16px',
                background: colors.sand,
                borderRadius: '10px',
                marginBottom: '8px',
              }}
            >
              <span style={{ fontSize: '22px' }}>💳</span>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: colors.charcoal, fontFamily: "'DM Sans', sans-serif" }}>
                  {brandLabel(savedMethod!.card!.brand)} •••• {savedMethod!.card!.last4}
                </div>
                <div style={{ fontSize: '12px', color: colors.slate, marginTop: '2px', fontFamily: "'DM Sans', sans-serif" }}>
                  Expires {String(savedMethod!.card!.expMonth).padStart(2, '0')}/{String(savedMethod!.card!.expYear).slice(-2)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUseNewCard(true)}
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: '13px', color: colors.slate, fontFamily: "'DM Sans', sans-serif", textAlign: 'left' }}
            >
              Use a different card →
            </button>
          </div>
        ) : (
          /* ── New card form ── */
          <>
            <div style={styles.field}>
              <label htmlFor="billingName" style={styles.label}>
                Name on card
              </label>
              <input
                id="billingName"
                type="text"
                autoComplete="cc-name"
                placeholder="Jane Smith"
                value={billingName}
                onChange={(e) => setBillingName(e.target.value)}
                required
                style={styles.input}
              />
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Card details</label>
              <div
                style={{
                  padding: '14px 16px',
                  border: `2px solid ${cardError ? colors.ochre : colors.sandDark}`,
                  borderRadius: '8px',
                  background: colors.white,
                }}
              >
                <CardElement
                  options={{
                    style: {
                      base: {
                        fontSize: '15px',
                        color: colors.charcoal,
                        fontFamily: "'DM Sans', system-ui, sans-serif",
                        '::placeholder': { color: '#9CA3AF' },
                      },
                      invalid: { color: colors.ochre },
                    },
                  }}
                />
              </div>
              {cardError && (
                <span style={styles.fieldError} role="alert">
                  {cardError}
                </span>
              )}
              <p style={{ fontSize: '12px', color: colors.slate, marginTop: '8px', fontFamily: "'DM Sans', sans-serif" }}>
                Test card: 4242 4242 4242 4242 · any future date · any CVC
              </p>
            </div>

            {savedMethod?.hasMethod && (
              <button
                type="button"
                onClick={() => { setUseNewCard(false); setCardError(null); }}
                style={{ background: 'none', border: 'none', padding: '0 0 16px', cursor: 'pointer', fontSize: '13px', color: colors.slate, fontFamily: "'DM Sans', sans-serif", display: 'block' }}
              >
                ← Use my saved card
              </button>
            )}
          </>
        )}

        <button
          type="submit"
          disabled={loading || !stripe || loadingMethod}
          style={{
            ...styles.btn,
            opacity: loading || !stripe || loadingMethod ? 0.7 : 1,
            cursor: loading || !stripe || loadingMethod ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Processing…' : `Pay A$${total.toFixed(2)} →`}
        </button>
      </form>
    </div>
  );
}

// ─── Success State ────────────────────────────────────────────────────────────

function SuccessPanel({ orderNumber }: { orderNumber: string }) {
  const navigate = useNavigate();
  return (
    <div style={styles.successPanel}>
      <div style={styles.successIcon}>✓</div>
      <h1
        style={{
          fontFamily: "'Fraunces', Georgia, serif",
          fontSize: '28px',
          fontWeight: 600,
          color: colors.charcoal,
          margin: '0 0 16px',
        }}
      >
        Payment Successful!
      </h1>
      <div style={styles.orderBadge}>Order #{orderNumber}</div>
      <p
        style={{
          fontFamily: "'DM Sans', system-ui, sans-serif",
          fontSize: '15px',
          color: colors.slate,
          margin: '0 0 28px',
          lineHeight: 1.5,
        }}
      >
        Your order has been received and is being processed.
      </p>
      <button onClick={() => navigate('/orders')} style={styles.btn}>
        View My Orders →
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CheckoutPage() {
  const { items, clearCart, closeCart } = useCartStore();
  const navigate = useNavigate();
  const [view, setView] = useState<'checkout' | 'success'>('checkout');
  const [orderNumber, setOrderNumber] = useState('');

  // Guard: redirect to / if cart is empty (skip after success to avoid redirect on clearCart)
  useEffect(() => {
    if (items.length === 0 && view === 'checkout') {
      navigate('/');
    }
  }, [items, navigate, view]);

  const handleSuccess = (number: string) => {
    clearCart();
    setOrderNumber(number);
    setView('success');
  };

  const handleBack = () => {
    closeCart();
    navigate(-1);
  };

  return (
    <div style={styles.page}>
      <Link to="/" style={styles.logoLink}>
        <img
          src="/logo-light.png"
          alt="GoEmu"
          height={52}
          style={{ height: 52, width: 'auto', objectFit: 'contain', display: 'block', maxWidth: 180 }}
        />
      </Link>

      {view === 'success' ? (
        <SuccessPanel orderNumber={orderNumber} />
      ) : (
        <div style={styles.columns}>
          <CartSummary items={items} onBack={handleBack} />
          <Elements stripe={stripePromise}>
            <PaymentFormInner items={items} onSuccess={handleSuccess} />
          </Elements>
        </div>
      )}
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: colors.sand,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '32px 16px 48px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  logoLink: {
    textDecoration: 'none',
    marginBottom: '28px',
  },
  columns: {
    display: 'flex',
    gap: '24px',
    width: '100%',
    maxWidth: '960px',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
  },
  panel: {
    flex: '1 1 340px',
    backgroundColor: colors.white,
    borderRadius: '16px',
    padding: '36px 32px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.07)',
  },
  successPanel: {
    backgroundColor: colors.white,
    borderRadius: '16px',
    padding: '48px 36px',
    width: '100%',
    maxWidth: '480px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.07)',
    textAlign: 'center',
  },
  successIcon: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    background: '#EEF6F1',
    color: '#15803D',
    fontSize: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 24px',
    fontWeight: 700,
  },
  orderBadge: {
    display: 'inline-block',
    background: '#EEF6F1',
    color: '#15803D',
    borderRadius: '20px',
    padding: '6px 20px',
    fontSize: '15px',
    fontWeight: 700,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    marginBottom: '16px',
  },
  panelHeading: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '24px',
    fontWeight: 600,
    color: colors.charcoal,
    margin: '0 0 8px',
    letterSpacing: '-0.3px',
  },
  subheading: {
    fontFamily: "'DM Sans', system-ui, sans-serif",
    fontSize: '15px',
    color: colors.slate,
    margin: '0 0 24px',
    lineHeight: 1.5,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    marginBottom: '18px',
  },
  label: {
    fontSize: '14px',
    fontWeight: 600,
    color: colors.charcoal,
    marginBottom: '6px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  input: {
    padding: '12px 16px',
    border: `2px solid ${colors.sandDark}`,
    borderRadius: '8px',
    fontSize: '15px',
    color: colors.charcoal,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    outline: 'none',
    backgroundColor: colors.white,
    boxSizing: 'border-box',
    width: '100%',
  },
  fieldError: {
    fontSize: '13px',
    color: colors.ochre,
    marginTop: '5px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  errorBanner: {
    backgroundColor: '#FEF2EE',
    border: `1px solid ${colors.ochre}`,
    borderRadius: '8px',
    padding: '12px 16px',
    marginBottom: '20px',
    fontSize: '14px',
    color: colors.ochre,
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  btn: {
    display: 'block',
    width: '100%',
    padding: '14px',
    backgroundColor: colors.ochre,
    color: colors.white,
    border: 'none',
    borderRadius: '8px',
    fontSize: '15px',
    fontWeight: 700,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    cursor: 'pointer',
    textDecoration: 'none',
    textAlign: 'center',
    transition: 'background-color 0.15s ease',
    boxSizing: 'border-box',
  },
  backBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14px',
    color: colors.slate,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    padding: 0,
  },
  itemRow: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 16px',
    background: colors.sand,
    borderRadius: '10px',
    gap: '12px',
  },
  itemName: {
    fontSize: '14px',
    fontWeight: 600,
    color: colors.charcoal,
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  itemMeta: {
    fontSize: '12px',
    color: colors.slate,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    marginTop: '2px',
  },
  itemPrice: {
    fontSize: '14px',
    fontWeight: 700,
    color: colors.charcoal,
    fontFamily: "'DM Sans', system-ui, sans-serif",
    whiteSpace: 'nowrap',
  },
  totalsBox: {
    background: colors.sand,
    borderRadius: '10px',
    padding: '16px 20px',
    marginBottom: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  totalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '14px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
    color: colors.charcoal,
  },
};

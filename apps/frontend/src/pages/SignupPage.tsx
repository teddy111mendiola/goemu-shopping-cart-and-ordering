/**
 * SignupPage — Full New-Customer Onboarding Wizard
 *
 * Steps:
 *   1. review   — cart summary (read-only)
 *   2. details  — name, email, phone, address (Zod validation)
 *   3. payment  — Stripe Elements card input
 *   4. complete — success screen + order number
 *
 * Triggered from CartDrawer "Proceed to Checkout" when unauthenticated.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { useCartStore } from '../stores/cartStore';
import { useAuthStore } from '../stores/authStore';
import { signupApi, checkEmailApi } from '../api/signup';
import type { CartItem } from '../types/cart';

// ─── Stripe init ─────────────────────────────────────────────────────────────

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string);

// ─── Design tokens ───────────────────────────────────────────────────────────

const colors = {
  ochre: '#C4652E',
  ochreLight: '#F5EDE7',
  eucalyptus: '#4A7C59',
  sand: '#F5F1EB',
  sandDark: '#E8E2D9',
  charcoal: '#2C2C2C',
  slate: '#5A5A5A',
  white: '#FFFFFF',
  errorBg: '#FEF2EE',
  successBg: '#EEF6F1',
  successGreen: '#15803D',
};

// ─── Types ────────────────────────────────────────────────────────────────────

type Step = 'review' | 'details' | 'payment' | 'complete';

interface DetailsFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string;
  suburb: string;
  state: string;
  postcode: string;
  password: string;
  confirmPassword: string;
}

// ─── Zod schema ───────────────────────────────────────────────────────────────

const detailsSchema = z
  .object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    email: z.string().min(1, 'Email is required').email('Invalid email address'),
    phone: z.string().min(1, 'Phone number is required'),
    address: z.string().optional(),
    suburb: z.string().min(1, 'Suburb is required'),
    state: z.string().min(1, 'State is required'),
    postcode: z.string().min(4, 'Postcode is required'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

// ─── Step Progress Bar ────────────────────────────────────────────────────────

const STEPS: { key: Step; label: string }[] = [
  { key: 'review', label: 'Review' },
  { key: 'details', label: 'Your Details' },
  { key: 'payment', label: 'Payment' },
  { key: 'complete', label: 'Complete' },
];

function StepBar({ current }: { current: Step }) {
  const idx = STEPS.findIndex((s) => s.key === current);
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 0,
        marginBottom: '32px',
      }}
    >
      {STEPS.map((s, i) => {
        const done = i < idx;
        const active = i === idx;
        return (
          <React.Fragment key={s.key}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: done
                    ? colors.eucalyptus
                    : active
                    ? colors.ochre
                    : colors.sandDark,
                  color: done || active ? colors.white : colors.slate,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  fontWeight: 700,
                  fontFamily: "'DM Sans', sans-serif",
                  transition: 'background 0.2s',
                }}
              >
                {done ? '✓' : i + 1}
              </div>
              <span
                style={{
                  fontSize: '11px',
                  fontFamily: "'DM Sans', sans-serif",
                  color: active ? colors.ochre : done ? colors.eucalyptus : colors.slate,
                  fontWeight: active ? 700 : 400,
                  whiteSpace: 'nowrap',
                }}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                style={{
                  width: '48px',
                  height: '2px',
                  background: done ? colors.eucalyptus : colors.sandDark,
                  marginBottom: '18px',
                  transition: 'background 0.2s',
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─── Step 1: Review ───────────────────────────────────────────────────────────

function StepReview({
  items,
  onNext,
}: {
  items: CartItem[];
  onNext: () => void;
}) {
  const navigate = useNavigate();
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const gst = subtotal * 0.1;
  const total = subtotal + gst;

  if (items.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '24px 0' }}>
        <p style={styles.subheading}>Your cart is empty.</p>
        <button onClick={() => navigate('/')} style={styles.btn}>
          Browse Plans
        </button>
      </div>
    );
  }

  return (
    <>
      <h2 style={styles.stepHeading}>Review your order</h2>
      <p style={styles.subheading}>Confirm the items in your cart before continuing.</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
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
        <div style={{ ...styles.totalRow, borderTop: `1px solid ${colors.sandDark}`, paddingTop: '12px', marginTop: '4px' }}>
          <span style={{ fontWeight: 700, color: colors.charcoal }}>Total</span>
          <span style={{ fontFamily: "'Fraunces', Georgia, serif", fontSize: '20px', fontWeight: 700 }}>
            ${total.toFixed(2)}<span style={{ fontSize: '13px', fontWeight: 400, color: colors.slate }}>/mo</span>
          </span>
        </div>
      </div>

      <button onClick={onNext} style={styles.btn}>
        Continue to Your Details →
      </button>
    </>
  );
}

// ─── Step 2: Details ──────────────────────────────────────────────────────────

type EmailStatus = 'idle' | 'checking' | 'available' | 'taken';

function StepDetails({
  onNext,
  defaultValues,
}: {
  onNext: (values: DetailsFormValues) => void;
  defaultValues?: Partial<DetailsFormValues>;
}) {
  const [emailStatus, setEmailStatus] = useState<EmailStatus>('idle');
  const [portalLogin, setPortalLogin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DetailsFormValues>({
    resolver: zodResolver(detailsSchema),
    defaultValues,
  });

  const handleEmailBlur = async (email: string) => {
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailStatus('idle');
      setPortalLogin('');
      return;
    }
    setEmailStatus('checking');
    try {
      const { available } = await checkEmailApi(trimmed);
      setEmailStatus(available ? 'available' : 'taken');
      setPortalLogin(available ? trimmed.split('@')[0].replace(/\./g, '_').toLowerCase() : '');
    } catch {
      setEmailStatus('idle');
    }
  };

  const emailReg = register('email');
  const blocked = emailStatus === 'checking' || emailStatus === 'taken';

  return (
    <>
      <h2 style={styles.stepHeading}>Your details</h2>
      <p style={styles.subheading}>Tell us a bit about yourself to set up your account.</p>

      <form onSubmit={handleSubmit(onNext)} noValidate>
        {/* Name row */}
        <div style={styles.row}>
          <div style={{ ...styles.field, flex: 1 }}>
            <label htmlFor="firstName" style={styles.label}>First name</label>
            <input
              id="firstName"
              type="text"
              autoComplete="given-name"
              placeholder="Jane"
              style={{ ...styles.input, borderColor: errors.firstName ? colors.ochre : colors.sandDark }}
              {...register('firstName')}
            />
            {errors.firstName && <span style={styles.fieldError}>{errors.firstName.message}</span>}
          </div>
          <div style={{ ...styles.field, flex: 1 }}>
            <label htmlFor="lastName" style={styles.label}>Last name</label>
            <input
              id="lastName"
              type="text"
              autoComplete="family-name"
              placeholder="Smith"
              style={{ ...styles.input, borderColor: errors.lastName ? colors.ochre : colors.sandDark }}
              {...register('lastName')}
            />
            {errors.lastName && <span style={styles.fieldError}>{errors.lastName.message}</span>}
          </div>
        </div>

        {/* Email */}
        <div style={styles.field}>
          <label htmlFor="email" style={styles.label}>Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            style={{
              ...styles.input,
              borderColor: errors.email || emailStatus === 'taken'
                ? colors.ochre
                : emailStatus === 'available'
                ? colors.eucalyptus
                : colors.sandDark,
            }}
            name={emailReg.name}
            onChange={emailReg.onChange}
            ref={emailReg.ref}
            onBlur={async (e) => {
              await emailReg.onBlur(e);
              await handleEmailBlur(e.target.value);
            }}
          />
          {emailStatus === 'checking' && (
            <span style={{ fontSize: '12px', color: colors.slate, marginTop: '5px', fontFamily: "'DM Sans', sans-serif" }}>
              Checking availability…
            </span>
          )}
          {emailStatus === 'available' && !errors.email && (
            <span style={{ fontSize: '12px', color: colors.successGreen, marginTop: '5px', fontFamily: "'DM Sans', sans-serif" }}>
              ✓ Email is available
            </span>
          )}
          {emailStatus === 'taken' && !errors.email && (
            <span style={{ fontSize: '12px', color: colors.ochre, marginTop: '5px', fontFamily: "'DM Sans', sans-serif" }}>
              An account with this email already exists.{' '}
              <Link to="/login" style={{ color: colors.ochre, fontWeight: 600 }}>Sign in instead</Link>
            </span>
          )}
          {errors.email && <span style={styles.fieldError}>{errors.email.message}</span>}
        </div>

        {/* Portal login — shown after email verified as available */}
        {emailStatus === 'available' && portalLogin && (
          <div style={styles.field}>
            <label style={styles.label}>
              Portal login{' '}
              <span style={{ fontWeight: 400, color: colors.slate }}>(your username)</span>
            </label>
            <div
              style={{
                ...styles.input,
                backgroundColor: colors.sand,
                color: colors.charcoal,
                fontFamily: 'monospace',
                letterSpacing: '0.4px',
                cursor: 'default',
                userSelect: 'all',
              } as React.CSSProperties}
            >
              {portalLogin}
            </div>
            <span style={{ fontSize: '12px', color: colors.slate, marginTop: '5px', fontFamily: "'DM Sans', sans-serif" }}>
              This is the username you'll use to sign in to the portal.
            </span>
          </div>
        )}

        {/* Phone */}
        <div style={styles.field}>
          <label htmlFor="phone" style={styles.label}>Phone number</label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="04XX XXX XXX"
            style={{ ...styles.input, borderColor: errors.phone ? colors.ochre : colors.sandDark }}
            {...register('phone')}
          />
          {errors.phone && <span style={styles.fieldError}>{errors.phone.message}</span>}
        </div>

        {/* Address */}
        <div style={styles.field}>
          <label htmlFor="address" style={styles.label}>
            Street address{' '}
            <span style={{ fontWeight: 400, color: colors.slate }}>(optional)</span>
          </label>
          <input
            id="address"
            type="text"
            autoComplete="street-address"
            placeholder="123 Example St"
            style={{ ...styles.input, borderColor: colors.sandDark }}
            {...register('address')}
          />
        </div>

        {/* Suburb + State + Postcode */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <div style={{ ...styles.field, flex: 2 }}>
            <label htmlFor="suburb" style={styles.label}>Suburb</label>
            <input
              id="suburb"
              type="text"
              autoComplete="address-level2"
              placeholder="Melbourne"
              style={{ ...styles.input, borderColor: errors.suburb ? colors.ochre : colors.sandDark }}
              {...register('suburb')}
            />
            {errors.suburb && <span style={styles.fieldError}>{errors.suburb.message}</span>}
          </div>
          <div style={{ ...styles.field, flex: 1 }}>
            <label htmlFor="state" style={styles.label}>State</label>
            <input
              id="state"
              type="text"
              autoComplete="address-level1"
              placeholder="VIC"
              style={{ ...styles.input, borderColor: errors.state ? colors.ochre : colors.sandDark }}
              {...register('state')}
            />
            {errors.state && <span style={styles.fieldError}>{errors.state.message}</span>}
          </div>
          <div style={{ ...styles.field, flex: 1 }}>
            <label htmlFor="postcode" style={styles.label}>Postcode</label>
            <input
              id="postcode"
              type="text"
              autoComplete="postal-code"
              placeholder="3000"
              style={{ ...styles.input, borderColor: errors.postcode ? colors.ochre : colors.sandDark }}
              {...register('postcode')}
            />
            {errors.postcode && <span style={styles.fieldError}>{errors.postcode.message}</span>}
          </div>
        </div>

        {/* Password */}
        <div style={styles.field}>
          <label htmlFor="password" style={styles.label}>Password</label>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Min. 8 characters"
              style={{ ...styles.input, paddingRight: '64px', borderColor: errors.password ? colors.ochre : colors.sandDark }}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              style={{ position: 'absolute', right: '14px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: colors.ochre, fontFamily: "'DM Sans', sans-serif", padding: 0 }}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          {errors.password && <span style={styles.fieldError}>{errors.password.message}</span>}
        </div>

        {/* Confirm Password */}
        <div style={styles.field}>
          <label htmlFor="confirmPassword" style={styles.label}>Confirm password</label>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input
              id="confirmPassword"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              style={{ ...styles.input, paddingRight: '64px', borderColor: errors.confirmPassword ? colors.ochre : colors.sandDark }}
              {...register('confirmPassword')}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              style={{ position: 'absolute', right: '14px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: colors.ochre, fontFamily: "'DM Sans', sans-serif", padding: 0 }}
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
            >
              {showConfirm ? 'Hide' : 'Show'}
            </button>
          </div>
          {errors.confirmPassword && <span style={styles.fieldError}>{errors.confirmPassword.message}</span>}
        </div>

        <button
          type="submit"
          disabled={blocked}
          style={{ ...styles.btn, marginTop: '8px', opacity: blocked ? 0.5 : 1, cursor: blocked ? 'not-allowed' : 'pointer' }}
        >
          Continue to Payment →
        </button>
      </form>
    </>
  );
}

// ─── Step 3: Payment (inner — needs Stripe hooks) ─────────────────────────────

function PaymentForm({
  details,
  items,
  onSuccess,
  onError,
}: {
  details: DetailsFormValues;
  items: CartItem[];
  onSuccess: (orderNumber: string) => void;
  onError: (msg: string) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    const card = elements.getElement(CardElement);
    if (!card) return;

    setLoading(true);
    setCardError(null);

    try {
      // Tokenise card client-side — no server round-trip, no Stripe Customer created yet.
      // The backend creates the Stripe Customer only after all validation passes.
      const { paymentMethod, error } = await stripe.createPaymentMethod({
        type: 'card',
        card,
        billing_details: {
          name: `${details.firstName} ${details.lastName}`,
          email: details.email,
          phone: details.phone,
          address: {
            line1: details.address,
            city: details.suburb,
            state: details.state,
            postal_code: details.postcode,
            country: 'AU',
          },
        },
      });

      if (error) {
        setCardError(error.message ?? 'Card declined. Please try another card.');
        setLoading(false);
        return;
      }

      if (!paymentMethod) {
        setCardError('Card tokenisation failed. Please try again.');
        setLoading(false);
        return;
      }

      // All validation (email dupe check, Splynx creation, Stripe Customer creation)
      // happens server-side in POST /api/signup.
      // Strip confirmPassword — it's frontend-only validation, not sent to server.
      const { confirmPassword: _cp, ...detailsPayload } = details;
      const response = await signupApi({
        ...detailsPayload,
        paymentMethodId: paymentMethod.id,
        cartItems: items,
      });

      onSuccess(response.orderNumber);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h2 style={styles.stepHeading}>Set up payment</h2>
      <p style={styles.subheading}>
        Your card will be saved for recurring monthly billing. No charge today.
      </p>

      {cardError && (
        <div style={styles.errorBanner} role="alert">
          {cardError}
        </div>
      )}

      <form onSubmit={handleSubmit}>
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
          <p style={{ fontSize: '12px', color: colors.slate, marginTop: '8px', fontFamily: "'DM Sans', sans-serif" }}>
            Test card: 4242 4242 4242 4242 · any future date · any CVC
          </p>
        </div>

        <button
          type="submit"
          disabled={loading || !stripe}
          style={{ ...styles.btn, opacity: loading || !stripe ? 0.7 : 1, cursor: loading || !stripe ? 'not-allowed' : 'pointer' }}
        >
          {loading ? 'Processing…' : 'Complete signup →'}
        </button>
      </form>
    </>
  );
}

// ─── Step 3 wrapper ───────────────────────────────────────────────────────────

function StepPayment({
  details,
  items,
  onSuccess,
}: {
  details: DetailsFormValues;
  items: CartItem[];
  onSuccess: (orderNumber: string) => void;
}) {
  const [payError, setPayError] = useState<string | null>(null);

  return (
    <>
      {payError && (
        <div style={{ ...styles.errorBanner, marginBottom: '16px' }} role="alert">
          {payError}
        </div>
      )}
      <Elements stripe={stripePromise}>
        <PaymentForm
          details={details}
          items={items}
          onSuccess={onSuccess}
          onError={setPayError}
        />
      </Elements>
    </>
  );
}

// ─── Step 4: Complete ─────────────────────────────────────────────────────────

function StepComplete({ orderNumber, login }: { orderNumber: string; login: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '8px 0' }}>
      <div
        style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background: colors.successBg,
          color: colors.successGreen,
          fontSize: '32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 24px',
          fontWeight: 700,
        }}
      >
        ✓
      </div>
      <h2
        style={{
          fontFamily: "'Fraunces', Georgia, serif",
          fontSize: '28px',
          fontWeight: 600,
          color: colors.charcoal,
          margin: '0 0 12px',
        }}
      >
        Application received!
      </h2>
      <p style={{ ...styles.subheading, marginBottom: '20px' }}>
        Your order <strong>{orderNumber}</strong> has been placed and is pending verification.
      </p>

      {login && (
        <div
          style={{
            background: colors.sand,
            borderRadius: '10px',
            padding: '14px 20px',
            marginBottom: '20px',
            textAlign: 'left',
          }}
        >
          <p style={{ fontSize: '12px', color: colors.slate, margin: '0 0 4px', fontFamily: "'DM Sans', sans-serif", fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Your portal username
          </p>
          <code style={{ fontSize: '15px', color: colors.charcoal, fontWeight: 600, letterSpacing: '0.4px' }}>
            {login}
          </code>
        </div>
      )}

      <p style={{ ...styles.subheading, marginBottom: '8px' }}>
        Our team will call you shortly to verify your identity.
      </p>
      <p style={{ ...styles.subheading, marginBottom: '28px' }}>
        Once verified, your account will be activated and your order will be processed.
      </p>

      <Link to="/" style={styles.btn as React.CSSProperties}>
        Back to home
      </Link>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SignupPage() {
  const { items, clearCart } = useCartStore();
  const { customer } = useAuthStore();
  const location = useLocation();
  const locationState = location.state as { from?: string } | null;

  const [step, setStep] = useState<Step>('review');
  const [details, setDetails] = useState<DetailsFormValues | null>(null);
  const [orderNumber, setOrderNumber] = useState<string>('');

  // When the user clicks "Already have an account? Sign in" and returns from /login,
  // jump straight to the Details step and pre-fill with their customer profile.
  useEffect(() => {
    if (customer && locationState?.from === '/login') {
      setStep('details');
    }
  }, [customer, locationState?.from]);

  // defaultValues for StepDetails: previously entered values take priority,
  // then authenticated customer profile (split name, map address fields).
  const detailsDefaultValues: Partial<DetailsFormValues> | undefined = details
    ? details
    : customer
    ? {
        firstName: customer.name?.split(' ')[0] ?? '',
        lastName: customer.name?.split(' ').slice(1).join(' ') ?? '',
        email: customer.email ?? '',
        phone: customer.phone ?? '',
        address: customer.street ?? '',
        suburb: customer.city ?? '',
        postcode: customer.zipCode ?? '',
      }
    : undefined;

  const handleDetailsNext = (values: DetailsFormValues) => {
    setDetails(values);
    setStep('payment');
  };

  const handlePaymentSuccess = (order: string) => {
    setOrderNumber(order);
    clearCart();
    setStep('complete');
  };

  return (
    <div style={styles.page}>
      {/* Logo */}
      <Link to="/" style={styles.logoLink}>
        <img
          src="/logo-light.png"
          alt="GoEmu"
          height={52}
          style={{ height: 52, width: 'auto', objectFit: 'contain', display: 'block', maxWidth: 180 }}
        />
      </Link>

      <div style={styles.card}>
        <StepBar current={step} />

        {step === 'review' && (
          <StepReview items={items} onNext={() => setStep('details')} />
        )}

        {step === 'details' && (
          <StepDetails
            onNext={handleDetailsNext}
            defaultValues={detailsDefaultValues}
          />
        )}

        {step === 'payment' && details && (
          <StepPayment
            details={details}
            items={items}
            onSuccess={handlePaymentSuccess}
          />
        )}

        {step === 'complete' && (
          <StepComplete
            orderNumber={orderNumber}
            login={details ? details.email.split('@')[0].replace(/\./g, '_').toLowerCase() : ''}
          />
        )}

        {/* Back nav */}
        {step !== 'complete' && (
          <div style={{ textAlign: 'center', marginTop: '24px' }}>
            {step === 'review' && (
              <Link to="/" style={styles.backLink}>
                ← Continue shopping
              </Link>
            )}
            {step === 'details' && (
              <button
                onClick={() => setStep('review')}
                style={styles.backBtn}
              >
                ← Back to Review
              </button>
            )}
            {step === 'payment' && (
              <button
                onClick={() => setStep('details')}
                style={styles.backBtn}
              >
                ← Back to Details
              </button>
            )}
          </div>
        )}

        {/* Footer */}
        {step !== 'complete' && (
          <p style={styles.footerText}>
            Already have an account?{' '}
            <Link to="/login" state={{ from: '/checkout' }} style={styles.footerLink}>
              Sign in
            </Link>
          </p>
        )}
      </div>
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
  card: {
    backgroundColor: colors.white,
    borderRadius: '16px',
    padding: '40px 36px',
    width: '100%',
    maxWidth: '520px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.07)',
  },
  stepHeading: {
    fontFamily: "'Fraunces', Georgia, serif",
    fontSize: '26px',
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
  row: {
    display: 'flex',
    gap: '12px',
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
    fontFamily: "'DM Sans', system-serif",
  },
  errorBanner: {
    backgroundColor: colors.errorBg,
    border: `1px solid ${colors.ochre}`,
    borderRadius: '8px',
    padding: '12px 16px',
    marginBottom: '20px',
    fontSize: '14px',
    color: colors.ochre,
    fontFamily: "'DM Sans', system-ui, sans-serif",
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
    marginBottom: '24px',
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
  backLink: {
    fontSize: '14px',
    color: colors.slate,
    textDecoration: 'none',
    fontFamily: "'DM Sans', system-ui, sans-serif",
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
  footerText: {
    textAlign: 'center',
    fontSize: '14px',
    color: colors.slate,
    marginTop: '20px',
    marginBottom: 0,
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  footerLink: {
    color: colors.ochre,
    textDecoration: 'none',
    fontWeight: 600,
  },
};

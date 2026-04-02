/**
 * Payments & Webhooks API Test Runner
 *
 * Runs TC-01 through TC-09 against localhost:3002.
 * Follows the same pattern as scripts/order-tests.js.
 *
 * Usage:
 *   npm run dev:backend          # Terminal 1
 *   node scripts/payment-tests.js   # Terminal 2
 *
 * Stripe-dependent tests (TC-04, TC-05, TC-06, TC-07) are skipped gracefully
 * if STRIPE_SECRET_KEY is not configured in the server's .env.
 *
 * For full webhook event tests (TC-08, TC-09) you need the Stripe CLI:
 *   stripe listen --forward-to http://localhost:3002/api/webhooks/stripe
 *   stripe trigger payment_intent.succeeded
 */

const http = require('http');

// ─── Configuration ───────────────────────────────────────────────────────────

const PORT = 3002;
const HOST = 'localhost';

// Update these if your test credentials differ
const TEST_CREDENTIALS = {
  login: 'goemu.testcustomer2',
  password: 'Test123!@#',
};

// ─── HTTP helper ────────────────────────────────────────────────────────────

let sessionCookie = null;

/**
 * Make an HTTP request.
 *
 * @param {string} method
 * @param {string} path
 * @param {object|null} body       - JSON body (will be stringified)
 * @param {object} extraHeaders    - Additional headers (e.g. stripe-signature)
 * @param {string|null} rawBody    - Raw string body (used instead of `body` when set)
 */
function request(method, path, body = null, extraHeaders = {}, rawBody = null) {
  return new Promise((resolve, reject) => {
    const bodyStr = rawBody ?? (body ? JSON.stringify(body) : null);
    const headers = { 'Content-Type': 'application/json', ...extraHeaders };
    if (sessionCookie) headers['Cookie'] = sessionCookie;
    if (bodyStr) headers['Content-Length'] = Buffer.byteLength(bodyStr);

    const req = http.request(
      { hostname: HOST, port: PORT, path, method, headers },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          const cookie = res.headers['set-cookie'];
          if (cookie) sessionCookie = cookie[0].split(';')[0];
          let json;
          try { json = JSON.parse(data); } catch { json = data; }
          resolve({ status: res.statusCode, body: json, headers: res.headers });
        });
      }
    );
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

// ─── Assertion helpers ───────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
let skipped = 0;

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅ ${label}`);
    passed++;
  } else {
    console.log(`  ❌ ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

function skip(label, reason) {
  console.log(`  ⏭️  ${label} (skipped: ${reason})`);
  skipped++;
}

function section(title) {
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`${title}`);
  console.log('─'.repeat(60));
}

function note(msg) {
  console.log(`  ℹ️  ${msg}`);
}

// ─── Tests ───────────────────────────────────────────────────────────────────

async function main() {

  // ── Setup: Login ─────────────────────────────────────────────────────────
  section('SETUP: Login');
  const login = await request('POST', '/api/auth/login', TEST_CREDENTIALS);
  check('Login returns 200', login.status === 200, `got ${login.status}`);
  check('Session cookie set', !!sessionCookie);

  if (login.status !== 200) {
    console.log('\n❌ Cannot continue without a valid session. Exiting.');
    process.exit(1);
  }

  // Create a test order (required for payment intent tests)
  section('SETUP: Create test order');
  const createOrder = await request('POST', '/api/orders', {
    productType: 'MOBILE',
    items: [{ name: 'SIM Only 10GB', price: 29.00, quantity: 1 }],
    notes: 'payment-tests.js automated test order',
  });
  check('Create MOBILE order → 201', createOrder.status === 201, `got ${createOrder.status} — ${JSON.stringify(createOrder.body)}`);
  check('Order has ID', !!createOrder.body.order?.id);
  check('Order status = SUBMITTED', createOrder.body.order?.status === 'SUBMITTED');

  const orderId = createOrder.body.order?.id;
  const orderNumber = createOrder.body.order?.orderNumber;

  if (!orderId) {
    console.log('\n❌ Could not create test order — cannot continue payment tests.');
    process.exit(1);
  }

  note(`Test order: ${orderNumber} (${orderId})`);

  // ── TC-01: Auth guards ───────────────────────────────────────────────────
  section('TC-01: Auth Guards — unauthenticated requests → 401');
  const savedCookie = sessionCookie;
  sessionCookie = null;

  const [noAuthIntent, noAuthConfirm, noAuthGet] = await Promise.all([
    request('POST', '/api/payments/create-intent', { orderId }),
    request('POST', '/api/payments/confirm', { paymentIntentId: 'pi_fake' }),
    request('GET', '/api/payments/fake-payment-id'),
  ]);

  check('POST /payments/create-intent without auth → 401', noAuthIntent.status === 401, `got ${noAuthIntent.status}`);
  check('POST /payments/confirm without auth → 401', noAuthConfirm.status === 401, `got ${noAuthConfirm.status}`);
  check('GET /payments/:id without auth → 401', noAuthGet.status === 401, `got ${noAuthGet.status}`);

  sessionCookie = savedCookie; // restore session

  // ── TC-02: Validation — create-intent ────────────────────────────────────
  section('TC-02: Validation — POST /api/payments/create-intent');

  const missingOrderId = await request('POST', '/api/payments/create-intent', {});
  check('Missing orderId → 400', missingOrderId.status === 400, `got ${missingOrderId.status}`);
  check('Error message present', !!missingOrderId.body?.message);

  const notFoundOrder = await request('POST', '/api/payments/create-intent', {
    orderId: 'nonexistent-order-id-xxxx',
  });
  check('Non-existent orderId → 404', notFoundOrder.status === 404, `got ${notFoundOrder.status}`);

  // ── TC-03: Validation — confirm ──────────────────────────────────────────
  section('TC-03: Validation — POST /api/payments/confirm');

  const missingIntentId = await request('POST', '/api/payments/confirm', {});
  check('Missing paymentIntentId → 400', missingIntentId.status === 400, `got ${missingIntentId.status}`);
  check('Error message present', !!missingIntentId.body?.message);

  const unknownIntent = await request('POST', '/api/payments/confirm', {
    paymentIntentId: 'pi_nonexistent_xxxxx',
  });
  // Stripe lookup will fail (404 from Stripe or 404 DB lookup) OR 500 if Stripe not configured
  check(
    'Unknown paymentIntentId → 4xx or 5xx',
    unknownIntent.status >= 400 && unknownIntent.status <= 599,
    `got ${unknownIntent.status}`
  );

  // ── TC-04: Validation — get payment ─────────────────────────────────────
  section('TC-04: Validation — GET /api/payments/:id');

  const unknownPayment = await request('GET', '/api/payments/nonexistent-payment-id');
  check('Non-existent payment ID → 404', unknownPayment.status === 404, `got ${unknownPayment.status}`);

  // ── TC-05: No Stripe customer linked ─────────────────────────────────────
  section('TC-05: Create Intent — customer has no Stripe ID');
  note('This test passes if the test account was created without going through the signup wizard.');
  note('Accounts with a stripeCustomerId will proceed to Stripe instead.');

  const noStripeCustomer = await request('POST', '/api/payments/create-intent', { orderId });

  if (noStripeCustomer.status === 400 && noStripeCustomer.body?.message?.includes('No Stripe customer')) {
    check(
      'No stripeCustomerId → 400 "No Stripe customer linked"',
      true
    );
    note('Test account has no stripeCustomerId — Stripe-dependent tests (TC-06, TC-07) will be skipped.');

    // ── TC-06: Skipped ───────────────────────────────────────────────────
    section('TC-06: Create Intent — happy path (SKIPPED)');
    skip('POST /payments/create-intent returns clientSecret', 'no stripeCustomerId on test account');
    skip('clientSecret format (pi_...)', 'no stripeCustomerId on test account');
    skip('Payment DB record created (PENDING status)', 'no stripeCustomerId on test account');
    skip('Returns paymentId', 'no stripeCustomerId on test account');

    // ── TC-07: Skipped ───────────────────────────────────────────────────
    section('TC-07: Idempotency — same order returns existing intent (SKIPPED)');
    skip('Second create-intent call returns same clientSecret', 'no stripeCustomerId on test account');

  } else if (noStripeCustomer.status === 500 && noStripeCustomer.body?.error?.includes('not configured')) {
    note('Stripe is not configured (STRIPE_SECRET_KEY missing) — skipping all Stripe-dependent tests.');

    section('TC-06: Create Intent — happy path (SKIPPED)');
    skip('POST /payments/create-intent returns clientSecret', 'STRIPE_SECRET_KEY not set');
    skip('clientSecret format (pi_...)', 'STRIPE_SECRET_KEY not set');
    skip('Payment DB record created (PENDING status)', 'STRIPE_SECRET_KEY not set');
    skip('Returns paymentId', 'STRIPE_SECRET_KEY not set');

    section('TC-07: Idempotency — same order returns existing intent (SKIPPED)');
    skip('Second create-intent call returns same clientSecret', 'STRIPE_SECRET_KEY not set');

  } else if (noStripeCustomer.status === 201 || noStripeCustomer.status === 200) {
    // Stripe IS configured and customer HAS a stripeCustomerId
    note('Stripe configured + stripeCustomerId found. Running Stripe-dependent tests.');

    check(
      'Create intent returns 201',
      noStripeCustomer.status === 201,
      `got ${noStripeCustomer.status}`
    );
    check('success: true', noStripeCustomer.body.success === true);
    check('clientSecret present', !!noStripeCustomer.body.clientSecret);
    check(
      'clientSecret starts with pi_',
      typeof noStripeCustomer.body.clientSecret === 'string' &&
      noStripeCustomer.body.clientSecret.startsWith('pi_'),
      `got ${noStripeCustomer.body.clientSecret}`
    );
    check('paymentId present', !!noStripeCustomer.body.paymentId);

    const paymentId = noStripeCustomer.body.paymentId;
    const clientSecret1 = noStripeCustomer.body.clientSecret;

    // ── TC-06: Get created payment ────────────────────────────────────────
    section('TC-06: GET /api/payments/:id — retrieve created payment');

    const getPayment = await request('GET', `/api/payments/${paymentId}`);
    check('GET /payments/:id → 200', getPayment.status === 200, `got ${getPayment.status}`);
    check('success: true', getPayment.body.success === true);
    check('data.id matches', getPayment.body.data?.id === paymentId);
    check('data.status = PENDING', getPayment.body.data?.status === 'PENDING');
    check('data.gateway = stripe', getPayment.body.data?.gateway === 'stripe');
    check('data.currency = aud', getPayment.body.data?.currency === 'aud');
    check('gatewayRef present (PaymentIntent ID)', !!getPayment.body.data?.gatewayRef);

    // ── TC-07: Idempotency ────────────────────────────────────────────────
    section('TC-07: Idempotency — second create-intent for same order');

    const secondIntent = await request('POST', '/api/payments/create-intent', { orderId });
    check('Second call → 200 (existing intent returned)', secondIntent.status === 200, `got ${secondIntent.status}`);
    check('Same clientSecret returned', secondIntent.body.clientSecret === clientSecret1, `first: ${clientSecret1}, second: ${secondIntent.body.clientSecret}`);
    check('Same paymentId returned', secondIntent.body.paymentId === paymentId);

  } else {
    // Unexpected response
    check(
      'Create intent returned expected response',
      false,
      `got ${noStripeCustomer.status}: ${JSON.stringify(noStripeCustomer.body)}`
    );

    section('TC-06: Skipped due to unexpected TC-05 response');
    skip('create-intent happy path', 'unexpected TC-05 response');

    section('TC-07: Skipped due to unexpected TC-05 response');
    skip('idempotency check', 'unexpected TC-05 response');
  }

  // ── TC-08: Webhook — signature verification ───────────────────────────────
  section('TC-08: Webhook — POST /api/webhooks/stripe — signature checks');
  note('These tests do not require Stripe — they test the signature guard only.');

  const fakePayload = JSON.stringify({ type: 'payment_intent.succeeded', id: 'evt_test' });

  // No Stripe-Signature header
  const noSig = await request('POST', '/api/webhooks/stripe', null, {}, fakePayload);
  check(
    'Missing stripe-signature header → 400',
    noSig.status === 400,
    `got ${noSig.status} — ${JSON.stringify(noSig.body)}`
  );
  check('Error message: missing header', noSig.body?.error?.toLowerCase().includes('signature'), `got: ${noSig.body?.error}`);

  // Bad signature header
  const badSig = await request(
    'POST',
    '/api/webhooks/stripe',
    null,
    { 'stripe-signature': 't=12345,v1=badhash' },
    fakePayload
  );
  check(
    'Invalid stripe-signature → 400',
    badSig.status === 400,
    `got ${badSig.status} — ${JSON.stringify(badSig.body)}`
  );
  check('Error mentions signature', badSig.body?.error?.toLowerCase().includes('signature'), `got: ${badSig.body?.error}`);

  // ── TC-09: Webhook — valid events (manual / Stripe CLI) ──────────────────
  section('TC-09: Webhook — valid event handling (manual verification required)');
  note('Full webhook testing requires the Stripe CLI. Run these in a separate terminal:');
  note('');
  note('  stripe listen --forward-to http://localhost:3002/api/webhooks/stripe');
  note('  stripe trigger payment_intent.succeeded');
  note('  stripe trigger payment_intent.payment_failed');
  note('');
  note('After triggering events:');
  note('  • payment_intent.succeeded  → Payment record updated to SUCCESS, MOBILE order → PROVISIONING');
  note('  • payment_intent.payment_failed → Payment record updated to FAILED');
  note('');
  note('Verify via Prisma Studio: npm run dev:all (check Payment table in Studio)');

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`RESULTS: ${passed} passed, ${failed} failed, ${skipped} skipped`);
  console.log('═'.repeat(60));
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});

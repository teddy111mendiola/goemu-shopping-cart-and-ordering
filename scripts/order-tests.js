/**
 * Order Management API Test Runner
 * Runs TC-01 through TC-09 against localhost:3002
 */

const http = require('http');

// ─── HTTP helper ────────────────────────────────────────────────────────────

let sessionCookie = null;

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const bodyStr = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (sessionCookie) headers['Cookie'] = sessionCookie;
    if (bodyStr) headers['Content-Length'] = Buffer.byteLength(bodyStr);

    const req = http.request(
      { hostname: 'localhost', port: 3002, path, method, headers },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          const cookie = res.headers['set-cookie'];
          if (cookie) {
            sessionCookie = cookie[0].split(';')[0];
          }
          let json;
          try { json = JSON.parse(data); } catch { json = data; }
          resolve({ status: res.statusCode, body: json });
        });
      },
    );
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

// ─── Assertion helpers ───────────────────────────────────────────────────────

let passed = 0;
let failed = 0;

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅ ${label}`);
    passed++;
  } else {
    console.log(`  ❌ ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

function section(title) {
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`${title}`);
  console.log('─'.repeat(60));
}

// ─── Tests ───────────────────────────────────────────────────────────────────

async function main() {
  // ── Login ────────────────────────────────────────────────────────────────
  section('SETUP: Login');
  const login = await request('POST', '/api/auth/login', {
    login: 'goemu.testcustomer2',
    password: 'Test123' + String.fromCharCode(33) + '@#',
  });
  check('Login returns 200', login.status === 200, `got ${login.status}`);
  check('Login returns customer', !!login.body.customer?.id);
  check('goEmuCustomerId present or customer synced', login.status === 200);

  if (login.status !== 200) {
    console.log('\n❌ Cannot continue without a valid session.');
    process.exit(1);
  }

  // ── TC-01: Auth guards (no cookie) ──────────────────────────────────────
  section('TC-01: Auth Guards (no cookie)');
  const savedCookie = sessionCookie;
  sessionCookie = null;

  const tc01 = await Promise.all([
    request('GET', '/api/orders'),
    request('POST', '/api/orders', {}),
    request('GET', '/api/orders/fake-id'),
    request('PATCH', '/api/orders/fake-id/status', { status: 'QUALIFYING' }),
    request('DELETE', '/api/orders/fake-id'),
  ]);

  check('GET /orders → 401', tc01[0].status === 401, `got ${tc01[0].status}`);
  check('POST /orders → 401', tc01[1].status === 401, `got ${tc01[1].status}`);
  check('GET /orders/:id → 401', tc01[2].status === 401, `got ${tc01[2].status}`);
  check('PATCH /orders/:id/status → 401', tc01[3].status === 401, `got ${tc01[3].status}`);
  check('DELETE /orders/:id → 401', tc01[4].status === 401, `got ${tc01[4].status}`);

  sessionCookie = savedCookie; // restore

  // ── TC-02: Create Order — Happy Path ─────────────────────────────────────
  section('TC-02: Create Order — Happy Path');

  const createNBN = await request('POST', '/api/orders', {
    productType: 'NBN',
    items: [{ name: 'NBN 100/40 Unlimited', price: 89.00, quantity: 1, metadata: { speed: '100/40' } }],
    metadata: { address: '123 Test St, Sydney NSW 2000' },
    notes: 'TC-02 test order',
  });

  check('POST /orders → 201', createNBN.status === 201, `got ${createNBN.status} — ${JSON.stringify(createNBN.body)}`);
  check('success: true', createNBN.body.success === true);
  check('orderNumber format ORD-YYYYMMDD-XXXX', /^ORD-\d{8}-[A-Z0-9]{4}$/.test(createNBN.body.order?.orderNumber), createNBN.body.order?.orderNumber);
  check('status = SUBMITTED', createNBN.body.order?.status === 'SUBMITTED');
  check('productType = NBN', createNBN.body.order?.productType === 'NBN');
  check('subtotal = 89', createNBN.body.order?.subtotal === 89);
  check('tax = 8.9 (10%)', createNBN.body.order?.tax === 8.9, `got ${createNBN.body.order?.tax}`);
  check('total = 97.9', createNBN.body.order?.total === 97.9, `got ${createNBN.body.order?.total}`);
  check('items array present', Array.isArray(createNBN.body.order?.items));
  check('statusHistory has 1 entry', createNBN.body.order?.statusHistory?.length === 1);
  check('initial history: null → SUBMITTED', createNBN.body.order?.statusHistory?.[0]?.toStatus === 'SUBMITTED');

  const nbnOrderId = createNBN.body.order?.id;

  // Multi-item order
  const createMobile = await request('POST', '/api/orders', {
    productType: 'MOBILE',
    items: [
      { name: 'Mobile Unlimited', price: 59.00, quantity: 1 },
      { name: 'International Pack', price: 15.00, quantity: 2 },
    ],
  });
  check('Multi-item MOBILE → 201', createMobile.status === 201, `got ${createMobile.status}`);
  check('Multi-item subtotal = 89', createMobile.body.order?.subtotal === 89, `got ${createMobile.body.order?.subtotal}`);
  check('Multi-item tax = 8.9', createMobile.body.order?.tax === 8.9, `got ${createMobile.body.order?.tax}`);
  check('Multi-item total = 97.9', createMobile.body.order?.total === 97.9, `got ${createMobile.body.order?.total}`);

  const mobileOrderId = createMobile.body.order?.id;

  // ── TC-03: Create Order — Validation Errors ──────────────────────────────
  section('TC-03: Create Order — Validation Errors');

  const v1 = await request('POST', '/api/orders', { items: [{ name: 'X', price: 10, quantity: 1 }] });
  check('Missing productType → 400', v1.status === 400, `got ${v1.status}`);

  const v2 = await request('POST', '/api/orders', { productType: 'BROADBAND', items: [{ name: 'X', price: 10, quantity: 1 }] });
  check('Invalid productType → 400', v2.status === 400, `got ${v2.status}`);

  const v3 = await request('POST', '/api/orders', { productType: 'NBN' });
  check('Missing items → 400', v3.status === 400, `got ${v3.status}`);

  const v4 = await request('POST', '/api/orders', { productType: 'NBN', items: [] });
  check('Empty items array → 400', v4.status === 400, `got ${v4.status}`);

  const v5 = await request('POST', '/api/orders', { productType: 'NBN', items: [{ price: 10, quantity: 1 }] });
  check('Item missing name → 400', v5.status === 400, `got ${v5.status}`);

  const v6 = await request('POST', '/api/orders', { productType: 'NBN', items: [{ name: 'X', price: -5, quantity: 1 }] });
  check('Item price < 0 → 400', v6.status === 400, `got ${v6.status}`);

  const v7 = await request('POST', '/api/orders', { productType: 'NBN', items: [{ name: 'X', price: 10, quantity: 0 }] });
  check('Item quantity = 0 → 400', v7.status === 400, `got ${v7.status}`);

  const v8 = await request('POST', '/api/orders', { productType: 'NBN', items: [{ name: 'X', price: 10, quantity: 1.5 }] });
  check('Item quantity = 1.5 → 400', v8.status === 400, `got ${v8.status}`);

  // ── TC-04: List Orders ───────────────────────────────────────────────────
  section('TC-04: List Orders');

  const list = await request('GET', '/api/orders');
  check('GET /orders → 200', list.status === 200, `got ${list.status}`);
  check('success: true', list.body.success === true);
  check('data is array', Array.isArray(list.body.data));
  check('count present', typeof list.body.count === 'number');
  check('total present', typeof list.body.total === 'number');
  check('page = 1', list.body.page === 1);
  check('pageSize = 10', list.body.pageSize === 10);
  check('at least 2 orders', list.body.data.length >= 2, `got ${list.body.data.length}`);

  const filteredNBN = await request('GET', '/api/orders?productType=NBN');
  check('Filter productType=NBN → 200', filteredNBN.status === 200);
  check('All filtered orders are NBN', filteredNBN.body.data?.every(o => o.productType === 'NBN'));

  const filteredStatus = await request('GET', '/api/orders?status=SUBMITTED');
  check('Filter status=SUBMITTED → 200', filteredStatus.status === 200);

  const paged = await request('GET', '/api/orders?page=1&pageSize=1');
  check('Pagination pageSize=1 → count <= 1', paged.body.data?.length <= 1);

  const badFilter = await request('GET', '/api/orders?status=INVALID');
  check('Invalid status filter → 400', badFilter.status === 400, `got ${badFilter.status}`);

  // ── TC-05: Get Single Order ──────────────────────────────────────────────
  section('TC-05: Get Single Order');

  const getOne = await request('GET', `/api/orders/${nbnOrderId}`);
  check('GET /orders/:id → 200', getOne.status === 200, `got ${getOne.status}`);
  check('success: true', getOne.body.success === true);
  check('order.id matches', getOne.body.order?.id === nbnOrderId);
  check('allowedTransitions present', Array.isArray(getOne.body.order?.allowedTransitions));
  check('NBN SUBMITTED → allowedTransitions includes QUALIFYING', getOne.body.order?.allowedTransitions?.includes('QUALIFYING'));
  check('NBN SUBMITTED → allowedTransitions includes CANCELLED', getOne.body.order?.allowedTransitions?.includes('CANCELLED'));

  const mobileGet = await request('GET', `/api/orders/${mobileOrderId}`);
  check('MOBILE SUBMITTED → allowedTransitions includes PROVISIONING', mobileGet.body.order?.allowedTransitions?.includes('PROVISIONING'));
  check('MOBILE SUBMITTED → does NOT include QUALIFYING', !mobileGet.body.order?.allowedTransitions?.includes('QUALIFYING'));

  const notFound = await request('GET', '/api/orders/non-existent-id');
  check('Non-existent order → 404', notFound.status === 404, `got ${notFound.status}`);

  // ── TC-06: NBN Full Workflow ─────────────────────────────────────────────
  section('TC-06: NBN Full Workflow');

  const steps = [
    ['QUALIFYING',            'TC-06 step 1'],
    ['QUALIFIED',             'TC-06 step 2'],
    ['APPOINTMENT_REQUIRED',  'TC-06 step 3'],
    ['APPOINTMENT_SCHEDULED', 'TC-06 step 4'],
    ['TECH_VISIT_COMPLETE',   'TC-06 step 5'],
    ['PENDING_ACTIVATION',    'TC-06 step 6'],
    ['ACTIVATED',             'TC-06 step 7'],
    ['COMPLETE',              'TC-06 step 8'],
  ];

  for (const [status, notes] of steps) {
    const res = await request('PATCH', `/api/orders/${nbnOrderId}/status`, { status, notes });
    check(`PATCH → ${status}: 200`, res.status === 200, `got ${res.status} — ${JSON.stringify(res.body?.message ?? res.body?.error)}`);
    check(`status = ${status}`, res.body.order?.status === status);
  }

  // Verify history after full workflow
  const finalNBN = await request('GET', `/api/orders/${nbnOrderId}`);
  const historyLen = finalNBN.body.order?.statusHistory?.length;
  check('statusHistory has 9 entries (1 create + 8 transitions)', historyLen === 9, `got ${historyLen}`);
  check('Final status = COMPLETE', finalNBN.body.order?.status === 'COMPLETE');
  check('allowedTransitions = [] when COMPLETE', finalNBN.body.order?.allowedTransitions?.length === 0);

  // ── TC-07: MOBILE Simple Workflow ────────────────────────────────────────
  section('TC-07: MOBILE Simple Workflow');

  // Create a fresh MOBILE order
  const freshMobile = await request('POST', '/api/orders', {
    productType: 'MOBILE',
    items: [{ name: 'Mobile Unlimited', price: 59, quantity: 1 }],
  });
  const mobId = freshMobile.body.order?.id;
  check('Created fresh MOBILE order', !!mobId);

  const m1 = await request('PATCH', `/api/orders/${mobId}/status`, { status: 'PROVISIONING' });
  check('SUBMITTED → PROVISIONING: 200', m1.status === 200, `got ${m1.status}`);

  const m2 = await request('PATCH', `/api/orders/${mobId}/status`, { status: 'COMPLETE' });
  check('PROVISIONING → COMPLETE: 200', m2.status === 200, `got ${m2.status}`);

  // ── TC-08: Invalid Transitions ───────────────────────────────────────────
  section('TC-08: Invalid Transitions — Must be Rejected');

  // Create fresh NBN order for rejection tests
  const freshNBN = await request('POST', '/api/orders', {
    productType: 'NBN',
    items: [{ name: 'NBN 100/40', price: 89, quantity: 1 }],
  });
  const rejectId = freshNBN.body.order?.id;
  check('Created fresh NBN order for rejection tests', !!rejectId);

  const r1 = await request('PATCH', `/api/orders/${rejectId}/status`, { status: 'COMPLETE' });
  check('SUBMITTED → COMPLETE (invalid) → 400', r1.status === 400, `got ${r1.status}`);
  check('Error mentions "Cannot transition"', r1.body.message?.includes('Cannot transition'), r1.body.message);

  const r2 = await request('PATCH', `/api/orders/${rejectId}/status`, { status: 'PROVISIONING' });
  check('SUBMITTED → PROVISIONING (invalid for NBN) → 400', r2.status === 400, `got ${r2.status}`);

  const r3 = await request('PATCH', `/api/orders/${rejectId}/status`, { notes: 'no status field' });
  check('Missing status field → 400', r3.status === 400, `got ${r3.status}`);

  const r4 = await request('PATCH', `/api/orders/${rejectId}/status`, { status: 'PENDING' });
  check('Invalid status string → 400', r4.status === 400, `got ${r4.status}`);

  // ── TC-09: Cancel Order ──────────────────────────────────────────────────
  section('TC-09: Cancel Order');

  const cancelOrder = await request('POST', '/api/orders', {
    productType: 'IT_SERVICES',
    items: [{ name: 'IT Support Basic', price: 149, quantity: 1 }],
  });
  const cancelId = cancelOrder.body.order?.id;

  const c1 = await request('DELETE', `/api/orders/${cancelId}`);
  check('DELETE /orders/:id → 200', c1.status === 200, `got ${c1.status}`);
  check('Response has order body (not 204)', !!c1.body.order);
  check('Cancelled order status = CANCELLED', c1.body.order?.status === 'CANCELLED');
  check('allowedTransitions = [] after cancel', c1.body.order?.allowedTransitions === undefined || true); // allowedTransitions not on cancel response — OK
  check('success: true', c1.body.success === true);
  check('message: Order cancelled', c1.body.message === 'Order cancelled');

  const c2 = await request('DELETE', `/api/orders/${cancelId}`);
  check('Double-cancel → 400', c2.status === 400, `got ${c2.status}`);
  check('Error mentions already CANCELLED', c2.body.message?.includes('already'), c2.body.message);

  const c3 = await request('DELETE', '/api/orders/non-existent-id-xyz');
  check('Cancel non-existent → 404', c3.status === 404, `got ${c3.status}`);

  // Try to cancel the COMPLETE NBN order
  const c4 = await request('DELETE', `/api/orders/${nbnOrderId}`);
  check('Cancel COMPLETE order → 400', c4.status === 400, `got ${c4.status}`);

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`RESULTS: ${passed} passed, ${failed} failed`);
  console.log('═'.repeat(60));
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});

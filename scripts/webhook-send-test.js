/**
 * Local Webhook Test Sender
 *
 * Generates a correctly-signed Stripe webhook event and POSTs it to the
 * local backend. No Stripe CLI required — uses only Node.js built-ins + dotenv.
 *
 * Usage:
 *   node scripts/webhook-send-test.js [event_type] [paymentIntentId]
 *
 * Examples:
 *   node scripts/webhook-send-test.js
 *     → sends payment_intent.succeeded with a fake pi_ ID
 *
 *   node scripts/webhook-send-test.js payment_intent.succeeded pi_3Rxxxxxxxxxxxxxx
 *     → sends succeeded with the given PaymentIntent ID
 *
 *   node scripts/webhook-send-test.js payment_intent.payment_failed pi_3Rxxxxxxxxxxxxxx
 *     → sends payment_failed with the given PaymentIntent ID
 *
 * Prerequisites:
 *   STRIPE_WEBHOOK_SECRET must be set in .env (any whsec_... value works — just
 *   make sure the backend uses the same value).
 *
 *   Quick setup if you have no webhook secret yet:
 *     1. Pick any secret string, e.g. "my_test_secret"
 *     2. Add to .env:  STRIPE_WEBHOOK_SECRET=my_test_secret
 *     3. Restart the backend
 *     4. Run this script — it will sign the payload with that same secret.
 */

const http = require('http');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

// ─── Load .env ───────────────────────────────────────────────────────────────

const envPath = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    // Strip inline comments for unquoted values (e.g. KEY=value  # comment)
    if (!val.startsWith('"') && !val.startsWith("'")) {
      val = val.replace(/\s+#.*$/, '');
    }
    // Strip surrounding quotes (must be matching pair)
    val = val.replace(/^(")(.*)\1$/, '$2').replace(/^(')(.*)\1$/, '$2');
    if (!process.env[key]) process.env[key] = val;
  }
}

// ─── Config ──────────────────────────────────────────────────────────────────

const PORT = 3002;
const HOST = 'localhost';
const WEBHOOK_PATH = '/api/webhooks/stripe';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
if (!webhookSecret) {
  console.error('❌ STRIPE_WEBHOOK_SECRET not set in .env');
  console.error('');
  console.error('   Generate one with:');
  console.error("   node -e \"console.log('whsec_' + require('crypto').randomBytes(32).toString('base64'))\"");
  console.error('');
  console.error('   Add to .env:  STRIPE_WEBHOOK_SECRET=whsec_...');
  console.error('   Then restart the backend and re-run this script.');
  process.exit(1);
}

const eventType = process.argv[2] || 'payment_intent.succeeded';
const paymentIntentId = process.argv[3] || `pi_test_${Date.now()}`;

// ─── Build fake Stripe event ─────────────────────────────────────────────────

const FAKE_EVENTS = {
  'payment_intent.succeeded': {
    id: `evt_test_${Date.now()}`,
    type: 'payment_intent.succeeded',
    object: 'event',
    api_version: '2026-02-25.clover',
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: paymentIntentId,
        object: 'payment_intent',
        amount: 9990,
        currency: 'aud',
        status: 'succeeded',
        customer: 'cus_test_fake',
        payment_method: 'pm_test_fake',
        metadata: {},
      },
    },
    livemode: false,
  },
  'payment_intent.payment_failed': {
    id: `evt_test_${Date.now()}`,
    type: 'payment_intent.payment_failed',
    object: 'event',
    api_version: '2026-02-25.clover',
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: paymentIntentId,
        object: 'payment_intent',
        amount: 9990,
        currency: 'aud',
        status: 'requires_payment_method',
        customer: 'cus_test_fake',
        metadata: {},
        last_payment_error: {
          code: 'card_declined',
          message: 'Your card was declined.',
          type: 'card_error',
        },
      },
    },
    livemode: false,
  },
};

const event = FAKE_EVENTS[eventType];
if (!event) {
  const supported = Object.keys(FAKE_EVENTS).join(', ');
  console.error(`❌ Unknown event type: "${eventType}"`);
  console.error(`   Supported: ${supported}`);
  process.exit(1);
}

// ─── Sign the payload ────────────────────────────────────────────────────────
//
// Stripe v20 NodeCryptoProvider (node_modules/stripe/esm/crypto/NodeCryptoProvider.js):
//   crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex')
//
// The secret is passed in exactly as-is from the config — full "whsec_..." string,
// no prefix stripping, no base64 decoding. Mirror that exactly.

function buildSignedHeader(payloadStr, secret) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signedPayload = `${timestamp}.${payloadStr}`;

  const signature = crypto
    .createHmac('sha256', secret)
    .update(signedPayload, 'utf8')
    .digest('hex');

  return `t=${timestamp},v1=${signature}`;
}

// ─── Send the request ────────────────────────────────────────────────────────

async function sendWebhook() {
  const payloadStr = JSON.stringify(event);
  const sig = buildSignedHeader(payloadStr, webhookSecret);

  console.log('─'.repeat(60));
  console.log(`Sending Stripe webhook test event`);
  console.log('─'.repeat(60));
  console.log(`  Event type:         ${eventType}`);
  console.log(`  PaymentIntent ID:   ${paymentIntentId}`);
  console.log(`  Target:             http://${HOST}:${PORT}${WEBHOOK_PATH}`);
  console.log(`  Webhook secret:     ${webhookSecret.slice(0, 8)}...`);
  console.log('');

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: HOST,
        port: PORT,
        path: WEBHOOK_PATH,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payloadStr),
          'stripe-signature': sig,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          let json;
          try { json = JSON.parse(data); } catch { json = data; }
          resolve({ status: res.statusCode, body: json });
        });
      }
    );
    req.on('error', reject);
    req.write(payloadStr);
    req.end();
  });
}

sendWebhook()
  .then(({ status, body }) => {
    if (status === 200 && body?.received === true) {
      console.log(`✅ Webhook accepted — ${status} ${JSON.stringify(body)}`);
      console.log('');
      console.log('Check backend logs for handler output.');
      if (eventType === 'payment_intent.succeeded') {
        console.log(`Tip: if "${paymentIntentId}" exists in the Payment table (gatewayRef),`);
        console.log('     the Payment record will be updated to SUCCESS and the order may advance.');
        console.log('     Verify in Prisma Studio: npm run dev:all → http://localhost:5555');
      }
    } else {
      console.error(`❌ Webhook rejected — ${status}:`);
      console.error(JSON.stringify(body, null, 2));
      if (status === 400) {
        console.error('');
        console.error('Signature mismatch? Make sure STRIPE_WEBHOOK_SECRET in .env matches');
        console.error('the secret this script used to sign the payload, and restart the backend.');
      }
      process.exit(1);
    }
  })
  .catch((err) => {
    if (err.code === 'ECONNREFUSED') {
      console.error(`❌ Cannot connect to http://${HOST}:${PORT}`);
      console.error('   Start the backend first:  npm run dev:backend');
    } else {
      console.error('❌ Request failed:', err.message);
    }
    process.exit(1);
  });

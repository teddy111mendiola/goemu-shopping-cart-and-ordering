/**
 * Webhook Secret Diagnostic (v2)
 *
 * Diagnoses all possible causes of a signature mismatch:
 *   1. System/shell environment variable (overrides .env since dotenv won't overwrite it)
 *   2. Root .env file
 *   3. apps/backend/.env (if it exists)
 *   4. Verifies against the last failed signature
 *
 * Usage: node scripts/webhook-diag.js
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// ─── Last failed request (update these if you re-run the test) ───────────────
// To get fresh values, run: node scripts/webhook-send-test.js
// Copy the "stripe-signature" header values from the output.
const LAST_SIG  = 'a58832c87fbb39230f413d006db08f788e08be9af571d79cc1545cea1c477be0';
const LAST_TS   = 1772493373;
const LAST_BODY = '{"id":"evt_test_1772493373676","type":"payment_intent.succeeded","object":"event","api_version":"2026-02-25.clover","created":1772493373,"data":{"object":{"id":"pi_test_1772493373676","object":"payment_intent","amount":9990,"currency":"aud","status":"succeeded","customer":"cus_test_fake","payment_method":"pm_test_fake","metadata":{}}},"livemode":false}';

// ─── Helper ───────────────────────────────────────────────────────────────────

function readSecretFromFile(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    if (key === 'STRIPE_WEBHOOK_SECRET') {
      let val = trimmed.slice(eqIdx + 1).trim();
      if (!val.startsWith('"') && !val.startsWith("'")) val = val.replace(/\s+#.*$/, '');
      return val.replace(/^(")(.*)\1$/, '$2').replace(/^(')(.*)\1$/, '$2');
    }
  }
  return null;
}

function computeHMAC(secret, timestamp, body) {
  return crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${body}`, 'utf8')
    .digest('hex');
}

function show(label, secret, timestamp, body, expectedSig) {
  if (!secret) {
    console.log(`  ${label}: ─ not found`);
    return;
  }
  const computed = computeHMAC(secret, timestamp, body);
  const match = computed === expectedSig;
  console.log(`  ${label}:`);
  console.log(`    Secret (first 12): ${JSON.stringify(secret.slice(0, 12) + '...')}  length=${secret.length}`);
  console.log(`    Computed sig     : ${computed}`);
  console.log(`    Expected sig     : ${expectedSig}`);
  console.log(`    Match            : ${match ? '✅ YES' : '❌ NO'}`);
}

// ─── Run ──────────────────────────────────────────────────────────────────────

console.log('═'.repeat(70));
console.log('  Stripe Webhook Secret Diagnostic');
console.log('═'.repeat(70));
console.log('');
console.log('Last failed request:');
console.log(`  Timestamp : ${LAST_TS}`);
console.log(`  Signature : ${LAST_SIG}`);
console.log('');

const root    = path.resolve(__dirname, '..');
const rootEnv = path.join(root, '.env');
const beEnv   = path.join(root, 'apps', 'backend', '.env');

// 1. System env var (what the backend would see if dotenv can't override)
const systemSecret = process.env.STRIPE_WEBHOOK_SECRET || null;

// 2. Root .env
const rootSecret = readSecretFromFile(rootEnv);

// 3. apps/backend/.env (if it exists)
const beSecret = readSecretFromFile(beEnv);

console.log('─── Source comparison ───────────────────────────────────────────────');
console.log('');

if (systemSecret) {
  console.log('  ⚠️  STRIPE_WEBHOOK_SECRET is set in the SYSTEM/SHELL environment!');
  console.log('  dotenv.config() does NOT override existing env vars.');
  console.log('  The backend will use the SYSTEM value, not the .env file value.');
  console.log('');
}

show('1. System env var  (what backend sees if already set)', systemSecret, LAST_TS, LAST_BODY, LAST_SIG);
console.log('');
show('2. Root .env file  ' + rootEnv, rootSecret, LAST_TS, LAST_BODY, LAST_SIG);
console.log('');
show('3. apps/backend/.env ' + beEnv, beSecret, LAST_TS, LAST_BODY, LAST_SIG);
console.log('');

// ─── Conclusion ───────────────────────────────────────────────────────────────

console.log('─── Conclusion ──────────────────────────────────────────────────────');
console.log('');

if (systemSecret && systemSecret !== rootSecret) {
  console.log('🔴 ROOT CAUSE FOUND:');
  console.log('   STRIPE_WEBHOOK_SECRET is set in the system/shell environment');
  console.log('   AND it differs from the .env file value.');
  console.log('');
  console.log('   The backend reads the SYSTEM value (dotenv never overwrites it).');
  console.log('   The script reads .env and computes a DIFFERENT signature.');
  console.log('');
  console.log('   Fix options:');
  console.log('   A) Unset the system env var:');
  console.log('      PowerShell: [System.Environment]::SetEnvironmentVariable("STRIPE_WEBHOOK_SECRET", $null, "User")');
  console.log('      Then restart this terminal and rerun dev:backend');
  console.log('');
  console.log('   B) OR: set the .env file to match the system var:');
  console.log('      echo the system secret above, then update STRIPE_WEBHOOK_SECRET in .env');
} else if (!systemSecret && !rootSecret) {
  console.log('🔴 STRIPE_WEBHOOK_SECRET is not set anywhere.');
  console.log('   Add it to .env and restart the backend.');
} else if (rootSecret) {
  const computed = computeHMAC(rootSecret, LAST_TS, LAST_BODY);
  if (computed === LAST_SIG) {
    console.log('✅ Script and .env agree — backend must have a stale secret in memory.');
    console.log('');
    console.log('   The backend is running with an OLD value of STRIPE_WEBHOOK_SECRET.');
    console.log('   tsx watch does NOT reload env vars on file changes.');
    console.log('');
    console.log('   Fix: fully stop (Ctrl+C) and restart the backend:');
    console.log('     npm run dev:backend');
  } else {
    console.log('❌ Script and .env do NOT agree — .env has changed since the last test run.');
    console.log('   Re-run the test script to send a new signature based on the current .env.');
  }
}
console.log('');

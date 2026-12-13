import assert from 'node:assert/strict';
import { userSafeMessage, isTechnicalMessage } from '../src/services/errorMessages.js';

// The login screen rendered whatever string arrived in `message`. These cases
// mirror the strings that actually reached the browser (raw OpenSSL from the
// MongoDB driver) plus the network failures a farmer can realistically hit.
const RAW_OPENSSL =
  '58570000:error:0A000438:SSL routines:ssl3_read_bytes:tlsv1 alert internal error:openssl\\ssl\\record\\rec_layer_s3.c:916:SSL alert number 80';

const LEAK_MARKERS = [
  'error:0A000438',
  'SSL routines',
  'ssl3_read_bytes',
  'rec_layer_s3',
  'openssl',
  'tlsv1 alert',
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'querySrv',
  'MongoServerSelectionError',
  'MongooseError',
  'buffering timed out',
  'fetch failed',
  'TypeError',
  'stack',
];

let failures = 0;
function check(label, fn) {
  try {
    fn();
    console.log(`PASS  ${label}`);
  } catch (err) {
    failures += 1;
    console.log(`FAIL  ${label}\n      ${err.message}`);
  }
}
function assertClean(message, label) {
  for (const marker of LEAK_MARKERS) {
    assert.ok(
      !message.toLowerCase().includes(marker.toLowerCase()),
      `${label}: leaked "${marker}" in: ${message}`
    );
  }
}

console.log('1. Technical infrastructure text is detected...');
check('raw OpenSSL string is recognised as technical', () => {
  assert.equal(isTechnicalMessage(RAW_OPENSSL), true);
});
check('mongo server selection error is recognised as technical', () => {
  assert.equal(isTechnicalMessage('connect ECONNREFUSED 18.132.10.20:27017'), true);
});
check('plain user message is not flagged', () => {
  assert.equal(isTechnicalMessage('Invalid email or password.'), false);
});

console.log('2. The login screen never shows raw technical text...');
check('raw OpenSSL string becomes a friendly message', () => {
  const out = userSafeMessage(RAW_OPENSSL);
  assertClean(out, 'openssl');
  assert.match(out, /unavailable|try again|connect/i);
});
check('ECONNREFUSED becomes a friendly message', () => {
  const out = userSafeMessage('connect ECONNREFUSED 127.0.0.1:5000');
  assertClean(out, 'econnrefused');
});
check('fetch failed becomes a friendly message', () => {
  const out = userSafeMessage('TypeError: fetch failed');
  assertClean(out, 'fetch');
});

console.log('3. Genuine application messages pass through unchanged...');
check('invalid credentials is preserved', () => {
  assert.equal(userSafeMessage('Invalid email or password.'), 'Invalid email or password.');
});
check('role message is preserved', () => {
  const msg = 'This account is registered as a buyer. Please switch role to sign in.';
  assert.equal(userSafeMessage(msg), msg);
});
check('empty input falls back to the supplied default', () => {
  assert.equal(userSafeMessage('', 'Unable to sign in. Please try again.'), 'Unable to sign in. Please try again.');
});

console.log('');
if (failures > 0) {
  console.log(`${failures} client error-message test(s) FAILED.`);
  process.exit(1);
}
console.log('ALL CLIENT ERROR MESSAGE TESTS PASSED.');

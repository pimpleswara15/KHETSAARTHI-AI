import assert from 'node:assert/strict';
import { errorHandler } from '../middleware/errorHandler.js';

// Reproduction for the reported login failure: the browser showed the raw
// OpenSSL string below. A technical infrastructure error must never reach the
// client; it belongs in the server log only.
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
  'querySrv',
  'MongoServerSelectionError',
  'MongooseServerSelectionError',
  'buffering timed out',
  'at Object.',
];

function makeRes() {
  return {
    statusCode: null,
    payload: null,
    headersSent: false,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
}

function run(err) {
  const res = makeRes();
  errorHandler(err, { method: 'POST', originalUrl: '/api/auth/login' }, res, () => {});
  return res;
}

function assertNoLeak(res, label) {
  const message = String(res.payload?.message || '');
  for (const marker of LEAK_MARKERS) {
    assert.ok(
      !message.toLowerCase().includes(marker.toLowerCase()),
      `${label}: leaked technical text "${marker}" in message: ${message}`
    );
  }
  assert.equal(res.payload?.success, false, `${label}: response must report success:false`);
  assert.ok(message.length > 0, `${label}: a user-facing message is required`);
}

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

console.log('1. A raw OpenSSL/TLS error must not reach the client...');
check('OpenSSL message is replaced with a user-facing one', () => {
  const err = new Error(RAW_OPENSSL);
  const res = run(err);
  assertNoLeak(res, 'openssl');
  assert.ok(res.statusCode >= 500, `expected a 5xx status, got ${res.statusCode}`);
});

console.log('2. MongoDB connection failures must not reach the client...');
check('server selection error is sanitised', () => {
  const err = new Error(
    'connect ECONNREFUSED 18.132.10.20:27017 (querySrv ECONNREFUSED _mongodb._tcp.cluster0.example.mongodb.net)'
  );
  err.name = 'MongooseServerSelectionError';
  const res = run(err);
  assertNoLeak(res, 'mongo');
  assert.equal(res.statusCode, 503, `database outage should be 503, got ${res.statusCode}`);
});

check('buffering timeout is sanitised', () => {
  const err = new Error('Operation `users.findOne()` buffering timed out after 10000ms');
  const res = run(err);
  assertNoLeak(res, 'buffering');
  assert.equal(res.statusCode, 503);
});

console.log('3. Existing error behaviour must be preserved...');
check('validation errors still return their own message', () => {
  const err = new Error('Validation failed');
  err.name = 'ValidationError';
  err.errors = { email: { message: 'Email is required.' } };
  const res = run(err);
  assert.equal(res.statusCode, 400);
  assert.equal(res.payload.message, 'Email is required.');
});

check('duplicate key still reports the existing account', () => {
  const err = new Error('E11000 duplicate key error');
  err.code = 11000;
  const res = run(err);
  assert.equal(res.statusCode, 409);
  assert.match(res.payload.message, /already exists/i);
});

check('explicit application errors keep their status and message', () => {
  const err = new Error('This account is currently suspended.');
  err.statusCode = 403;
  const res = run(err);
  assert.equal(res.statusCode, 403);
  assert.equal(res.payload.message, 'This account is currently suspended.');
});

console.log('4. Invalid credentials wording is user-facing...');
check('401 invalid credentials message is understandable', () => {
  const err = new Error('Invalid credentials');
  err.statusCode = 401;
  const res = run(err);
  assert.equal(res.statusCode, 401);
  assert.match(res.payload.message, /invalid email or password/i);
});

console.log('');
if (failures > 0) {
  console.log(`${failures} login error-handling test(s) FAILED.`);
  process.exit(1);
}
console.log('ALL LOGIN ERROR HANDLING TESTS PASSED.');

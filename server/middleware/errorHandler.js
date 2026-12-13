/**
 * Central API error handler.
 *
 * Two rules:
 *   1. The client only ever receives a message written for a person.
 *   2. The full technical error (stack included) is logged on the server, where
 *      an operator can act on it.
 *
 * This exists because an Atlas TLS failure used to be returned verbatim:
 *   "58570000:error:0A000438:SSL routines:ssl3_read_bytes:tlsv1 alert internal error..."
 * A farmer cannot do anything with that, and it exposes internal infrastructure.
 */

const SERVICE_UNAVAILABLE_MESSAGE = 'Service temporarily unavailable. Please try again.';
const GENERIC_SERVER_MESSAGE = 'Something went wrong on our side. Please try again.';
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password.';

const NETWORK_OR_DATABASE_PATTERNS = [
  /Mongo(?:ServerSelection|Network|Timeout|NotConnected|Parse)?Error/i,
  /Mongoose\w*Error/i,
  /server selection/i,
  /buffering timed out/i,
  /topology is closed/i,
  /client must be connected/i,
  /\b(?:ECONNREFUSED|ECONNRESET|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|EPIPE|EHOSTUNREACH|ENETUNREACH|ESERVFAIL)\b/,
  /querySrv|queryTxt/i,
  /getaddrinfo/i,
];

const TLS_PATTERNS = [
  /error:[0-9a-f]{6,}:/i,
  /\bSSL routines\b/i,
  /ssl3_read_bytes/i,
  /rec_layer_s3/i,
  /\bopenssl\b/i,
  /tlsv1 alert/i,
  /ssl alert number/i,
  /ERR_SSL_/i,
];

const STACK_PATTERNS = [/\n\s+at\s/, /\bat\s+\S+\s+\(?[^\s)]*:\d+:\d+\)?/];

function messageOf(err) {
  return typeof err?.message === 'string' ? err.message.trim() : '';
}

function matchesAny(value, patterns) {
  return patterns.some((pattern) => pattern.test(value));
}

function isTechnicalMessage(message) {
  if (!message) return false;
  return (
    matchesAny(message, NETWORK_OR_DATABASE_PATTERNS) ||
    matchesAny(message, TLS_PATTERNS) ||
    matchesAny(message, STACK_PATTERNS)
  );
}

function isInfrastructureFailure(err) {
  const message = messageOf(err);
  const name = String(err?.name || '');
  const code = typeof err?.code === 'string' ? err.code : '';

  if (matchesAny(name, NETWORK_OR_DATABASE_PATTERNS)) return true;
  if (matchesAny(message, NETWORK_OR_DATABASE_PATTERNS)) return true;
  if (matchesAny(message, TLS_PATTERNS)) return true;
  if (matchesAny(code, NETWORK_OR_DATABASE_PATTERNS)) return true;
  return false;
}

function normaliseStatus(err) {
  const candidate = Number(err?.statusCode || err?.status);
  if (!Number.isInteger(candidate) || candidate < 400 || candidate > 599) return 500;
  return candidate;
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let statusCode = normaliseStatus(err);
  let message = messageOf(err);

  // Schema validation keeps the specific field message: it tells the user what
  // to fix and contains no infrastructure detail.
  if (err?.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors || {})
      .map((entry) => entry?.message)
      .filter(Boolean);
    message = messages[0] || 'Please check the information you entered.';
  } else if (err?.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier.';
  } else if (err?.code === 11000) {
    statusCode = 409;
    message = 'An account with this email already exists.';
  } else if (err?.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'Uploaded file exceeds the 5 MB limit.';
  } else if (statusCode >= 500) {
    // Never pass driver, DNS, TLS or runtime text through to the client.
    if (isInfrastructureFailure(err)) {
      statusCode = 503;
      message = SERVICE_UNAVAILABLE_MESSAGE;
    } else {
      message = GENERIC_SERVER_MESSAGE;
    }
  } else if (statusCode === 401 && /invalid credentials/i.test(message)) {
    message = INVALID_CREDENTIALS_MESSAGE;
  } else if (!message || isTechnicalMessage(message)) {
    // A 4xx with no usable message, or one that still carries internals.
    message = statusCode === 401 ? INVALID_CREDENTIALS_MESSAGE : 'Please check the information you entered.';
  }

  // Server-side detail for operators. Deliberately excludes request bodies so
  // passwords and tokens are never written to the log.
  console.error('[API Error]', {
    method: req?.method,
    path: req?.originalUrl,
    status: statusCode,
    name: err?.name,
    code: typeof err?.code === 'string' ? err.code : undefined,
    message: err?.message,
    stack: err?.stack,
  });

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

/**
 * User-facing error text.
 *
 * Infrastructure failures (OpenSSL/TLS, DNS, MongoDB, fetch) are never useful to
 * a farmer or buyer, and they leak internals into the UI. The backend now
 * sanitises its own 5xx responses, and this module is the second line of
 * defence: any technical string that still arrives is replaced with something
 * understandable before it can reach a screen.
 */

export const DEFAULT_CONNECTION_MESSAGE = 'Unable to connect to the server. Please try again.';
export const DEFAULT_SERVER_MESSAGE = 'Service temporarily unavailable. Please try again.';

const TECHNICAL_PATTERNS = [
  // OpenSSL / TLS handshake failures, including the reported alert 80.
  /error:[0-9a-f]{6,}:/i,
  /\bSSL routines\b/i,
  /ssl3_read_bytes/i,
  /rec_layer_s3/i,
  /\bopenssl\b/i,
  /tlsv1 alert/i,
  /ssl alert number/i,
  // Network and DNS failures.
  /\b(ECONNREFUSED|ECONNRESET|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|EPIPE|EHOSTUNREACH|ENETUNREACH)\b/,
  /querySrv|queryTxt/i,
  /getaddrinfo/i,
  // Database driver failures.
  /Mongo(ServerSelection|Network|Timeout|NotConnected|Parse)?Error/i,
  /Mongoose\w*Error/i,
  /buffering timed out/i,
  /\bE11000\b/,
  /mongodb(\+srv)?:\/\//i,
  // Browser fetch and runtime failures.
  /fetch failed/i,
  /^TypeError\b/,
  /^ReferenceError\b/,
  /^SyntaxError\b/,
  /node:internal/i,
  // Stack frames.
  /\n\s+at\s/,
  /\bat\s+\S+\s+\(?[^\s)]*:\d+:\d+\)?/,
];

/**
 * True when a string is internal machinery rather than a message written for a
 * person. Non-strings and empty values are not "technical" — callers fall back.
 */
export function isTechnicalMessage(value) {
  if (typeof value !== 'string') return false;
  const text = value.trim();
  if (!text) return false;
  return TECHNICAL_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Returns a safe message: the original when it is human-readable, otherwise the
 * supplied fallback (or a sensible default).
 */
export function userSafeMessage(value, fallback = DEFAULT_CONNECTION_MESSAGE) {
  if (typeof value !== 'string') return fallback;
  const text = value.trim();
  if (!text) return fallback;
  if (isTechnicalMessage(text)) return fallback;
  return text;
}

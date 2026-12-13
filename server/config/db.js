import mongoose from 'mongoose';

const RETRYABLE_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ESERVFAIL',
]);

const MAX_ATTEMPTS = 3;
const BASE_RETRY_DELAY_MS = 1000;
const SERVER_SELECTION_TIMEOUT_MS = 10000;

const READY_STATE_LABELS = ['disconnected', 'connected', 'connecting', 'disconnecting'];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isRetryableConnectionError(err) {
  const code = err?.code || err?.reason?.code;
  if (RETRYABLE_CODES.has(code)) return true;

  const message = String(err?.message || '');
  return /ServerSelection|querySrv|queryTxt|getaddrinfo|ECONNREFUSED|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN/i.test(
    message
  );
}

/**
 * Normalised connection state for /api/health. Never includes the URI, so
 * credentials cannot leak through the endpoint.
 */
export function getDatabaseState() {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    status: READY_STATE_LABELS[readyState] || 'unknown',
    host: mongoose.connection.host || null,
  };
}

let listenersRegistered = false;
let hasConnectedOnce = false;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('disconnected', () => {
    // A failed first connection also emits "disconnected"; only report a lost
    // connection after one has actually been established.
    if (!hasConnectedOnce) return;
    console.error(
      '[MongoDB] Connection lost. Authenticated requests will return 503 until the connection is restored.'
    );
  });

  mongoose.connection.on('reconnected', () => {
    console.log('[MongoDB] Connection restored.');
  });
}

export async function connectDatabase() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error(
      'MONGO_URI environment variable is missing. Configure it in .env before starting the server.'
    );
  }

  mongoose.set('strictQuery', true);
  // Fail fast when the database is unreachable. Buffering would make login
  // spin for 10s before returning the same 503; a clear, quick error is better.
  mongoose.set('bufferCommands', false);
  registerConnectionListeners();

  let lastError = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
      });

      hasConnectedOnce = true;
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host}`);
      }
      return conn;
    } catch (err) {
      lastError = err;
      const retryable = isRetryableConnectionError(err);

      if (!retryable || attempt === MAX_ATTEMPTS) break;

      const delay = BASE_RETRY_DELAY_MS * 2 ** (attempt - 1);
      console.warn(
        `[MongoDB] Connection attempt ${attempt}/${MAX_ATTEMPTS} failed (${err.code || err.name || 'error'}). Retrying in ${delay}ms...`
      );
      await wait(delay);
    }
  }

  throw lastError;
}

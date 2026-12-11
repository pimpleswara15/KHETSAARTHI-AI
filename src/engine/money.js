/**
 * Pure INR money arithmetic using integer paise internally
 * to prevent IEEE-754 floating-point drift (e.g. 0.1 + 0.2 !== 0.3 or 1.005 * 100).
 */

export const CURRENCY = 'INR';
export const CURRENCY_SYMBOL = '₹';

/**
 * Convert a rupee amount into exact rounded integer paise.
 */
export function toPaise(rupees) {
  const num = Number(rupees);
  if (!Number.isFinite(num)) return 0;
  // Scale via exponential notation when valid to avoid binary half-up edge drift (e.g. 1.005)
  const scaled = Number(`${Math.abs(num)}e2`);
  const rounded = Number.isFinite(scaled) ? Math.round(scaled) : Math.round(Math.abs(num) * 100);
  return num < 0 ? -rounded : rounded;
}

/**
 * Convert integer paise back to INR with 2 decimal places.
 */
export function fromPaise(paise) {
  const num = Number(paise);
  if (!Number.isFinite(num)) return 0;
  return Math.trunc(num) / 100;
}

/**
 * Round a rupee value accurately to 2 decimal places (INR paise precision).
 */
export function roundInr(value) {
  return fromPaise(toPaise(value));
}

/**
 * Add multiple INR rupee amounts accurately in integer paise.
 */
export function addInr(...values) {
  const totalPaise = values.reduce((sum, val) => sum + toPaise(val), 0);
  return fromPaise(totalPaise);
}

/**
 * Subtract INR amounts accurately in integer paise: base - sum(deductions).
 */
export function subtractInr(base, ...deductions) {
  const deductionPaise = deductions.reduce((sum, val) => sum + toPaise(val), 0);
  return fromPaise(toPaise(base) - deductionPaise);
}

/**
 * Multiply quantity (kg or units) by an INR rate and round cleanly to paise.
 */
export function multiplyInr(quantity, ratePerUnit) {
  const q = Number(quantity);
  const r = Number(ratePerUnit);
  if (!Number.isFinite(q) || !Number.isFinite(r)) return 0;
  // Perform rate in paise first to preserve unit precision
  const ratePaise = toPaise(r);
  const totalPaise = Math.round(q * ratePaise);
  return fromPaise(totalPaise);
}

/**
 * Calculate percentage of an INR base amount cleanly in paise.
 */
export function percentOfInr(baseInr, percent) {
  const pct = Number(percent);
  if (!Number.isFinite(pct) || pct <= 0) return 0;
  const basePaise = toPaise(baseInr);
  const resultPaise = Math.round((basePaise * pct) / 100);
  return fromPaise(resultPaise);
}

/**
 * Divide an INR total by quantity to get per-kg realization rounded to paise.
 */
export function perKgInr(totalInr, quantityKg) {
  const qty = Number(quantityKg);
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  const totalPaise = toPaise(totalInr);
  return fromPaise(Math.round(totalPaise / qty));
}

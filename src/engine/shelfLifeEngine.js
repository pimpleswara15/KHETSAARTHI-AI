
import { getShelfLife } from './cropCatalog.js';
import { daysSinceHarvest } from './normalize.js';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function safeNonNegativeNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : fallback;
}

function resolveAgeDays(ageDays, harvestDate, referenceDate) {
  if (
    ageDays !== undefined &&
    ageDays !== null &&
    ageDays !== '' &&
    Number.isFinite(Number(ageDays)) &&
    Number(ageDays) >= 0
  ) {
    return Number(ageDays);
  }

  return safeNonNegativeNumber(
    daysSinceHarvest(harvestDate, referenceDate),
    0
  );
}

function normalizeStorage(storage) {
  return storage === 'cold' ? 'cold' : 'ambient';
}

/**
 * Pure Shelf Life Engine.
 * Estimates remaining selling window from crop perishability tier, harvest date,
 * and storage mode.
 *
 * All outputs are estimates, never measured quality.
 */
export function estimateRemainingShelfLife({
  cropName,
  category,
  harvestDate,
  ageDays,
  horizonDays = 0,
  storage = 'ambient',
  referenceDate = new Date(),
} = {}) {
  const shelf = getShelfLife(cropName, category);

  const resolvedAgeDays = resolveAgeDays(
    ageDays,
    harvestDate,
    referenceDate
  );

  const safeHorizonDays = safeNonNegativeNumber(horizonDays, 0);
  const normalizedStorage = normalizeStorage(storage);

  const storageMultiplier =
    normalizedStorage === 'cold' ? 1.6 : 1;

  const effectiveMaxDays = Math.round(
    shelf.shelfLifeDays * storageMultiplier
  );

  const projectedAge = resolvedAgeDays + safeHorizonDays;

  const remainingDays = Math.max(
    0,
    effectiveMaxDays - projectedAge
  );

  const approachingSpoilage =
    remainingDays <= Math.max(
      1,
      Math.floor(effectiveMaxDays * 0.3)
    ) ||
    projectedAge >= shelf.optimumSellDays;

  const pastExpectedWindow = remainingDays === 0;

  let statusCode = 'within_window';
  let statusLabel = 'Within Typical Selling Window (Estimate)';

  if (pastExpectedWindow) {
    statusCode = 'past_typical_window';
    statusLabel =
      'Past Estimated Shelf-Life Window — Immediate Quality Inspection Recommended';
  } else if (approachingSpoilage) {
    statusCode = 'approaching_spoilage';
    statusLabel =
      'Approaching Estimated Shelf-Life Limit — Prioritise Sale';
  }

  return {
    cropName: String(cropName || '').trim() || 'Crop',
    tier: shelf.tier,
    storage: normalizedStorage,
    ageDays: resolvedAgeDays,
    projectedAgeDays: projectedAge,
    typicalShelfLifeDays: effectiveMaxDays,
    optimumSellDays: shelf.optimumSellDays,
    estimatedRemainingDays: remainingDays,
    approachingSpoilage,
    pastExpectedWindow,
    statusCode,
    statusLabel,
    isMeasuredQuality: false,
    sourceCode: 'shelf_life_heuristic_estimate',
    disclaimer:
      'Remaining shelf life is a heuristic estimate derived from crop category, harvest date and storage mode — not a physical quality measurement or guaranteed spoilage countdown.',
  };
}

/**
 * Project post-harvest fractional quantity loss over age + horizon days.
 */
export function projectSpoilage({
  cropName,
  category,
  ageDays,
  horizonDays = 0,
  referenceDate,
  harvestDate,
  storage = 'ambient',
} = {}) {
  const shelf = getShelfLife(cropName, category);

  const age = resolveAgeDays(
    ageDays,
    harvestDate,
    referenceDate
  );

  const safeHorizonDays = safeNonNegativeNumber(horizonDays, 0);
  const normalizedStorage = normalizeStorage(storage);

  const effectiveDays = Math.max(
    0,
    age + safeHorizonDays - shelf.graceDays
  );

  const storageFactor =
    normalizedStorage === 'cold' ? 0.35 : 1;

  const lossFraction = clamp(
    shelf.dailyLossRate * effectiveDays * storageFactor,
    0,
    shelf.maxLossFraction
  );

  return {
    tier: shelf.tier,
    shelfLifeDays: shelf.shelfLifeDays,
    optimumSellDays: shelf.optimumSellDays,
    ageDays: age,
    horizonDays: safeHorizonDays,
    lossFraction: Math.round(lossFraction * 1000) / 1000,
    lossPercent: Math.round(lossFraction * 100),
    storage: normalizedStorage,
    isMeasuredQuality: false,
    sourceCode: 'spoilage_linear_estimate',
    sourceLabel:
      'Estimated post-harvest loss from crop perishability tier, storage mode and days since harvest — not a guaranteed spoilage date.',
  };
}

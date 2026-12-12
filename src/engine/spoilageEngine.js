
import { multiplyInr, roundInr } from './money.js';
import {
  estimateRemainingShelfLife,
  projectSpoilage,
} from './shelfLifeEngine.js';
import {
  findCropBenchmark,
  normalizeCropRecord,
} from './normalize.js';

function safeNonNegativeNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : fallback;
}

function normalizeCropName(value) {
  return String(value || '').trim().toLowerCase();
}

function calculateBuyerDemand(buyerProfiles, cropKey) {
  if (!cropKey || !Array.isArray(buyerProfiles)) {
    return 0;
  }

  return buyerProfiles.reduce((total, buyer) => {
    if (!buyer || typeof buyer !== 'object') {
      return total;
    }

    const interestedCrops = Array.isArray(buyer.interestedCrops)
      ? buyer.interestedCrops
      : [];

    const isInterested = interestedCrops.some(
      (crop) => normalizeCropName(crop) === cropKey
    );

    if (!isInterested) {
      return total;
    }

    const quantity = safeNonNegativeNumber(
      buyer.requiredQuantity ?? buyer.requiredQuantityKg,
      0
    );

    const nextTotal = total + quantity;

    return Number.isFinite(nextTotal) ? nextTotal : total;
  }, 0);
}

/**
 * Pure Spoilage & Unsold Risk Engine.
 *
 * Estimates unsold quantity, value at risk (INR), and selling urgency
 * from shelf-life boundaries and expected demand.
 *
 * All outputs are estimates, not measured physical quality.
 */
export function evaluateSpoilageRisk({
  crop,
  expectedDemandKg = null,
  buyerProfiles = [],
  storage = 'ambient',
  horizonDays = 0,
  referenceDate = new Date(),
} = {}) {
  const norm = normalizeCropRecord(crop);

  const availableKg = safeNonNegativeNumber(
    norm.effectiveAvailableKg,
    0
  );

  const safeHorizonDays = safeNonNegativeNumber(horizonDays, 0);

  const shelfEstimate = estimateRemainingShelfLife({
    cropName: norm.cropName,
    category: norm.category,
    harvestDate: norm.harvestDate,
    horizonDays: safeHorizonDays,
    storage,
    referenceDate,
  });

  const spoilage = projectSpoilage({
    cropName: norm.cropName,
    category: norm.category,
    ageDays: shelfEstimate.ageDays,
    horizonDays: safeHorizonDays,
    storage,
  });

  const estimatedSpoilageLossKg = Math.min(
    availableKg,
    Math.round(availableKg * spoilage.lossFraction)
  );

  const sellableKg = Math.max(
    0,
    availableKg - estimatedSpoilageLossKg
  );

  // Resolve demand from explicit input first.
  // Otherwise use buyer demand and historical benchmark demand.
  let resolvedDemandKg =
    expectedDemandKg !== null &&
      expectedDemandKg !== undefined &&
      expectedDemandKg !== '' &&
      Number.isFinite(Number(expectedDemandKg)) &&
      Number(expectedDemandKg) >= 0
      ? Number(expectedDemandKg)
      : null;

  if (resolvedDemandKg === null) {
    const cropKey = normalizeCropName(norm.cropName);

    const buyerDemand = calculateBuyerDemand(
      buyerProfiles,
      cropKey
    );

    const benchmark = findCropBenchmark(norm.cropName);

    const benchmarkDemand = benchmark
      ? safeNonNegativeNumber(benchmark.historicalDailyDemandKg, 0) * 7
      : 0;

    resolvedDemandKg =
      buyerDemand > 0 && benchmarkDemand > 0
        ? Math.round((buyerDemand + benchmarkDemand) / 2)
        : Math.max(buyerDemand, benchmarkDemand);
  }

  const unsoldAboveDemandKg =
    availableKg > 0
      ? Math.max(0, Math.round(sellableKg - resolvedDemandKg))
      : 0;

  const estimatedUnsoldKg = Math.min(
    availableKg,
    estimatedSpoilageLossKg + unsoldAboveDemandKg
  );

  const valueAtRiskInr = roundInr(
    multiplyInr(
      estimatedUnsoldKg,
      safeNonNegativeNumber(norm.unitPricePerKg, 0)
    )
  );

  // Calculate urgency from remaining shelf life and demand gap.
  let urgencyScore = 0;

  if (availableKg > 0) {
    const shelfUrgency =
      shelfEstimate.estimatedRemainingDays === 0
        ? 55
        : shelfEstimate.approachingSpoilage
          ? 40
          : shelfEstimate.tier === 'high'
            ? 25
            : 10;

    const demandGapRatio =
      estimatedUnsoldKg / availableKg;

    const demandUrgency =
      demandGapRatio >= 0.5
        ? 45
        : demandGapRatio >= 0.25
          ? 30
          : demandGapRatio > 0
            ? 15
            : 5;

    urgencyScore = Math.min(
      100,
      shelfUrgency + demandUrgency
    );
  }

  let urgencyLevel = 'Standard Urgency';
  let urgencyCode = 'urgency_standard';

  if (urgencyScore >= 70) {
    urgencyLevel = 'High Urgency';
    urgencyCode = 'urgency_high';
  } else if (urgencyScore >= 40) {
    urgencyLevel = 'Moderate Urgency';
    urgencyCode = 'urgency_moderate';
  }

  return {
    cropId: norm.id,
    cropName: norm.cropName,
    availableKg,
    sellableKg,
    expectedDemandKg: resolvedDemandKg,
    estimatedSpoilageLossKg,
    unsoldAboveDemandKg,
    estimatedUnsoldKg,
    valueAtRiskInr,
    urgencyScore,
    urgencyLevel,
    urgencyCode,
    shelfLife: shelfEstimate,
    spoilageProjection: spoilage,
    isMeasuredQuality: false,
    disclaimer:
      'Unsold quantity and value at risk are deterministic estimates from harvest age, perishability assumptions, and demand inputs — not guaranteed physical spoilage.',
  };
}

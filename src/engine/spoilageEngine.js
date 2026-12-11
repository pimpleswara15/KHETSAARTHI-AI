import { multiplyInr, roundInr } from './money.js';
import { estimateRemainingShelfLife, projectSpoilage } from './shelfLifeEngine.js';
import { findCropBenchmark, normalizeCropRecord } from './normalize.js';

/**
 * Pure Spoilage & Unsold Risk Engine.
 * Estimates unsold quantity, value at risk (INR), and selling urgency from
 * shelf life boundaries and expected demand.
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
  const availableKg = norm.effectiveAvailableKg;

  const shelfEstimate = estimateRemainingShelfLife({
    cropName: norm.cropName,
    category: norm.category,
    harvestDate: norm.harvestDate,
    horizonDays,
    storage,
    referenceDate,
  });

  const spoilage = projectSpoilage({
    cropName: norm.cropName,
    category: norm.category,
    ageDays: shelfEstimate.ageDays,
    horizonDays,
    storage,
  });

  const estimatedSpoilageLossKg = Math.round(availableKg * spoilage.lossFraction);
  const sellableKg = Math.max(0, availableKg - estimatedSpoilageLossKg);

  // Determine demand baseline from explicit input OR buyerProfiles/benchmark
  let resolvedDemandKg =
    expectedDemandKg !== null && expectedDemandKg !== undefined && Number.isFinite(Number(expectedDemandKg))
      ? Math.max(0, Number(expectedDemandKg))
      : null;

  if (resolvedDemandKg === null) {
    const cropKey = norm.cropName.toLowerCase();
    const buyerDemand = (Array.isArray(buyerProfiles) ? buyerProfiles : [])
      .filter(
        (b) =>
          Array.isArray(b.interestedCrops) &&
          b.interestedCrops.some((ic) => String(ic).trim().toLowerCase() === cropKey)
      )
      .reduce((sum, b) => sum + Math.max(0, Number(b.requiredQuantity ?? b.requiredQuantityKg) || 0), 0);

    const bench = findCropBenchmark(norm.cropName);
    const benchDemand = bench ? bench.historicalDailyDemandKg * 7 : 0;
    resolvedDemandKg =
      buyerDemand > 0 && benchDemand > 0
        ? Math.round((buyerDemand + benchDemand) / 2)
        : Math.max(buyerDemand, benchDemand);
  }

  const unsoldAboveDemandKg = availableKg > 0 ? Math.max(0, Math.round(sellableKg - resolvedDemandKg)) : 0;
  const estimatedUnsoldKg = Math.min(availableKg, estimatedSpoilageLossKg + unsoldAboveDemandKg);
  const valueAtRiskInr = roundInr(multiplyInr(estimatedUnsoldKg, norm.unitPricePerKg));

  // Calculate urgency combining remaining shelf life & demand gap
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

    const demandGapRatio = availableKg > 0 ? estimatedUnsoldKg / availableKg : 0;
    const demandUrgency =
      demandGapRatio >= 0.5 ? 45 : demandGapRatio >= 0.25 ? 30 : demandGapRatio > 0 ? 15 : 5;

    urgencyScore = Math.min(100, shelfUrgency + demandUrgency);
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

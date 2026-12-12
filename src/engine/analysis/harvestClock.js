
import {
  daysSinceHarvest,
  inferPerishabilityTier,
  normalizeCropRecord,
} from '../normalize.js';

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function safeNonNegativeNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : fallback;
}

/**
 * Harvest Survival Clock.
 * Estimates selling priority without fabricating exact spoilage countdowns.
 */
export function analyzeHarvestClock(
  crops = [],
  referenceDate = new Date()
) {
  const disclaimer =
    'Displays estimated selling priority based on crop perishability tier, harvest age, and remaining volume — never an exact guaranteed shelf-life countdown.';

  const safeCrops = safeArray(crops).filter(
    (rawCrop) =>
      rawCrop &&
      typeof rawCrop === 'object' &&
      !Array.isArray(rawCrop)
  );

  if (safeCrops.length === 0) {
    return {
      items: [],
      topPriorityCrop: null,
      disclaimer,
    };
  }

  const items = safeCrops.map((rawCrop) => {
    const crop = normalizeCropRecord(rawCrop);

    const availableKg = safeNonNegativeNumber(
      crop.effectiveAvailableKg,
      0
    );

    const perishability = inferPerishabilityTier(
      crop.cropName,
      crop.category
    );

    const ageDays = safeNonNegativeNumber(
      daysSinceHarvest(crop.harvestDate, referenceDate),
      0
    );

    if (
      availableKg <= 0 ||
      crop.availabilityStatus === 'Sold Out'
    ) {
      return {
        cropId: crop.id,
        cropName: crop.cropName,
        category: crop.category,
        availableQtyKg: 0,
        harvestDate: crop.harvestDate,
        daysSinceHarvest: ageDays,
        perishabilityTier: perishability,
        priorityScore: 0,
        priorityLevel: 'Completed / Sold Out',
        priorityCode: 'priority_complete',
        factors: ['No uncommitted stock remains in this lot.'],
        factorCodes: ['lot_sold_out'],
        recommendedNextAction:
          'Lot cleared. Review final selling log in Insights.',
        actionCode: 'review_final_log',
      };
    }

    let score = 20;

    const factors = [];
    const factorCodes = [];

    if (perishability === 'high') {
      score += 32;

      factors.push(
        `${crop.cropName} (${crop.category}) is a high-perishability crop requiring faster turnover.`
      );

      factorCodes.push('high_perishability');
    } else if (perishability === 'medium') {
      score += 18;

      factors.push(
        `${crop.cropName} (${crop.category}) has moderate post-harvest sensitivity.`
      );

      factorCodes.push('medium_perishability');
    } else {
      score += 8;

      factors.push(
        `${crop.cropName} (${crop.category}) generally tolerates longer storage when cured/dry.`
      );

      factorCodes.push('low_perishability');
    }

    if (ageDays >= 6) {
      score += 28;

      factors.push(
        `${ageDays} days have elapsed since the recorded harvest date.`
      );

      factorCodes.push('harvest_age_6_plus');
    } else if (ageDays >= 3) {
      score += 18;

      factors.push(
        `${ageDays} days elapsed since harvest — priority window is narrowing.`
      );

      factorCodes.push('harvest_age_3_to_5');
    } else {
      score += 6;

      factors.push(
        `Recently harvested (${ageDays} day(s) since harvest date).`
      );

      factorCodes.push('recently_harvested');
    }

    if (availableKg >= 800) {
      score += 12;

      factors.push(
        `Large uncommitted quantity (${availableKg} kg) increases clearing workload.`
      );

      factorCodes.push('large_uncommitted_quantity');
    } else if (availableKg >= 300) {
      score += 6;

      factors.push(
        `Moderate uncommitted quantity (${availableKg} kg).`
      );

      factorCodes.push('moderate_uncommitted_quantity');
    }

    if (crop.availabilityStatus === 'Surplus Risk') {
      score += 10;

      factors.push(
        'Lot status is currently marked as Surplus Risk.'
      );

      factorCodes.push('flagged_surplus');
    }

    const priorityScore = Math.min(
      100,
      Math.max(5, Math.round(score))
    );

    let priorityLevel = 'Standard Priority';
    let priorityCode = 'priority_standard';
    let actionCode = 'monitor_and_respond';

    let recommendedNextAction =
      'Monitor regional benchmarks and respond to incoming buyer enquiries.';

    if (priorityScore >= 70) {
      priorityLevel = 'High Priority';
      priorityCode = 'priority_high';
      actionCode = 'contact_buyers_now';

      recommendedNextAction =
        'Estimated high selling priority: contact matched grocery/wholesale buyers immediately or test a split-lot discount in the Simulator.';
    } else if (priorityScore >= 45) {
      priorityLevel = 'Moderate Priority';
      priorityCode = 'priority_moderate';
      actionCode = 'commit_partial_stock_2_3_days';

      recommendedNextAction =
        'Estimated moderate selling priority: review buyer matches and commit partial stock within the next 2–3 days.';
    }

    return {
      cropId: crop.id,
      cropName: crop.cropName,
      category: crop.category,
      availableQtyKg: availableKg,
      harvestDate: crop.harvestDate,
      daysSinceHarvest: ageDays,
      perishabilityTier: perishability,
      priorityScore,
      priorityLevel,
      priorityCode,
      factors,
      factorCodes,
      recommendedNextAction,
      actionCode,
    };
  });

  items.sort(
    (a, b) => b.priorityScore - a.priorityScore
  );

  const activeTop =
    items.find((item) => item.availableQtyKg > 0) || null;

  return {
    items,
    topPriorityCrop: activeTop,
    disclaimer,
  };
}

import {
  daysSinceHarvest,
  inferPerishabilityTier,
  normalizeCropRecord,
} from './cropNormalization.js';

/**
 * Feature F: Harvest Survival Clock
 * Estimates selling priority without fabricating exact spoilage countdowns.
 */
export function analyzeHarvestClock(crops = [], referenceDate = new Date()) {
  if (!Array.isArray(crops) || crops.length === 0) {
    return {
      items: [],
      topPriorityCrop: null,
      disclaimer:
        'Displays estimated selling priority based on crop perishability tier, harvest age, and remaining volume — never an exact guaranteed shelf-life countdown.',
    };
  }

  const items = crops.map((rawCrop) => {
    const crop = normalizeCropRecord(rawCrop);
    const perishability = inferPerishabilityTier(crop.cropName, crop.category);
    const ageDays = daysSinceHarvest(crop.harvestDate, referenceDate);

    if (crop.effectiveAvailableKg <= 0 || crop.availabilityStatus === 'Sold Out') {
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
        factors: ['No uncommitted stock remains in this lot.'],
        recommendedNextAction: 'Lot cleared. Review final selling log in Insights.',
      };
    }

    let score = 20;
    const factors = [];

    if (perishability === 'high') {
      score += 32;
      factors.push(`${crop.cropName} (${crop.category}) is a high-perishability crop requiring faster turnover.`);
    } else if (perishability === 'medium') {
      score += 18;
      factors.push(`${crop.cropName} (${crop.category}) has moderate post-harvest sensitivity.`);
    } else {
      score += 8;
      factors.push(`${crop.cropName} (${crop.category}) generally tolerates longer storage when cured/dry.`);
    }

    if (ageDays >= 6) {
      score += 28;
      factors.push(`${ageDays} days have elapsed since the recorded harvest date.`);
    } else if (ageDays >= 3) {
      score += 18;
      factors.push(`${ageDays} days elapsed since harvest — priority window is narrowing.`);
    } else {
      score += 6;
      factors.push(`Recently harvested (${ageDays} day(s) since harvest date).`);
    }

    if (crop.effectiveAvailableKg >= 800) {
      score += 12;
      factors.push(`Large uncommitted quantity (${crop.effectiveAvailableKg} kg) increases clearing workload.`);
    } else if (crop.effectiveAvailableKg >= 300) {
      score += 6;
      factors.push(`Moderate uncommitted quantity (${crop.effectiveAvailableKg} kg).`);
    }

    if (crop.availabilityStatus === 'Surplus Risk') {
      score += 10;
      factors.push('Lot status is currently marked as Surplus Risk.');
    }

    const priorityScore = Math.min(100, Math.max(5, Math.round(score)));
    let priorityLevel = 'Standard Priority';
    let recommendedNextAction = 'Monitor regional benchmarks and respond to incoming buyer enquiries.';

    if (priorityScore >= 70) {
      priorityLevel = 'High Priority';
      recommendedNextAction =
        'Estimated high selling priority: contact matched grocery/wholesale buyers immediately or test a split-lot discount in the Simulator.';
    } else if (priorityScore >= 45) {
      priorityLevel = 'Moderate Priority';
      recommendedNextAction =
        'Estimated moderate selling priority: review buyer matches and commit partial stock within the next 2–3 days.';
    }

    return {
      cropId: crop.id,
      cropName: crop.cropName,
      category: crop.category,
      availableQtyKg: crop.effectiveAvailableKg,
      harvestDate: crop.harvestDate,
      daysSinceHarvest: ageDays,
      perishabilityTier: perishability,
      priorityScore,
      priorityLevel,
      factors,
      recommendedNextAction,
    };
  });

  items.sort((a, b) => b.priorityScore - a.priorityScore);

  const activeTop = items.find((i) => i.availableQtyKg > 0) || null;

  return {
    items,
    topPriorityCrop: activeTop,
    disclaimer:
      'Displays estimated selling priority based on crop perishability tier, harvest age, and remaining volume — never an exact guaranteed shelf-life countdown.',
  };
}

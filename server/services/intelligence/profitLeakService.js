import { findCropBenchmark, normalizeCropRecord } from './cropNormalization.js';

/**
 * Feature I: Profit Leak Detector
 * Identifies unsold stock exposure, low buyer coverage, potential underpricing vs demo reference,
 * and holding cost drag — without labelling hypothetical savings as actual profit.
 */
export function detectProfitLeaks({
  crops = [],
  buyerProfiles = [],
  holdingCostPerDay = 0,
  holdingDaysAssumed = 3,
}) {
  const leaks = [];
  const dailyHolding = Math.max(0, Number(holdingCostPerDay) || 0);
  const holdDays = Math.max(1, Number(holdingDaysAssumed) || 3);

  for (const rawCrop of crops) {
    const crop = normalizeCropRecord(rawCrop);
    if (crop.effectiveAvailableKg <= 0 || crop.availabilityStatus === 'Sold Out') continue;

    const benchmark = findCropBenchmark(crop.cropName);
    const cropKey = crop.cropName.toLowerCase();
    const matchingBuyers = buyerProfiles.filter(
      (b) =>
        Array.isArray(b.interestedCrops) &&
        b.interestedCrops.some((ic) => String(ic).trim().toLowerCase() === cropKey)
    );
    const buyerDemandKg = matchingBuyers.reduce(
      (sum, b) => sum + Math.max(0, Number(b.requiredQuantity) || 0),
      0
    );

    // 1. Excess unsold / uncovered inventory
    const uncoveredKg = Math.max(0, crop.effectiveAvailableKg - buyerDemandKg);
    if (matchingBuyers.length === 0) {
      const impact = Math.round(crop.effectiveAvailableKg * crop.unitPricePerKg);
      leaks.push({
        id: `leak-nobuyer-${crop.id}`,
        cropId: crop.id,
        cropName: crop.cropName,
        issue: 'No Matched Platform Buyers for Available Stock',
        severity: 'High',
        estimatedFinancialImpact: impact > 0 ? impact : null,
        impactLabel:
          impact > 0
            ? `Up to ₹${impact} revenue at risk (hypothetical estimate if stock remains unsold)`
            : 'Impact cannot be calculated without an asking price',
        reason: `${crop.effectiveAvailableKg} kg of ${crop.cropName} has 0 matching registered buyers on the platform.`,
        recommendedAction:
          'Split the lot into smaller grocery-friendly quantities or broaden buyer outreach in nearby districts.',
      });
    } else if (uncoveredKg > 0 && uncoveredKg >= crop.effectiveAvailableKg * 0.25) {
      const impact = Math.round(uncoveredKg * crop.unitPricePerKg);
      leaks.push({
        id: `leak-excess-${crop.id}`,
        cropId: crop.id,
        cropName: crop.cropName,
        issue: 'Unmatched Excess Inventory Above Current Buyer Demand',
        severity: uncoveredKg >= crop.effectiveAvailableKg * 0.5 ? 'High' : 'Medium',
        estimatedFinancialImpact: impact > 0 ? impact : null,
        impactLabel:
          impact > 0
            ? `~₹${impact} uncommitted exposure across ${uncoveredKg} kg (estimate)`
            : 'Impact unavailable',
        reason: `Available quantity (${crop.effectiveAvailableKg} kg) exceeds total matched buyer demand (${buyerDemandKg} kg) by ${uncoveredKg} kg.`,
        recommendedAction:
          'Contact matching buyers for committed quantities and test a partial-lot discount in Smart Price Simulator.',
      });
    }

    // 2. Possible underpricing against labelled historical benchmark
    if (benchmark && crop.unitPricePerKg > 0 && crop.unitPricePerKg < benchmark.suggestedRange[0]) {
      const gapPerKg = Number((benchmark.suggestedRange[0] - crop.unitPricePerKg).toFixed(2));
      const potentialDiff = Math.round(gapPerKg * crop.effectiveAvailableKg);
      leaks.push({
        id: `leak-underprice-${crop.id}`,
        cropId: crop.id,
        cropName: crop.cropName,
        issue: 'Asking Price Below Historical Demo Benchmark Range',
        severity: 'Medium',
        estimatedFinancialImpact: potentialDiff,
        impactLabel: `~₹${potentialDiff} hypothetical revenue gap vs ₹${benchmark.suggestedRange[0]}/kg benchmark floor (not guaranteed)`,
        reason: `Your asking price (₹${crop.unitPricePerKg}/kg) is ₹${gapPerKg}/kg below the ${benchmark.source} lower bound (₹${benchmark.suggestedRange[0]}/kg).`,
        recommendedAction:
          'Review buyer offers in Negotiation Coach before locking a lower price unless clearing urgent surplus.',
      });
    }
  }

  // 3. Explicit user-supplied holding cost drag across active inventory
  const activeLotsCount = crops.filter((c) => normalizeCropRecord(c).effectiveAvailableKg > 0).length;
  if (dailyHolding > 0 && activeLotsCount > 0) {
    const assumedHoldingDrag = Math.round(dailyHolding * holdDays);
    leaks.push({
      id: 'leak-holding-cost',
      cropId: null,
      cropName: 'Active Inventory',
      issue: `Holding Cost Drag (${holdDays}-Day Storage Assumption)`,
      severity: 'Low',
      estimatedFinancialImpact: assumedHoldingDrag,
      impactLabel: `₹${assumedHoldingDrag} estimated expense over ${holdDays} days (from your holding cost input)`,
      reason: `Delaying sale across ${activeLotsCount} active lot(s) incurs ₹${dailyHolding}/day in assumed storage/handling expense.`,
      recommendedAction:
        'Compare Sell Now vs Wait scenarios in the Smart Price Simulator to confirm expected gain outweighs holding expense.',
    });
  }

  const totalCalculableExposure = leaks.reduce(
    (sum, item) => sum + (item.estimatedFinancialImpact || 0),
    0
  );

  return {
    leaks,
    totalCalculableExposure,
    disclaimer:
      'Detected issues highlight potential revenue exposure or gaps using recorded inventory, buyer demand, and labelled demo benchmarks. Hypothetical impacts are not guaranteed profits or savings.',
  };
}

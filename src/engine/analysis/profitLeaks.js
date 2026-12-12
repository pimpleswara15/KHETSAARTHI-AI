
import {
  addInr,
  multiplyInr,
  subtractInr,
} from '../money.js';

import {
  findCropBenchmark,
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

function normalizeCropName(value) {
  return String(value || '').trim().toLowerCase();
}

function getMatchingBuyers(buyerProfiles, cropKey) {
  if (!cropKey) return [];

  return safeArray(buyerProfiles).filter((buyer) => {
    if (
      !buyer ||
      typeof buyer !== 'object' ||
      Array.isArray(buyer)
    ) {
      return false;
    }

    return safeArray(buyer.interestedCrops).some(
      (interestedCrop) =>
        normalizeCropName(interestedCrop) === cropKey
    );
  });
}

function getBuyerDemand(buyers) {
  return buyers.reduce((total, buyer) => {
    const quantity = safeNonNegativeNumber(
      buyer.requiredQuantity ?? buyer.requiredQuantityKg,
      0
    );

    const nextTotal = total + quantity;

    return Number.isFinite(nextTotal) ? nextTotal : total;
  }, 0);
}

/**
 * Profit Leak Detector.
 *
 * Identifies unsold exposure, low buyer coverage, possible underpricing
 * versus a labelled demo reference, and holding-cost drag.
 *
 * Hypothetical impacts are never labelled as actual profit or savings.
 */
export function detectProfitLeaks({
  crops = [],
  buyerProfiles = [],
  holdingCostPerDay = 0,
  holdingDaysAssumed = 3,
} = {}) {
  const leaks = [];

  const dailyHolding = safeNonNegativeNumber(
    holdingCostPerDay,
    0
  );

  const holdDays = Math.max(
    1,
    safeNonNegativeNumber(holdingDaysAssumed, 3)
  );

  const normalizedCrops = safeArray(crops)
    .filter(
      (rawCrop) =>
        rawCrop &&
        typeof rawCrop === 'object' &&
        !Array.isArray(rawCrop)
    )
    .map((rawCrop) => normalizeCropRecord(rawCrop));

  const activeCrops = normalizedCrops.filter((crop) => {
    const availableKg = safeNonNegativeNumber(
      crop.effectiveAvailableKg,
      0
    );

    return (
      availableKg > 0 &&
      crop.availabilityStatus !== 'Sold Out'
    );
  });

  for (const crop of activeCrops) {
    const availableKg = safeNonNegativeNumber(
      crop.effectiveAvailableKg,
      0
    );

    const unitPricePerKg = safeNonNegativeNumber(
      crop.unitPricePerKg,
      0
    );

    const benchmark = findCropBenchmark(crop.cropName);

    const cropKey = normalizeCropName(crop.cropName);

    const matchingBuyers = getMatchingBuyers(
      buyerProfiles,
      cropKey
    );

    const buyerDemandKg = getBuyerDemand(matchingBuyers);

    const uncoveredKg = Math.max(
      0,
      availableKg - buyerDemandKg
    );

    if (matchingBuyers.length === 0) {
      const impact = multiplyInr(
        availableKg,
        unitPricePerKg
      );

      leaks.push({
        id: `leak-nobuyer-${crop.id}`,
        code: 'leak_no_buyers',
        cropId: crop.id,
        cropName: crop.cropName,
        issue: 'No Matched Platform Buyers for Available Stock',
        severity: 'High',
        estimatedFinancialImpact:
          impact > 0 ? impact : null,
        impactLabel:
          impact > 0
            ? `Up to ₹${impact} revenue at risk (hypothetical estimate if stock remains unsold)`
            : 'Impact cannot be calculated without an asking price',
        reason:
          `${availableKg} kg of ${crop.cropName} has 0 matching registered buyers on the platform.`,
        reasonCode: 'no_matching_buyers',
        recommendedAction:
          'Split the lot into smaller grocery-friendly quantities or broaden buyer outreach in nearby districts.',
        actionCode: 'split_lot_and_broaden_outreach',
      });
    } else if (
      uncoveredKg > 0 &&
      uncoveredKg >= availableKg * 0.25
    ) {
      const impact = multiplyInr(
        uncoveredKg,
        unitPricePerKg
      );

      leaks.push({
        id: `leak-excess-${crop.id}`,
        code: 'leak_uncovered_excess',
        cropId: crop.id,
        cropName: crop.cropName,
        issue: 'Unmatched Excess Inventory Above Current Buyer Demand',
        severity:
          uncoveredKg >= availableKg * 0.5
            ? 'High'
            : 'Medium',
        estimatedFinancialImpact:
          impact > 0 ? impact : null,
        impactLabel:
          impact > 0
            ? `~₹${impact} uncommitted exposure across ${uncoveredKg} kg (estimate)`
            : 'Impact unavailable',
        reason:
          `Available quantity (${availableKg} kg) exceeds total matched buyer demand (${buyerDemandKg} kg) by ${uncoveredKg} kg.`,
        reasonCode: 'stock_above_matched_demand',
        recommendedAction:
          'Contact matching buyers for committed quantities and test a partial-lot discount in Smart Price Simulator.',
        actionCode: 'contact_buyers_and_test_discount',
      });
    }

    const suggestedRange = benchmark?.suggestedRange;

    if (
      benchmark &&
      Array.isArray(suggestedRange) &&
      suggestedRange.length >= 2 &&
      unitPricePerKg > 0 &&
      unitPricePerKg < safeNonNegativeNumber(
        suggestedRange[0],
        0
      )
    ) {
      const benchmarkFloor = safeNonNegativeNumber(
        suggestedRange[0],
        0
      );

      const gapPerKg = subtractInr(
        benchmarkFloor,
        unitPricePerKg
      );

      const potentialDiff = multiplyInr(
        gapPerKg,
        availableKg
      );

      leaks.push({
        id: `leak-underprice-${crop.id}`,
        code: 'leak_underpriced',
        cropId: crop.id,
        cropName: crop.cropName,
        issue: 'Asking Price Below Historical Demo Benchmark Range',
        severity: 'Medium',
        estimatedFinancialImpact: potentialDiff,
        impactLabel:
          `~₹${potentialDiff} hypothetical revenue gap vs ₹${benchmarkFloor}/kg benchmark floor (not guaranteed)`,
        reason:
          `Your asking price (₹${unitPricePerKg}/kg) is ₹${gapPerKg}/kg below the ${benchmark.source} lower bound (₹${benchmarkFloor}/kg).`,
        reasonCode: 'asking_price_below_benchmark',
        recommendedAction:
          'Review buyer offers in Negotiation Coach before locking a lower price unless clearing urgent surplus.',
        actionCode: 'review_offers_before_discount',
      });
    }
  }

  const activeLotsCount = activeCrops.length;

  if (dailyHolding > 0 && activeLotsCount > 0) {
    const assumedHoldingDrag = multiplyInr(
      dailyHolding,
      holdDays
    );

    leaks.push({
      id: 'leak-holding-cost',
      code: 'leak_holding_cost',
      cropId: null,
      cropName: 'Active Inventory',
      issue: `Holding Cost Drag (${holdDays}-Day Storage Assumption)`,
      severity: 'Low',
      estimatedFinancialImpact: assumedHoldingDrag,
      impactLabel:
        `₹${assumedHoldingDrag} estimated expense over ${holdDays} days (from your holding cost input)`,
      reason:
        `Delaying sale across ${activeLotsCount} active lot(s) incurs ₹${dailyHolding}/day in assumed storage/handling expense.`,
      reasonCode: 'holding_cost_over_days',
      recommendedAction:
        'Compare Sell Now vs Wait scenarios in the Smart Price Simulator to confirm expected gain outweighs holding expense.',
      actionCode: 'compare_sell_now_vs_wait',
    });
  }

  const totalCalculableExposure = leaks.reduce(
    (sum, item) =>
      addInr(
        sum,
        item.estimatedFinancialImpact || 0
      ),
    0
  );

  return {
    leaks,
    totalCalculableExposure,
    disclaimer:
      'Detected issues highlight potential revenue exposure or gaps using recorded inventory, buyer demand, and labelled demo benchmarks. Hypothetical impacts are not guaranteed profits or savings.',
  };
}

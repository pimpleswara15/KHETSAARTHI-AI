
import { addInr, multiplyInr } from '../money.js';
import {
  daysSinceHarvest,
  findCropBenchmark,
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
      (crop) => normalizeCropName(crop) === cropKey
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
 * Surplus Rescue Intelligence.
 *
 * Detects potential unsold produce from recorded crop records
 * and registered buyer interest.
 *
 * Never double-counts committed stock and never claims
 * guaranteed spoilage dates.
 */
export function analyzeSurplusRescue(
  crops = [],
  buyerProfiles = [],
  referenceDate = new Date()
) {
  const safeCrops = safeArray(crops);

  const emptySummary = {
    totalAvailableKg: 0,
    totalCommittedKg: 0,
    totalPotentialUnsoldKg: 0,
    totalEstimatedValueAtRisk: 0,
    highRiskCount: 0,
    mediumRiskCount: 0,
    lowRiskCount: 0,
  };

  const disclaimer =
    'Surplus risk is calculated from recorded quantities, harvest date age, and registered buyer interest. It does not predict guaranteed spoilage dates or losses.';

  if (safeCrops.length === 0) {
    return {
      items: [],
      summary: emptySummary,
      disclaimer,
    };
  }

  const items = safeCrops
    .filter(
      (rawCrop) =>
        rawCrop &&
        typeof rawCrop === 'object' &&
        !Array.isArray(rawCrop)
    )
    .map((rawCrop) => {
      const crop = normalizeCropRecord(rawCrop);

      const availableKg = safeNonNegativeNumber(
        crop.effectiveAvailableKg,
        0
      );

      const committedKg = safeNonNegativeNumber(
        crop.committedKg,
        0
      );

      const harvestedKg = safeNonNegativeNumber(
        crop.harvestedKg,
        0
      );

      const unitPricePerKg = safeNonNegativeNumber(
        crop.unitPricePerKg,
        0
      );

      const cropKey = normalizeCropName(crop.cropName);

      const benchmark = findCropBenchmark(crop.cropName);

      const perishability = inferPerishabilityTier(
        crop.cropName,
        crop.category
      );

      const ageDays = safeNonNegativeNumber(
        daysSinceHarvest(crop.harvestDate, referenceDate),
        0
      );

      const matchingBuyers = getMatchingBuyers(
        buyerProfiles,
        cropKey
      );

      const platformBuyerDemandKg = getBuyerDemand(
        matchingBuyers
      );

      const benchmark7dDemandKg = benchmark
        ? safeNonNegativeNumber(
          benchmark.historicalDailyDemandKg,
          0
        ) * 7
        : 0;

      const expectedDemandKg =
        platformBuyerDemandKg > 0 && benchmark7dDemandKg > 0
          ? Math.round(
            (platformBuyerDemandKg + benchmark7dDemandKg) / 2
          )
          : Math.max(
            platformBuyerDemandKg,
            benchmark7dDemandKg
          );

      const potentialUnsoldKg =
        availableKg > 0
          ? Math.max(
            0,
            Math.round(availableKg - expectedDemandKg)
          )
          : 0;

      const estimatedValueAtRisk = multiplyInr(
        potentialUnsoldKg,
        unitPricePerKg
      );

      const reasons = [];
      const reasonCodes = [];

      let riskPoints = 0;

      if (
        availableKg <= 0 ||
        crop.availabilityStatus === 'Sold Out'
      ) {
        reasons.push(
          'No uncommitted stock remains available in this lot.'
        );

        reasonCodes.push('lot_sold_out');
      } else {
        const unsoldRatio = potentialUnsoldKg / availableKg;

        if (unsoldRatio >= 0.35) {
          riskPoints += 3;

          reasons.push(
            `High uncommitted stock (${availableKg} kg) exceeds estimated short-term demand (${expectedDemandKg} kg) by ${potentialUnsoldKg} kg.`
          );

          reasonCodes.push('stock_exceeds_short_term_demand');
        } else if (
          unsoldRatio >= 0.15 ||
          potentialUnsoldKg > 0
        ) {
          riskPoints += 2;

          reasons.push(
            `Moderate uncommitted balance (${potentialUnsoldKg} kg above estimated demand of ${expectedDemandKg} kg).`
          );

          reasonCodes.push('moderate_uncommitted_balance');
        }

        if (matchingBuyers.length === 0) {
          riskPoints += 2;

          reasons.push(
            'Low platform buyer interest: no registered buyers currently match this crop.'
          );

          reasonCodes.push('no_matching_buyers');
        } else if (
          platformBuyerDemandKg < availableKg * 0.5
        ) {
          riskPoints += 1;

          reasons.push(
            `Registered buyer interest (${platformBuyerDemandKg} kg across ${matchingBuyers.length} buyer(s)) covers less than half of available stock.`
          );

          reasonCodes.push('buyer_demand_below_half_stock');
        }

        const ageThresholdHigh =
          perishability === 'high'
            ? 4
            : perishability === 'medium'
              ? 7
              : 21;

        const ageThresholdMed =
          perishability === 'high'
            ? 2
            : perishability === 'medium'
              ? 4
              : 12;

        if (ageDays >= ageThresholdHigh) {
          riskPoints += 2;

          reasons.push(
            `Older harvest lot (${ageDays} days since harvest date) for ${crop.category}.`
          );

          reasonCodes.push('harvest_lot_old');
        } else if (ageDays >= ageThresholdMed) {
          riskPoints += 1;

          reasons.push(
            `Harvest lot is ${ageDays} days old and benefits from steady turnover.`
          );

          reasonCodes.push('harvest_lot_ageing');
        }

        if (crop.availabilityStatus === 'Surplus Risk') {
          riskPoints += 1;

          reasons.push(
            'Lot is flagged as Surplus Risk in My Farm.'
          );

          reasonCodes.push('lot_flagged_surplus');
        }

        if (
          benchmark &&
          unitPricePerKg > benchmark.suggestedRange[1]
        ) {
          riskPoints += 1;

          reasons.push(
            `Asking price (₹${unitPricePerKg.toFixed(2)}/kg) sits above historical demo benchmark range (₹${benchmark.suggestedRange[0]}–₹${benchmark.suggestedRange[1]}/kg).`
          );

          reasonCodes.push('asking_price_above_benchmark');
        }
      }

      let riskLevel = 'Low Risk';
      let riskCode = 'risk_low';

      if (
        availableKg > 0 &&
        crop.availabilityStatus !== 'Sold Out'
      ) {
        if (riskPoints >= 4) {
          riskLevel = 'High Risk';
          riskCode = 'risk_high';
        } else if (riskPoints >= 2) {
          riskLevel = 'Medium Risk';
          riskCode = 'risk_medium';
        }
      }

      if (reasons.length === 0) {
        reasons.push(
          'Available stock aligns well with current buyer requirements and lot age.'
        );

        reasonCodes.push('stock_aligned_with_demand');
      }

      const recommendedActions = [];
      const actionCodes = [];

      if (
        availableKg > 0 &&
        crop.availabilityStatus !== 'Sold Out'
      ) {
        if (matchingBuyers.length > 0) {
          recommendedActions.push('Contact matching buyers');
          actionCodes.push('contact_matching_buyers');
        }

        if (ageDays >= 3 || perishability === 'high') {
          recommendedActions.push('Prioritise older stock');
          actionCodes.push('prioritise_older_stock');
        }

        if (availableKg >= 600) {
          recommendedActions.push(
            'Divide large lots into smaller quantities'
          );

          actionCodes.push('split_large_lots');
        }

        if (riskLevel !== 'Low Risk') {
          recommendedActions.push('Offer a suitable discount');
          actionCodes.push('offer_discount');
        }

        if (
          benchmark &&
          unitPricePerKg > benchmark.suggestedRange[1]
        ) {
          recommendedActions.push('Review the asking price');
          actionCodes.push('review_asking_price');
        }

        if (recommendedActions.length === 0) {
          recommendedActions.push(
            'Monitor buyer enquiries and maintain current pricing'
          );

          actionCodes.push('monitor_enquiries');
        }
      }

      return {
        cropId: crop.id,
        cropName: crop.cropName,
        category: crop.category,
        harvestedQtyKg: harvestedKg,
        committedQtyKg: committedKg,
        availableQtyKg: availableKg,
        harvestAgeDays: ageDays,
        perishabilityTier: perishability,
        expectedDemandKg,
        matchingBuyersCount: matchingBuyers.length,
        potentialUnsoldKg,
        estimatedValueAtRisk,
        riskLevel,
        riskCode,
        needsSellingPriority:
          riskLevel === 'High Risk' ||
          (riskLevel === 'Medium Risk' && ageDays >= 3),
        reasons,
        reasonCodes,
        recommendedActions,
        actionCodes,
      };
    });

  const rank = {
    'High Risk': 3,
    'Medium Risk': 2,
    'Low Risk': 1,
  };

  items.sort(
    (a, b) =>
      rank[b.riskLevel] - rank[a.riskLevel] ||
      b.potentialUnsoldKg - a.potentialUnsoldKg
  );

  const summary = items.reduce(
    (acc, item) => ({
      totalAvailableKg:
        acc.totalAvailableKg + item.availableQtyKg,

      totalCommittedKg:
        acc.totalCommittedKg + item.committedQtyKg,

      totalPotentialUnsoldKg:
        acc.totalPotentialUnsoldKg + item.potentialUnsoldKg,

      totalEstimatedValueAtRisk: addInr(
        acc.totalEstimatedValueAtRisk,
        item.estimatedValueAtRisk
      ),

      highRiskCount:
        acc.highRiskCount +
        (item.riskLevel === 'High Risk' ? 1 : 0),

      mediumRiskCount:
        acc.mediumRiskCount +
        (item.riskLevel === 'Medium Risk' ? 1 : 0),

      lowRiskCount:
        acc.lowRiskCount +
        (item.riskLevel === 'Low Risk' ? 1 : 0),
    }),
    emptySummary
  );

  return {
    items,
    summary,
    disclaimer,
  };
}

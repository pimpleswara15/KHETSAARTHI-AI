
import {
  findCropBenchmark,
  normalizeCropRecord,
} from '../normalize.js';

function safeNonNegativeNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : fallback;
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeCropName(value) {
  return String(value || '').trim().toLowerCase();
}

function getBuyerQuantity(buyer) {
  return safeNonNegativeNumber(
    buyer.requiredQuantity ?? buyer.requiredQuantityKg,
    0
  );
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

/**
 * AI Demand Radar.
 *
 * Combines recorded crop quantities, registered buyer demand,
 * and labelled historical demo benchmarks.
 *
 * Never presents historical/demo benchmarks as live market forecasts.
 */
export function analyzeDemandRadar(crops = [], buyerProfiles = []) {
  const safeCrops = safeArray(crops);
  const safeBuyers = safeArray(buyerProfiles);

  const today = new Date().toISOString().slice(0, 10);

  if (safeCrops.length === 0) {
    return {
      items: [],
      strongInterestCrops: [],
      weakDemandCrops: [],
      dataSource:
        'Platform Crop & Buyer Records + Labelled Historical Demo Benchmarks',
      lastUpdated: today,
      disclaimer:
        'Demand trends combine registered platform buyer interest with labelled historical demo benchmarks. They are decision aids, not guaranteed live market forecasts.',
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

      const cropKey = normalizeCropName(crop.cropName);
      const benchmark = findCropBenchmark(crop.cropName);

      const matchingBuyers = getMatchingBuyers(
        safeBuyers,
        cropKey
      );

      const buyerDemandKg = matchingBuyers.reduce(
        (sum, buyer) => {
          const nextTotal = sum + getBuyerQuantity(buyer);

          return Number.isFinite(nextTotal) ? nextTotal : sum;
        },
        0
      );

      const benchmarkWeeklyDemandKg = benchmark
        ? safeNonNegativeNumber(
          benchmark.historicalDailyDemandKg,
          0
        ) * 7
        : 0;

      const availableKg = safeNonNegativeNumber(
        crop.effectiveAvailableKg,
        0
      );

      const referenceDemandKg = Math.max(
        buyerDemandKg,
        benchmarkWeeklyDemandKg
      );

      const coverageRatio =
        availableKg > 0 && referenceDemandKg > 0
          ? referenceDemandKg / availableKg
          : null;

      let trend = 'stable';
      let trendCode = 'demand_stable';

      const reasons = [];
      const reasonCodes = [];

      if (
        availableKg > 0 &&
        matchingBuyers.length > 0 &&
        buyerDemandKg >= availableKg * 0.85
      ) {
        trend = 'rising';
        trendCode = 'demand_buyer_volume_matches_stock';

        reasons.push(
          `${matchingBuyers.length} registered platform buyer(s) seek approximately ${buyerDemandKg} kg, closely matching your ${availableKg} kg available stock.`
        );

        reasonCodes.push('buyer_volume_matches_stock');
      } else if (
        benchmark?.historicalTrend === 'rising' &&
        matchingBuyers.length >= 1
      ) {
        trend = 'rising';
        trendCode = 'demand_benchmark_rising_with_buyers';

        reasons.push(
          `Historical demo trend shows rising demand (${benchmark.trendNote}) supported by ${matchingBuyers.length} interested buyer(s).`
        );

        reasonCodes.push('benchmark_rising_with_buyers');
      } else if (
        matchingBuyers.length === 0 &&
        (
          !benchmark ||
          benchmark.historicalTrend === 'falling' ||
          (coverageRatio !== null && coverageRatio < 0.65)
        )
      ) {
        trend = 'falling';

        trendCode = 'demand_no_registered_buyers';

        reasons.push(
          'No registered platform buyers currently list this crop in interested crops.'
        );

        reasonCodes.push('no_registered_buyers');
      } else if (
        benchmark?.historicalTrend === 'falling' &&
        (coverageRatio === null || coverageRatio < 0.9)
      ) {
        trend = 'falling';
        trendCode = 'demand_benchmark_softening';

        reasons.push(
          `Historical demo benchmark indicates softening demand (${benchmark.trendNote}) relative to ${availableKg} kg available.`
        );

        reasonCodes.push('benchmark_softening');
      } else {
        trend = 'stable';

        trendCode = benchmark
          ? 'demand_aligned_with_benchmark'
          : 'demand_buyer_interest_only';

        reasons.push(
          benchmark
            ? `Demand aligns with historical demo benchmark (${benchmarkWeeklyDemandKg} kg/7d estimated) and ${matchingBuyers.length} buyer match(es).`
            : `${matchingBuyers.length} platform buyer(s) show interest (approximately ${buyerDemandKg} kg total requested).`
        );

        reasonCodes.push(
          benchmark
            ? 'aligned_with_benchmark'
            : 'buyer_interest_only'
        );
      }

      let buyerInterestLevel = 'weak';
      let interestCode = 'interest_weak';

      if (
        matchingBuyers.length >= 2 ||
        (
          availableKg > 0 &&
          buyerDemandKg >= availableKg * 0.75
        )
      ) {
        buyerInterestLevel = 'strong';
        interestCode = 'interest_strong';
      } else if (
        matchingBuyers.length === 1 ||
        buyerDemandKg > 0
      ) {
        buyerInterestLevel = 'moderate';
        interestCode = 'interest_moderate';
      }

      let confidencePercent = null;

      let confidenceNote =
        'Insufficient buyer and historical benchmark data to calculate confidence.';

      if (matchingBuyers.length > 0 || benchmark) {
        let score = 40;

        if (benchmark) score += 22;

        if (matchingBuyers.length === 1) {
          score += 12;
        } else if (matchingBuyers.length >= 2) {
          score += 20;
        }

        if (safeNonNegativeNumber(crop.harvestedKg, 0) > 0) {
          score += 8;
        }

        confidencePercent = Math.min(85, score);

        confidenceNote =
          'Data-coverage confidence based on available platform buyer records and historical demo benchmarks, not a live ML forecast.';
      }

      const dataSource = benchmark
        ? `Registered Buyer Profiles (${matchingBuyers.length}) + ${benchmark.source}`
        : `Registered Buyer Profiles (${matchingBuyers.length}) only (no historical demo benchmark for "${crop.cropName}")`;

      return {
        cropId: crop.id,
        cropName: crop.cropName,
        category: crop.category,
        availableQtyKg: availableKg,
        unit: crop.unit,
        trend,
        trendCode,
        buyerInterestLevel,
        interestCode,
        matchingBuyersCount: matchingBuyers.length,
        platformBuyerDemandKg: buyerDemandKg,
        benchmarkWeeklyDemandKg: benchmark
          ? benchmarkWeeklyDemandKg
          : null,
        confidencePercent,
        confidenceNote,
        reason: reasons.join(' '),
        reasonCodes,
        dataSource,
        lastUpdated: benchmark?.lastUpdated || today,
      };
    });

  return {
    items,
    strongInterestCrops: items
      .filter((item) => item.buyerInterestLevel === 'strong')
      .map((item) => item.cropName),

    weakDemandCrops: items
      .filter(
        (item) =>
          item.buyerInterestLevel === 'weak' ||
          item.trend === 'falling'
      )
      .map((item) => item.cropName),

    dataSource:
      'Platform Crop & Buyer Records + Labelled Historical Demo Benchmarks',

    lastUpdated: today,

    disclaimer:
      'Demand trends combine registered platform buyer interest with labelled historical demo benchmarks. They are decision aids, not guaranteed live market forecasts.',
  };
}

/**
 * Calculate a simple demand estimate for a selected selling period.
 */
export function calculateDemandEstimate({
  availableQty = 0,
  baselineDailyDemand = 120,
  periodDays = 7,
  seasonalFactor = 1,
} = {}) {
  const available = safeNonNegativeNumber(availableQty, 0);

  const daily = safeNonNegativeNumber(
    baselineDailyDemand,
    0
  );

  const days = Math.max(
    1,
    safeNonNegativeNumber(periodDays, 1)
  );

  const factor = safeNonNegativeNumber(
    seasonalFactor,
    0
  );

  const estimatedDemand = Math.round(
    daily * days * factor
  );

  const potentialOversupply = Math.max(
    0,
    available - estimatedDemand
  );

  const recommendedSellQty = Math.min(
    available,
    estimatedDemand
  );

  return {
    estimatedDemand,
    potentialOversupply,
    recommendedSellQty,
    coveragePercent:
      available > 0
        ? Math.min(
          100,
          Math.round(
            (recommendedSellQty / available) * 100
          )
        )
        : 0,
  };
}

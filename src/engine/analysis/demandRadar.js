import { findCropBenchmark, normalizeCropRecord } from '../normalize.js';

/**
 * AI Demand Radar.
 * Combines recorded crop quantities, registered buyer demand and labelled
 * historical demo benchmarks. Never fabricates live market prices.
 */
export function analyzeDemandRadar(crops = [], buyerProfiles = []) {
  if (!Array.isArray(crops) || crops.length === 0) {
    return {
      items: [],
      strongInterestCrops: [],
      weakDemandCrops: [],
      dataSource: 'Platform Crop & Buyer Records + Labelled Historical Demo Benchmarks',
      lastUpdated: new Date().toISOString().slice(0, 10),
      disclaimer:
        'Demand trends combine registered platform buyer interest with labelled historical demo benchmarks. They are decision aids, not guaranteed live market forecasts.',
    };
  }

  const items = crops.map((rawCrop) => {
    const crop = normalizeCropRecord(rawCrop);
    const cropKey = crop.cropName.toLowerCase();
    const benchmark = findCropBenchmark(crop.cropName);

    const matchingBuyers = buyerProfiles.filter(
      (b) =>
        Array.isArray(b.interestedCrops) &&
        b.interestedCrops.some((ic) => String(ic).trim().toLowerCase() === cropKey)
    );

    const buyerDemandKg = matchingBuyers.reduce(
      (sum, b) => sum + Math.max(0, Number(b.requiredQuantity) || 0),
      0
    );

    const benchmarkWeeklyDemandKg = benchmark ? benchmark.historicalDailyDemandKg * 7 : 0;
    const referenceDemandKg = Math.max(buyerDemandKg, benchmarkWeeklyDemandKg);
    const coverageRatio =
      crop.effectiveAvailableKg > 0 && referenceDemandKg > 0
        ? referenceDemandKg / crop.effectiveAvailableKg
        : null;

    let trend = 'stable';
    let trendCode = 'demand_stable';
    const reasons = [];
    const reasonCodes = [];

    if (matchingBuyers.length > 0 && buyerDemandKg >= crop.effectiveAvailableKg * 0.85) {
      trend = 'rising';
      trendCode = 'demand_buyer_volume_matches_stock';
      reasons.push(
        `${matchingBuyers.length} registered platform buyer(s) seek ~${buyerDemandKg} kg, closely matching your ${crop.effectiveAvailableKg} kg available stock.`
      );
      reasonCodes.push('buyer_volume_matches_stock');
    } else if (benchmark?.historicalTrend === 'rising' && matchingBuyers.length >= 1) {
      trend = 'rising';
      trendCode = 'demand_benchmark_rising_with_buyers';
      reasons.push(
        `Historical demo trend shows rising demand (${benchmark.trendNote}) supported by ${matchingBuyers.length} interested buyer(s).`
      );
      reasonCodes.push('benchmark_rising_with_buyers');
    } else if (
      matchingBuyers.length === 0 &&
      (!benchmark || benchmark.historicalTrend === 'falling' || (coverageRatio !== null && coverageRatio < 0.65))
    ) {
      trend = 'falling';
      trendCode =
        matchingBuyers.length === 0 ? 'demand_no_registered_buyers' : 'demand_volume_above_baseline';
      reasons.push(
        matchingBuyers.length === 0
          ? 'No registered platform buyers currently list this crop in interested crops.'
          : 'Available lot volume exceeds historical 7-day regional absorption baseline.'
      );
      reasonCodes.push(
        matchingBuyers.length === 0 ? 'no_registered_buyers' : 'volume_above_7d_baseline'
      );
    } else if (benchmark?.historicalTrend === 'falling' && (coverageRatio === null || coverageRatio < 0.9)) {
      trend = 'falling';
      trendCode = 'demand_benchmark_softening';
      reasons.push(
        `Historical demo benchmark indicates softening demand (${benchmark.trendNote}) relative to ${crop.effectiveAvailableKg} kg available.`
      );
      reasonCodes.push('benchmark_softening');
    } else {
      trend = 'stable';
      trendCode = benchmark ? 'demand_aligned_with_benchmark' : 'demand_buyer_interest_only';
      reasons.push(
        benchmark
          ? `Demand aligns steadily with historical demo benchmark (${benchmarkWeeklyDemandKg} kg/7d est.) and ${matchingBuyers.length} buyer match(es).`
          : `${matchingBuyers.length} platform buyer(s) show interest (~${buyerDemandKg} kg total requested).`
      );
      reasonCodes.push(benchmark ? 'aligned_with_benchmark' : 'buyer_interest_only');
    }

    let buyerInterestLevel = 'weak';
    let interestCode = 'interest_weak';
    if (
      matchingBuyers.length >= 2 ||
      (crop.effectiveAvailableKg > 0 && buyerDemandKg >= crop.effectiveAvailableKg * 0.75)
    ) {
      buyerInterestLevel = 'strong';
      interestCode = 'interest_strong';
    } else if (matchingBuyers.length === 1 || buyerDemandKg > 0) {
      buyerInterestLevel = 'moderate';
      interestCode = 'interest_moderate';
    }

    let confidencePercent = null;
    let confidenceNote = 'Insufficient buyer and historical benchmark data to calculate confidence.';
    if (matchingBuyers.length > 0 || benchmark) {
      let score = 40;
      if (benchmark) score += 22;
      if (matchingBuyers.length === 1) score += 12;
      else if (matchingBuyers.length >= 2) score += 20;
      if (crop.harvestedKg > 0) score += 8;
      confidencePercent = Math.min(85, score);
      confidenceNote =
        'Data-coverage confidence based on available platform buyer records and historical demo benchmarks (not a live ML forecast).';
    }

    const dataSource = benchmark
      ? `Registered Buyer Profiles (${matchingBuyers.length}) + ${benchmark.source}`
      : `Registered Buyer Profiles (${matchingBuyers.length}) only (no historical demo benchmark for "${crop.cropName}")`;

    return {
      cropId: crop.id,
      cropName: crop.cropName,
      category: crop.category,
      availableQtyKg: crop.effectiveAvailableKg,
      unit: crop.unit,
      trend,
      trendCode,
      buyerInterestLevel,
      interestCode,
      matchingBuyersCount: matchingBuyers.length,
      platformBuyerDemandKg: buyerDemandKg,
      benchmarkWeeklyDemandKg: benchmark ? benchmarkWeeklyDemandKg : null,
      confidencePercent,
      confidenceNote,
      reason: reasons.join(' '),
      reasonCodes,
      dataSource,
      lastUpdated: benchmark?.lastUpdated || new Date().toISOString().slice(0, 10),
    };
  });

  return {
    items,
    strongInterestCrops: items
      .filter((i) => i.buyerInterestLevel === 'strong')
      .map((i) => i.cropName),
    weakDemandCrops: items
      .filter((i) => i.buyerInterestLevel === 'weak' || i.trend === 'falling')
      .map((i) => i.cropName),
    dataSource: 'Platform Crop & Buyer Records + Labelled Historical Demo Benchmarks',
    lastUpdated: new Date().toISOString().slice(0, 10),
    disclaimer:
      'Demand trends combine registered platform buyer interest with labelled historical demo benchmarks. They are decision aids, not guaranteed live market forecasts.',
  };
}

export function calculateDemandEstimate({
  availableQty = 0,
  baselineDailyDemand = 120,
  periodDays = 7,
  seasonalFactor = 1,
} = {}) {
  const available = Math.max(0, Number(availableQty) || 0);
  const daily = Math.max(0, Number(baselineDailyDemand) || 0);
  const days = Math.max(1, Number(periodDays) || 1);
  const factor = Math.max(0, Number(seasonalFactor) || 0);
  const estimatedDemand = Math.round(daily * days * factor);
  const potentialOversupply = Math.max(0, available - estimatedDemand);
  const recommendedSellQty = Math.min(available, estimatedDemand);

  return {
    estimatedDemand,
    potentialOversupply,
    recommendedSellQty,
    coveragePercent:
      available > 0 ? Math.min(100, Math.round((recommendedSellQty / available) * 100)) : 0,
  };
}

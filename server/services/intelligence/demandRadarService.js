import { findCropBenchmark, normalizeCropRecord } from './cropNormalization.js';

/**
 * Feature A: AI Demand Radar
 * Combines farmer's persisted crop records, live platform BuyerProfile demand,
 * and clearly labelled historical demo benchmarks (never fabricated live prices).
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
    const reasons = [];

    if (matchingBuyers.length > 0 && buyerDemandKg >= crop.effectiveAvailableKg * 0.85) {
      trend = 'rising';
      reasons.push(
        `${matchingBuyers.length} registered platform buyer(s) seek ~${buyerDemandKg} kg, closely matching your ${crop.effectiveAvailableKg} kg available stock.`
      );
    } else if (benchmark?.historicalTrend === 'rising' && matchingBuyers.length >= 1) {
      trend = 'rising';
      reasons.push(
        `Historical demo trend shows rising demand (${benchmark.trendNote}) supported by ${matchingBuyers.length} interested buyer(s).`
      );
    } else if (
      matchingBuyers.length === 0 &&
      (!benchmark || benchmark.historicalTrend === 'falling' || (coverageRatio !== null && coverageRatio < 0.65))
    ) {
      trend = 'falling';
      reasons.push(
        matchingBuyers.length === 0
          ? 'No registered platform buyers currently list this crop in interested crops.'
          : 'Available lot volume exceeds historical 7-day regional absorption baseline.'
      );
    } else if (benchmark?.historicalTrend === 'falling' && (coverageRatio === null || coverageRatio < 0.9)) {
      trend = 'falling';
      reasons.push(
        `Historical demo benchmark indicates softening demand (${benchmark.trendNote}) relative to ${crop.effectiveAvailableKg} kg available.`
      );
    } else {
      trend = 'stable';
      reasons.push(
        benchmark
          ? `Demand aligns steadily with historical demo benchmark (${benchmarkWeeklyDemandKg} kg/7d est.) and ${matchingBuyers.length} buyer match(es).`
          : `${matchingBuyers.length} platform buyer(s) show interest (~${buyerDemandKg} kg total requested).`
      );
    }

    let buyerInterestLevel = 'weak';
    if (matchingBuyers.length >= 2 || (crop.effectiveAvailableKg > 0 && buyerDemandKg >= crop.effectiveAvailableKg * 0.75)) {
      buyerInterestLevel = 'strong';
    } else if (matchingBuyers.length === 1 || buyerDemandKg > 0) {
      buyerInterestLevel = 'moderate';
    }

    // Only calculate confidence when meaningful buyer or benchmark signals exist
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
      buyerInterestLevel,
      matchingBuyersCount: matchingBuyers.length,
      platformBuyerDemandKg: buyerDemandKg,
      benchmarkWeeklyDemandKg: benchmark ? benchmarkWeeklyDemandKg : null,
      confidencePercent,
      confidenceNote,
      reason: reasons.join(' '),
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

const UNIT_TO_KG = {
  kg: 1,
  quintal: 100,
  tonne: 1000,
};

export function toKg(quantity, unit = 'kg') {
  const qty = Math.max(0, Number(quantity) || 0);
  const factor = UNIT_TO_KG[String(unit || 'kg').toLowerCase()] || 1;
  return qty * factor;
}

export function pricePerKg(price, unit = 'kg') {
  const val = Math.max(0, Number(price) || 0);
  const factor = UNIT_TO_KG[String(unit || 'kg').toLowerCase()] || 1;
  return factor > 0 ? val / factor : val;
}

export function daysSinceHarvest(harvestDate, referenceDate = new Date()) {
  if (!harvestDate) return 0;
  const parsed = new Date(harvestDate);
  if (Number.isNaN(parsed.getTime())) return 0;
  const diffMs = referenceDate.getTime() - parsed.getTime();
  if (diffMs <= 0) return 0;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function normalizeCropRecord(crop) {
  const unit = crop.unit || 'kg';
  const harvestedKg = toKg(crop.harvestedQuantity, unit);
  const committedKg = toKg(crop.committedQuantity, unit);
  const rawAvailableKg = toKg(crop.availableQuantity, unit);
  const maxRemaining = harvestedKg > 0 ? Math.max(0, harvestedKg - committedKg) : rawAvailableKg;
  const effectiveAvailableKg = Math.min(rawAvailableKg, maxRemaining);
  const unitPricePerKg = pricePerKg(crop.expectedSellingPrice, unit);

  return {
    id: String(crop._id || crop.id || ''),
    cropName: String(crop.cropName || '').trim(),
    category: crop.category || 'Vegetables',
    harvestDate: crop.harvestDate || null,
    unit,
    harvestedKg,
    committedKg,
    effectiveAvailableKg,
    unitPricePerKg,
    estimatedProductionCost:
      crop.estimatedProductionCost !== null &&
      crop.estimatedProductionCost !== undefined &&
      Number(crop.estimatedProductionCost) > 0
        ? Number(crop.estimatedProductionCost)
        : null,
    availabilityStatus: crop.availabilityStatus || 'Available',
  };
}

/**
 * Clearly labelled historical/demo regional benchmarks used only when external market feeds
 * are not connected. Never presented as live mandi prices.
 */
export const DEMO_HISTORICAL_BENCHMARKS = [
  {
    crop: 'Tomato',
    indicativePricePerKg: 25,
    suggestedRange: [22, 29],
    historicalDailyDemandKg: 140,
    historicalTrend: 'falling',
    trendNote: 'Recent arrivals in western Maharashtra mandis show mild softening.',
    perishabilityTier: 'high',
    source: 'Demo Historical Regional Benchmark (Not Live Market Data)',
    lastUpdated: '2026-12-11',
  },
  {
    crop: 'Onion',
    indicativePricePerKg: 31,
    suggestedRange: [29, 34],
    historicalDailyDemandKg: 210,
    historicalTrend: 'rising',
    trendNote: 'Steady wholesale restocking supports firm cured-onion pricing.',
    perishabilityTier: 'low',
    source: 'Demo Historical Regional Benchmark (Not Live Market Data)',
    lastUpdated: '2026-12-11',
  },
  {
    crop: 'Spinach',
    indicativePricePerKg: 26,
    suggestedRange: [24, 30],
    historicalDailyDemandKg: 70,
    historicalTrend: 'stable',
    trendNote: 'Consistent local retail demand; sensitive to harvest age.',
    perishabilityTier: 'high',
    source: 'Demo Historical Regional Benchmark (Not Live Market Data)',
    lastUpdated: '2026-12-11',
  },
  {
    crop: 'Pomegranate',
    indicativePricePerKg: 86,
    suggestedRange: [82, 94],
    historicalDailyDemandKg: 95,
    historicalTrend: 'rising',
    trendNote: 'Graded orchard lots see steady city retail and trader enquiries.',
    perishabilityTier: 'medium',
    source: 'Demo Historical Regional Benchmark (Not Live Market Data)',
    lastUpdated: '2026-12-11',
  },
  {
    crop: 'Okra',
    indicativePricePerKg: 33,
    suggestedRange: [31, 36],
    historicalDailyDemandKg: 85,
    historicalTrend: 'stable',
    trendNote: 'Balanced daily urban grocery demand.',
    perishabilityTier: 'medium',
    source: 'Demo Historical Regional Benchmark (Not Live Market Data)',
    lastUpdated: '2026-12-11',
  },
  {
    crop: 'Potato',
    indicativePricePerKg: 22,
    suggestedRange: [20, 25],
    historicalDailyDemandKg: 190,
    historicalTrend: 'stable',
    trendNote: 'Broad staple demand across wholesale and kirana stores.',
    perishabilityTier: 'low',
    source: 'Demo Historical Regional Benchmark (Not Live Market Data)',
    lastUpdated: '2026-12-11',
  },
  {
    crop: 'Brinjal',
    indicativePricePerKg: 28,
    suggestedRange: [25, 32],
    historicalDailyDemandKg: 90,
    historicalTrend: 'stable',
    trendNote: 'Moderate local market turnover.',
    perishabilityTier: 'medium',
    source: 'Demo Historical Regional Benchmark (Not Live Market Data)',
    lastUpdated: '2026-12-11',
  },
];

export function findCropBenchmark(cropName) {
  if (!cropName) return null;
  const target = String(cropName).trim().toLowerCase();
  return (
    DEMO_HISTORICAL_BENCHMARKS.find((item) => item.crop.toLowerCase() === target) || null
  );
}

export function inferPerishabilityTier(cropName, category) {
  const benchmark = findCropBenchmark(cropName);
  if (benchmark) return benchmark.perishabilityTier;
  if (category === 'Leafy Greens') return 'high';
  if (category === 'Grains' || category === 'Pulses') return 'low';
  return 'medium';
}

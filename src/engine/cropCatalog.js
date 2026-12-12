
/**
 * Single source of truth for crop knowledge used by the API and the client.
 *
 * These are deliberately labelled historical/demo regional benchmarks.
 * They are NEVER live mandi prices and must not be presented as such.
 */

export const SNAPSHOT_META = Object.freeze({
  asOf: '2026-12-11',
  sourceCode: 'demo_historical_benchmark',
  sourceLabel: 'Demo Historical Regional Benchmark (Not Live Market Data)',
  isLive: false,
  region: 'Western Maharashtra (demo)',
});

const CATALOG_ROWS = [
  {
    crop: 'Tomato',
    category: 'Vegetables',
    perishabilityTier: 'high',
    shelfLifeDays: 5,
    optimumSellDays: 2,
    indicativePricePerKg: 25,
    suggestedRange: [22, 29],
    historicalDailyDemandKg: 140,
    historicalTrend: 'falling',
    trendNote: 'Recent arrivals in western Maharashtra mandis show mild softening.',
  },
  {
    crop: 'Onion',
    category: 'Vegetables',
    perishabilityTier: 'low',
    shelfLifeDays: 30,
    optimumSellDays: 12,
    indicativePricePerKg: 31,
    suggestedRange: [29, 34],
    historicalDailyDemandKg: 210,
    historicalTrend: 'rising',
    trendNote: 'Steady wholesale restocking supports firm cured-onion pricing.',
  },
  {
    crop: 'Spinach',
    category: 'Leafy Greens',
    perishabilityTier: 'high',
    shelfLifeDays: 4,
    optimumSellDays: 1,
    indicativePricePerKg: 26,
    suggestedRange: [24, 30],
    historicalDailyDemandKg: 70,
    historicalTrend: 'stable',
    trendNote: 'Consistent local retail demand; sensitive to harvest age.',
  },
  {
    crop: 'Pomegranate',
    category: 'Fruits',
    perishabilityTier: 'medium',
    shelfLifeDays: 14,
    optimumSellDays: 5,
    indicativePricePerKg: 86,
    suggestedRange: [82, 94],
    historicalDailyDemandKg: 95,
    historicalTrend: 'rising',
    trendNote: 'Graded orchard lots see steady city retail and trader enquiries.',
  },
  {
    crop: 'Okra',
    category: 'Vegetables',
    perishabilityTier: 'medium',
    shelfLifeDays: 6,
    optimumSellDays: 2,
    indicativePricePerKg: 33,
    suggestedRange: [31, 36],
    historicalDailyDemandKg: 85,
    historicalTrend: 'stable',
    trendNote: 'Balanced daily urban grocery demand.',
  },
  {
    crop: 'Potato',
    category: 'Vegetables',
    perishabilityTier: 'low',
    shelfLifeDays: 35,
    optimumSellDays: 14,
    indicativePricePerKg: 22,
    suggestedRange: [20, 25],
    historicalDailyDemandKg: 190,
    historicalTrend: 'stable',
    trendNote: 'Broad staple demand across wholesale and kirana stores.',
  },
  {
    crop: 'Brinjal',
    category: 'Vegetables',
    perishabilityTier: 'medium',
    shelfLifeDays: 7,
    optimumSellDays: 3,
    indicativePricePerKg: 28,
    suggestedRange: [25, 32],
    historicalDailyDemandKg: 90,
    historicalTrend: 'stable',
    trendNote: 'Moderate local market turnover.',
  },
];

export const CROP_CATALOG = Object.freeze(
  CATALOG_ROWS.map((row) =>
    Object.freeze({
      ...row,
      source: SNAPSHOT_META.sourceLabel,
      lastUpdated: SNAPSHOT_META.asOf,
      isLive: false,
    })
  )
);

const DEFAULT_SHELF_LIFE = Object.freeze({
  high: {
    shelfLifeDays: 4,
    optimumSellDays: 2,
    dailyLossRate: 0.06,
    graceDays: 1,
    maxLossFraction: 0.55,
  },
  medium: {
    shelfLifeDays: 10,
    optimumSellDays: 4,
    dailyLossRate: 0.03,
    graceDays: 2,
    maxLossFraction: 0.35,
  },
  low: {
    shelfLifeDays: 30,
    optimumSellDays: 12,
    dailyLossRate: 0.01,
    graceDays: 5,
    maxLossFraction: 0.2,
  },
});

export function normalizeCropKey(cropName) {
  return String(cropName || '').trim().toLowerCase();
}

export function findCropCatalogEntry(cropName) {
  const key = normalizeCropKey(cropName);
  if (!key) return null;

  return CROP_CATALOG.find(
    (row) => row.crop.toLowerCase() === key
  ) || null;
}

/**
 * Legacy-shaped benchmark object retained for existing API consumers.
 */
export function findCropBenchmark(cropName) {
  const entry = findCropCatalogEntry(cropName);
  if (!entry) return null;

  return {
    crop: entry.crop,
    category: entry.category,
    indicativePricePerKg: entry.indicativePricePerKg,
    suggestedRange: entry.suggestedRange,
    historicalDailyDemandKg: entry.historicalDailyDemandKg,
    historicalTrend: entry.historicalTrend,
    trendNote: entry.trendNote,
    perishabilityTier: entry.perishabilityTier,
    shelfLifeDays: entry.shelfLifeDays,
    optimumSellDays: entry.optimumSellDays,
    source: entry.source,
    lastUpdated: entry.lastUpdated,
  };
}

export function inferPerishabilityTier(cropName, category) {
  const benchmark = findCropBenchmark(cropName);
  if (benchmark) return benchmark.perishabilityTier;

  if (category === 'Leafy Greens') return 'high';
  if (category === 'Grains' || category === 'Pulses') return 'low';

  return 'medium';
}

export function getShelfLife(cropName, category) {
  const benchmark = findCropBenchmark(cropName);
  const tier =
    benchmark?.perishabilityTier ||
    inferPerishabilityTier(cropName, category);

  const defaults = DEFAULT_SHELF_LIFE[tier] || DEFAULT_SHELF_LIFE.medium;

  return {
    tier,
    shelfLifeDays: benchmark?.shelfLifeDays || defaults.shelfLifeDays,
    optimumSellDays: benchmark?.optimumSellDays || defaults.optimumSellDays,
    dailyLossRate: defaults.dailyLossRate,
    graceDays: defaults.graceDays,
    maxLossFraction: defaults.maxLossFraction,
  };
}

export const SUPPORTED_UNITS = Object.freeze([
  'kg',
  'quintal',
  'tonne',
]);

export const SUPPORTED_CATEGORIES = Object.freeze([
  'Vegetables',
  'Fruits',
  'Grains',
  'Pulses',
  'Leafy Greens',
]);

const UNIT_TO_KG = Object.freeze({
  kg: 1,
  quintal: 100,
  tonne: 1000,
});

export function isSupportedUnit(unit) {
  return SUPPORTED_UNITS.includes(
    String(unit || 'kg').trim().toLowerCase()
  );
}

/**
 * Pure validation helper for crop harvest records shared between client and backend.
 */
export function validateCropRecord(input = {}) {
  const record =
    input && typeof input === 'object' && !Array.isArray(input)
      ? input
      : {};

  const errors = [];

  const cropName = String(record.cropName || '').trim();

  if (!cropName) {
    errors.push({
      field: 'cropName',
      code: 'crop_name_required',
      message: 'Crop name is required.',
    });
  }

  const unit = String(record.unit || 'kg').trim().toLowerCase();

  if (!isSupportedUnit(unit)) {
    errors.push({
      field: 'unit',
      code: 'unsupported_unit',
      message: `Unit must be one of: ${SUPPORTED_UNITS.join(', ')}.`,
    });
  }

  const category = String(record.category || 'Vegetables').trim();

  if (!SUPPORTED_CATEGORIES.includes(category)) {
    errors.push({
      field: 'category',
      code: 'unsupported_category',
      message: `Category must be one of: ${SUPPORTED_CATEGORIES.join(', ')}.`,
    });
  }

  const harvested = Number(
    record.harvestedQuantity !== undefined
      ? record.harvestedQuantity
      : record.harvestedQtyKg
  );

  const available = Number(
    record.availableQuantity !== undefined
      ? record.availableQuantity
      : record.availableQtyKg
  );

  const committed = Number(
    record.committedQuantity !== undefined
      ? record.committedQuantity
      : record.committedQtyKg ?? 0
  );

  const price = Number(
    record.expectedSellingPrice !== undefined
      ? record.expectedSellingPrice
      : record.sellingPricePerKg
  );

  const validHarvested = Number.isFinite(harvested) && harvested >= 0;
  const validAvailable = Number.isFinite(available) && available >= 0;
  const validCommitted = Number.isFinite(committed) && committed >= 0;

  if (!validHarvested) {
    errors.push({
      field: 'harvestedQuantity',
      code: 'invalid_harvested',
      message: 'Harvested quantity must be a non-negative number.',
    });
  }

  if (!validAvailable) {
    errors.push({
      field: 'availableQuantity',
      code: 'invalid_available',
      message: 'Available quantity must be a non-negative number.',
    });
  }

  if (!validCommitted) {
    errors.push({
      field: 'committedQuantity',
      code: 'invalid_committed',
      message: 'Committed quantity must be a non-negative number.',
    });
  }

  // All quantities in one crop record share the same unit.
  // Compare their original values even when the unit itself is invalid,
  // so independent validation errors are not hidden.
  if (
    validHarvested &&
    validAvailable &&
    validCommitted &&
    available + committed > harvested + 0.000001
  ) {
    errors.push({
      field: 'availableQuantity',
      code: 'available_plus_committed_exceeds_harvested',
      message:
        'Available quantity plus committed quantity cannot exceed harvested quantity.',
    });
  }

  if (!Number.isFinite(price) || price < 0) {
    errors.push({
      field: 'expectedSellingPrice',
      code: 'invalid_price',
      message: 'Expected selling price must be non-negative.',
    });
  }

  if (
    record.estimatedProductionCost !== null &&
    record.estimatedProductionCost !== undefined &&
    record.estimatedProductionCost !== ''
  ) {
    const productionCost = Number(record.estimatedProductionCost);

    if (!Number.isFinite(productionCost) || productionCost < 0) {
      errors.push({
        field: 'estimatedProductionCost',
        code: 'invalid_production_cost',
        message: 'Estimated production cost cannot be negative.',
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export const DEMO_HISTORICAL_BENCHMARKS = CROP_CATALOG.map((entry) => ({
  crop: entry.crop,
  indicativePricePerKg: entry.indicativePricePerKg,
  suggestedRange: entry.suggestedRange,
  historicalDailyDemandKg: entry.historicalDailyDemandKg,
  historicalTrend: entry.historicalTrend,
  trendNote: entry.trendNote,
  perishabilityTier: entry.perishabilityTier,
  source: entry.source,
  lastUpdated: entry.lastUpdated,
}));


import {
  findCropBenchmark,
  findCropCatalogEntry,
  inferPerishabilityTier,
  getShelfLife,
  normalizeCropKey,
  CROP_CATALOG,
  DEMO_HISTORICAL_BENCHMARKS,
  SNAPSHOT_META,
} from './cropCatalog.js';

/**
 * Shared, pure crop normalization used by BOTH the Express API and the client.
 * No database, network, DOM or process access lives in this module.
 */

const UNIT_TO_KG = {
  kg: 1,
  quintal: 100,
  tonne: 1000,
};

function safeNonNegativeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function getUnitFactor(unit = 'kg') {
  return UNIT_TO_KG[String(unit || 'kg').toLowerCase()] || 1;
}

export function toKg(quantity, unit = 'kg') {
  return safeNonNegativeNumber(quantity) * getUnitFactor(unit);
}

export function pricePerKg(price, unit = 'kg') {
  return safeNonNegativeNumber(price) / getUnitFactor(unit);
}

export function daysSinceHarvest(harvestDate, referenceDate = new Date()) {
  if (!harvestDate) return 0;

  const parsed = new Date(harvestDate);
  const reference =
    referenceDate instanceof Date ? referenceDate : new Date(referenceDate);

  if (
    Number.isNaN(parsed.getTime()) ||
    Number.isNaN(reference.getTime())
  ) {
    return 0;
  }

  const diffMs = reference.getTime() - parsed.getTime();

  if (diffMs <= 0) return 0;

  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Normalize a crop record into kilograms and INR per kilogram.
 * Already-normalized fields are never converted a second time.
 */
export function normalizeCropRecord(crop = {}) {
  const record =
    crop && typeof crop === 'object' && !Array.isArray(crop) ? crop : {};

  const unit = record.unit || 'kg';
  const factor = getUnitFactor(unit);

  const harvestedKg =
    record.harvestedKg !== undefined
      ? safeNonNegativeNumber(record.harvestedKg)
      : toKg(
        record.harvestedQuantity !== undefined
          ? record.harvestedQuantity
          : record.harvestedQuantity === null
            ? 0
            : record.harvestedQtyKg,
        unit
      );

  const committedKg =
    record.committedKg !== undefined
      ? safeNonNegativeNumber(record.committedKg)
      : toKg(
        record.committedQuantity !== undefined
          ? record.committedQuantity
          : record.committedQtyKg,
        unit
      );

  let rawAvailableKg = 0;

  if (record.effectiveAvailableKg !== undefined) {
    rawAvailableKg = safeNonNegativeNumber(record.effectiveAvailableKg);
  } else if (record.availableQuantity !== undefined) {
    rawAvailableKg = toKg(record.availableQuantity, unit);
  } else if (record.availableQtyKg !== undefined) {
    rawAvailableKg = safeNonNegativeNumber(record.availableQtyKg);
  }

  const maxRemaining =
    harvestedKg > 0
      ? Math.max(0, harvestedKg - committedKg)
      : rawAvailableKg;

  const effectiveAvailableKg = Math.min(rawAvailableKg, maxRemaining);

  const priceInput =
    record.unitPricePerKg !== undefined
      ? record.unitPricePerKg
      : record.expectedSellingPrice !== undefined
        ? record.expectedSellingPrice
        : record.sellingPricePerKg;

  const unitPricePerKg =
    record.unitPricePerKg !== undefined
      ? safeNonNegativeNumber(record.unitPricePerKg)
      : pricePerKg(priceInput, unit);

  const productionCost = Number(record.estimatedProductionCost);

  return {
    id: String(record._id || record.id || ''),
    cropName: String(record.cropName || '').trim(),
    category: record.category || 'Vegetables',
    location: record.location || record.farmLocation || '',
    harvestDate: record.harvestDate || null,
    unit,
    harvestedKg,
    committedKg,
    effectiveAvailableKg,
    unitPricePerKg,
    estimatedProductionCost:
      record.estimatedProductionCost !== null &&
        record.estimatedProductionCost !== undefined &&
        Number.isFinite(productionCost) &&
        productionCost > 0
        ? productionCost
        : null,
    availabilityStatus: record.availabilityStatus || 'Available',
    description: record.description || '',
  };
}

/**
 * Adapter for client-side demo records (availableQtyKg / sellingPricePerKg)
 * so demo mode and MongoDB mode feed the exact same engine.
 */
export function fromClientCrop(crop = {}) {
  const record =
    crop && typeof crop === 'object' && !Array.isArray(crop) ? crop : {};

  if (
    record.harvestedQuantity !== undefined ||
    record.availableQuantity !== undefined ||
    record.harvestedKg !== undefined ||
    record.effectiveAvailableKg !== undefined
  ) {
    return normalizeCropRecord(record);
  }

  return normalizeCropRecord({
    _id: record.id,
    cropName: record.cropName,
    category: record.category,
    harvestDate: record.harvestDate,
    unit: record.unit || 'kg',
    harvestedQuantity: record.harvestedQtyKg,
    committedQuantity: record.committedQtyKg,
    availableQuantity: record.availableQtyKg,
    expectedSellingPrice: record.sellingPricePerKg,
    estimatedProductionCost: record.estimatedProductionCost,
    availabilityStatus: record.status || 'Available',
    location: record.location,
    description: record.description,
  });
}

/**
 * Adapter for demo buyer records (requiredCrops / requiredQuantityKg).
 */
export function fromClientBuyer(buyer = {}) {
  const record =
    buyer && typeof buyer === 'object' && !Array.isArray(buyer) ? buyer : {};

  return {
    _id: record._id || record.id,
    userId: record.userId || record.id,
    businessName: record.businessName,
    businessType: record.businessType,
    businessLocation: record.businessLocation || record.location || '',
    interestedCrops: Array.isArray(record.interestedCrops)
      ? record.interestedCrops
      : Array.isArray(record.requiredCrops)
        ? record.requiredCrops
        : [],
    requiredQuantity:
      record.requiredQuantity !== undefined
        ? record.requiredQuantity
        : record.requiredQuantityKg,
    indicativeOfferRange: record.indicativeOfferRange || null,
  };
}

/**
 * Adapter for demo enquiry records (requestedQtyKg).
 */
export function fromClientEnquiry(enquiry = {}) {
  const record =
    enquiry && typeof enquiry === 'object' && !Array.isArray(enquiry)
      ? enquiry
      : {};

  return {
    _id: record._id || record.id,
    cropId: record.cropId,
    requestedQuantityKg:
      record.requestedQuantityKg !== undefined
        ? record.requestedQuantityKg
        : record.requestedQtyKg,
    proposedPricePerKg: record.proposedPricePerKg,
    status: record.status,
  };
}

export {
  findCropBenchmark,
  findCropCatalogEntry,
  inferPerishabilityTier,
  getShelfLife,
  normalizeCropKey,
  CROP_CATALOG,
  DEMO_HISTORICAL_BENCHMARKS,
  SNAPSHOT_META,
  UNIT_TO_KG,
};

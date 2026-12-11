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
  const reference = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(parsed.getTime()) || Number.isNaN(reference.getTime())) return 0;
  const diffMs = reference.getTime() - parsed.getTime();
  if (diffMs <= 0) return 0;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function normalizeCropRecord(crop = {}) {
  const unit = crop.unit || 'kg';
  const harvestedInput =
    crop.harvestedQuantity !== undefined ? crop.harvestedQuantity : crop.harvestedKg;
  const committedInput =
    crop.committedQuantity !== undefined ? crop.committedQuantity : crop.committedKg;
  const availableInput =
    crop.availableQuantity !== undefined
      ? crop.availableQuantity
      : crop.effectiveAvailableKg !== undefined
      ? crop.effectiveAvailableKg
      : crop.availableQtyKg;
  const priceInput =
    crop.expectedSellingPrice !== undefined
      ? crop.expectedSellingPrice
      : crop.unitPricePerKg !== undefined
      ? crop.unitPricePerKg
      : crop.sellingPricePerKg;
  const harvestedKg = toKg(harvestedInput, unit);
  const committedKg = toKg(committedInput, unit);
  const rawAvailableKg = toKg(availableInput, unit);
  const maxRemaining = harvestedKg > 0 ? Math.max(0, harvestedKg - committedKg) : rawAvailableKg;
  const effectiveAvailableKg = Math.min(rawAvailableKg, maxRemaining);
  const unitPricePerKg = pricePerKg(priceInput, unit);

  return {
    id: String(crop._id || crop.id || ''),
    cropName: String(crop.cropName || '').trim(),
    category: crop.category || 'Vegetables',
    location: crop.location || crop.farmLocation || '',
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
    description: crop.description || '',
  };
}

/**
 * Adapter for the client-side demo records (availableQtyKg / sellingPricePerKg)
 * so demo mode and MongoDB mode feed the exact same engine.
 */
export function fromClientCrop(crop = {}) {
  if (crop.harvestedQuantity !== undefined || crop.availableQuantity !== undefined) {
    return normalizeCropRecord(crop);
  }
  return normalizeCropRecord({
    _id: crop.id,
    cropName: crop.cropName,
    category: crop.category,
    harvestDate: crop.harvestDate,
    unit: crop.unit || 'kg',
    harvestedQuantity: crop.harvestedQtyKg,
    committedQuantity: crop.committedQtyKg,
    availableQuantity: crop.availableQtyKg,
    expectedSellingPrice: crop.sellingPricePerKg,
    estimatedProductionCost: crop.estimatedProductionCost,
    availabilityStatus: crop.status || 'Available',
    location: crop.location,
    description: crop.description,
  });
}

/**
 * Adapter for demo buyer records (requiredCrops / requiredQuantityKg).
 */
export function fromClientBuyer(buyer = {}) {
  return {
    _id: buyer._id || buyer.id,
    userId: buyer.userId || buyer.id,
    businessName: buyer.businessName,
    businessType: buyer.businessType,
    businessLocation: buyer.businessLocation || buyer.location || '',
    interestedCrops: buyer.interestedCrops || buyer.requiredCrops || [],
    requiredQuantity:
      buyer.requiredQuantity !== undefined ? buyer.requiredQuantity : buyer.requiredQuantityKg,
    indicativeOfferRange: buyer.indicativeOfferRange || null,
  };
}

/**
 * Adapter for demo enquiry records (requestedQtyKg).
 */
export function fromClientEnquiry(enquiry = {}) {
  return {
    _id: enquiry._id || enquiry.id,
    cropId: enquiry.cropId,
    requestedQuantityKg:
      enquiry.requestedQuantityKg !== undefined
        ? enquiry.requestedQuantityKg
        : enquiry.requestedQtyKg,
    proposedPricePerKg: enquiry.proposedPricePerKg,
    status: enquiry.status,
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


import { normalizeCropRecord } from '../normalize.js';

function tokenizeLocation(loc) {
  return String(loc || '')
    .toLowerCase()
    .split(/[,\s/]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3);
}

function normalizeLocation(loc) {
  return String(loc || '')
    .toLowerCase()
    .replace(/[,\s/]+/g, ' ')
    .trim();
}

function safeQuantity(value) {
  const quantity = Number(value);
  return Number.isFinite(quantity) ? Math.max(0, quantity) : 0;
}

/**
 * Intelligent Buyer Matching.
 * Matches farmer crops with buyer profiles using transparent scoring.
 * Never exposes buyer email, mobile or private credentials.
 */
export function matchBuyersForCrops(crops = [], buyerProfiles = [], farmerProfile = {}) {
  const safeCrops = Array.isArray(crops) ? crops : [];
  const safeBuyers = Array.isArray(buyerProfiles) ? buyerProfiles : [];

  const farmerLocation = farmerProfile?.farmLocation || '';
  const farmerTokens = tokenizeLocation(farmerLocation);
  const normalizedFarmerLocation = normalizeLocation(farmerLocation);

  const normalizedCrops = safeCrops
    .map(normalizeCropRecord)
    .filter(
      (crop) =>
        crop &&
        crop.effectiveAvailableKg > 0 &&
        crop.availabilityStatus !== 'Sold Out'
    );

  if (normalizedCrops.length === 0 || safeBuyers.length === 0) {
    return {
      matches: [],
      byCrop: [],
      note:
        normalizedCrops.length === 0
          ? 'No active available crop stock to match with buyers.'
          : 'No registered buyer profiles found yet.',
      noteCode:
        normalizedCrops.length === 0
          ? 'no_active_stock'
          : 'no_registered_buyers',
    };
  }

  const allMatches = [];

  for (const crop of normalizedCrops) {
    const cropKey = String(crop.cropName || '').trim().toLowerCase();
    if (!cropKey) continue;

    for (let buyerIndex = 0; buyerIndex < safeBuyers.length; buyerIndex += 1) {
      const buyer = safeBuyers[buyerIndex];
      if (!buyer || typeof buyer !== 'object') continue;

      const interestedList = Array.isArray(buyer.interestedCrops)
        ? buyer.interestedCrops
        : Array.isArray(buyer.requiredCrops)
          ? buyer.requiredCrops
          : [];

      const cropMatches = interestedList.some(
        (interestedCrop) =>
          String(interestedCrop || '').trim().toLowerCase() === cropKey
      );

      if (!cropMatches) continue;

      let score = 45;
      const reasons = [`Buyer actively seeks ${crop.cropName}`];
      const reasonCodes = ['buyer_seeks_crop'];

      const buyerReqKg = safeQuantity(
        buyer.requiredQuantity ?? buyer.requiredQuantityKg
      );

      let quantityCompatibility = 'Flexible / Check Requirement';
      let quantityCode = 'quantity_flexible';

      if (buyerReqKg > 0) {
        const ratio = buyerReqKg / crop.effectiveAvailableKg;

        if (ratio >= 0.75 && ratio <= 2.0) {
          score += 25;
          quantityCompatibility = 'Strong Full-Lot Fit';
          quantityCode = 'quantity_full_lot_fit';

          reasons.push(
            `Required volume (${buyerReqKg} kg) closely fits your available ${crop.effectiveAvailableKg} kg lot`
          );
          reasonCodes.push('required_volume_fits_lot');
        } else if (ratio >= 0.3) {
          score += 18;
          quantityCompatibility = 'Partial-Lot Compatible';
          quantityCode = 'quantity_partial_lot';

          const absorbableKg = Math.min(
            buyerReqKg,
            crop.effectiveAvailableKg
          );

          reasons.push(
            `Can absorb ${absorbableKg} kg (~${Math.round(
              (absorbableKg / crop.effectiveAvailableKg) * 100
            )}% of your stock)`
          );
          reasonCodes.push('partial_lot_compatible');
        } else {
          score += 10;
          quantityCompatibility = 'Small Partial Lot';
          quantityCode = 'quantity_small_partial';

          reasons.push(
            `Smaller retail intake (${buyerReqKg} kg) — suitable if splitting your ${crop.effectiveAvailableKg} kg lot`
          );
          reasonCodes.push('small_retail_intake');
        }
      } else {
        score += 10;
        reasons.push('Buyer did not restrict required quantity');
        reasonCodes.push('quantity_not_restricted');
      }

      const buyerLocation = buyer.businessLocation || buyer.location || '';
      const buyerTokens = tokenizeLocation(buyerLocation);
      const normalizedBuyerLocation = normalizeLocation(buyerLocation);

      const sharedTokens = farmerTokens.filter((token) =>
        buyerTokens.includes(token)
      );

      if (
        normalizedFarmerLocation &&
        normalizedFarmerLocation === normalizedBuyerLocation
      ) {
        score += 20;
        reasons.push(`Same location (${buyerLocation})`);
        reasonCodes.push('same_city');
      } else if (sharedTokens.length >= 2) {
        score += 20;
        reasons.push(`Same district/city area (${buyerLocation})`);
        reasonCodes.push('same_city');
      } else if (sharedTokens.length === 1) {
        score += 12;
        reasons.push(`Same region (${buyerLocation})`);
        reasonCodes.push('same_region');
      } else {
        reasons.push(
          buyerLocation
            ? `Regional buyer in ${buyerLocation}`
            : 'Buyer location not provided'
        );
        reasonCodes.push('regional_buyer');
      }

      if (
        crop.effectiveAvailableKg > 0 &&
        crop.availabilityStatus !== 'Sold Out'
      ) {
        score += 10;
      }

      const matchPercentage = Math.min(
        100,
        Math.max(0, Math.round(score))
      );

      const cropId = String(crop.id || crop._id || '');
      const buyerId = String(buyer._id || buyer.id || `buyer-${buyerIndex}`);
      const buyerUserId = String(buyer.userId || '');

      const askingPrice = Number(crop.unitPricePerKg);

      allMatches.push({
        matchKey: `${cropId || cropKey}_${buyerId}`,
        cropId,
        cropName: crop.cropName,
        cropAvailableQtyKg: crop.effectiveAvailableKg,
        cropAskingPricePerKg: Number.isFinite(askingPrice)
          ? Number(askingPrice.toFixed(2))
          : 0,
        buyerProfileId: buyerId,
        buyerUserId,
        businessName: buyer.businessName || 'Registered Buyer',
        businessType: buyer.businessType || '',
        businessLocation: buyerLocation,
        interestedCrops: interestedList,
        requiredQuantityKg: buyerReqKg,
        matchPercentage,
        quantityCompatibility,
        quantityCode,
        reasons,
        reasonCodes,
      });
    }
  }

  allMatches.sort(
    (a, b) => b.matchPercentage - a.matchPercentage
  );

  const byCrop = normalizedCrops.map((crop) => ({
    cropId: String(crop.id || crop._id || ''),
    cropName: crop.cropName,
    availableQtyKg: crop.effectiveAvailableKg,
    matches: allMatches.filter(
      (match) => match.cropId === String(crop.id || crop._id || '')
    ),
  }));

  return {
    matches: allMatches,
    byCrop,
    note:
      'Matches are ranked transparently by crop type, quantity compatibility, regional proximity, and active lot availability.',
    noteCode: 'transparent_match_ranking',
  };
}

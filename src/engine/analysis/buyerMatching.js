import { normalizeCropRecord } from '../normalize.js';

function tokenizeLocation(loc) {
  return String(loc || '')
    .toLowerCase()
    .split(/[,\s/]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);
}

/**
 * Intelligent Buyer Matching.
 * Matches farmer crops with buyer profiles using transparent scoring.
 * Never exposes buyer email, mobile or private credentials.
 */
export function matchBuyersForCrops(crops = [], buyerProfiles = [], farmerProfile = {}) {
  const farmerLocation = farmerProfile?.farmLocation || '';
  const farmerTokens = tokenizeLocation(farmerLocation);

  const normalizedCrops = crops
    .map(normalizeCropRecord)
    .filter((c) => c.effectiveAvailableKg > 0 && c.availabilityStatus !== 'Sold Out');

  if (normalizedCrops.length === 0 || buyerProfiles.length === 0) {
    return {
      matches: [],
      byCrop: [],
      note:
        normalizedCrops.length === 0
          ? 'No active available crop stock to match with buyers.'
          : 'No registered buyer profiles found yet.',
      noteCode:
        normalizedCrops.length === 0 ? 'no_active_stock' : 'no_registered_buyers',
    };
  }

  const allMatches = [];

  for (const crop of normalizedCrops) {
    const cropKey = crop.cropName.toLowerCase();

    for (const buyer of buyerProfiles) {
      const interestedList = Array.isArray(buyer.interestedCrops) ? buyer.interestedCrops : [];
      const cropMatches = interestedList.some(
        (ic) => String(ic).trim().toLowerCase() === cropKey
      );
      if (!cropMatches) continue;

      let score = 45;
      const reasons = [`Buyer actively seeks ${crop.cropName}`];
      const reasonCodes = ['buyer_seeks_crop'];

      const buyerReqKg = Math.max(0, Number(buyer.requiredQuantity) || 0);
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
          reasons.push(
            `Can absorb ${Math.min(buyerReqKg, crop.effectiveAvailableKg)} kg (~${Math.round(
              (Math.min(buyerReqKg, crop.effectiveAvailableKg) / crop.effectiveAvailableKg) * 100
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

      const buyerLoc = buyer.businessLocation || '';
      const buyerTokens = tokenizeLocation(buyerLoc);
      const sharedTokens = farmerTokens.filter((t) => buyerTokens.includes(t));
      if (sharedTokens.length >= 2 || (farmerTokens[0] && buyerTokens[0] === farmerTokens[0])) {
        score += 20;
        reasons.push(`Same district/city area (${buyerLoc})`);
        reasonCodes.push('same_city');
      } else if (sharedTokens.length === 1) {
        score += 12;
        reasons.push(`Same region (${buyerLoc})`);
        reasonCodes.push('same_region');
      } else {
        reasons.push(`Regional buyer in ${buyerLoc}`);
        reasonCodes.push('regional_buyer');
      }

      if (crop.effectiveAvailableKg > 0 && crop.availabilityStatus !== 'Sold Out') {
        score += 10;
      }

      const matchPercentage = Math.min(100, Math.max(0, Math.round(score)));

      allMatches.push({
        matchKey: `${crop.id}_${buyer._id}`,
        cropId: crop.id,
        cropName: crop.cropName,
        cropAvailableQtyKg: crop.effectiveAvailableKg,
        cropAskingPricePerKg: Number(crop.unitPricePerKg.toFixed(2)),
        buyerProfileId: String(buyer._id),
        buyerUserId: String(buyer.userId),
        businessName: buyer.businessName,
        businessType: buyer.businessType,
        businessLocation: buyer.businessLocation,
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

  allMatches.sort((a, b) => b.matchPercentage - a.matchPercentage);

  const byCrop = normalizedCrops.map((crop) => ({
    cropId: crop.id,
    cropName: crop.cropName,
    availableQtyKg: crop.effectiveAvailableKg,
    matches: allMatches.filter((m) => m.cropId === crop.id),
  }));

  return {
    matches: allMatches,
    byCrop,
    note: 'Matches are ranked transparently by crop type, quantity compatibility, regional proximity, and active lot availability.',
    noteCode: 'transparent_match_ranking',
  };
}

import { normalizeCropRecord } from './cropNormalization.js';

function tokenizeLocation(loc) {
  return String(loc || '')
    .toLowerCase()
    .split(/[,\s/]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);
}

/**
 * Feature D: Intelligent Buyer Matching
 * Matches farmer crops with persisted BuyerProfile records using transparent scoring.
 * Never exposes buyer email, mobile, or private credentials.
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

      // Only recommend buyers who either match the crop OR explicitly open to all when needed?
      // Strict relevance: require crop match so farmers aren't spammed with unrelated buyers.
      if (!cropMatches) continue;

      let score = 45; // Crop compatibility baseline
      const reasons = [`Buyer actively seeks ${crop.cropName}`];

      // Quantity compatibility (0..25)
      const buyerReqKg = Math.max(0, Number(buyer.requiredQuantity) || 0);
      let quantityCompatibility = 'Flexible / Check Requirement';
      if (buyerReqKg > 0) {
        const ratio = buyerReqKg / crop.effectiveAvailableKg;
        if (ratio >= 0.75 && ratio <= 2.0) {
          score += 25;
          quantityCompatibility = 'Strong Full-Lot Fit';
          reasons.push(
            `Required volume (${buyerReqKg} kg) closely fits your available ${crop.effectiveAvailableKg} kg lot`
          );
        } else if (ratio >= 0.3) {
          score += 18;
          quantityCompatibility = 'Partial-Lot Compatible';
          reasons.push(
            `Can absorb ${Math.min(buyerReqKg, crop.effectiveAvailableKg)} kg (~${Math.round(
              (Math.min(buyerReqKg, crop.effectiveAvailableKg) / crop.effectiveAvailableKg) * 100
            )}% of your stock)`
          );
        } else {
          score += 10;
          quantityCompatibility = 'Small Partial Lot';
          reasons.push(
            `Smaller retail intake (${buyerReqKg} kg) — suitable if splitting your ${crop.effectiveAvailableKg} kg lot`
          );
        }
      } else {
        score += 10;
        reasons.push('Buyer did not restrict required quantity');
      }

      // Location proximity (0..20)
      const buyerLoc = buyer.businessLocation || '';
      const buyerTokens = tokenizeLocation(buyerLoc);
      const sharedTokens = farmerTokens.filter((t) => buyerTokens.includes(t));
      if (sharedTokens.length >= 2 || (farmerTokens[0] && buyerTokens[0] === farmerTokens[0])) {
        score += 20;
        reasons.push(`Same district/city area (${buyerLoc})`);
      } else if (sharedTokens.length === 1) {
        score += 12;
        reasons.push(`Same region (${buyerLoc})`);
      } else {
        reasons.push(`Regional buyer in ${buyerLoc}`);
      }

      // Active crop availability (+10)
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
        reasons,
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
  };
}

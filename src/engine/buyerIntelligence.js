export * from './analysis/buyerMatching.js';
export { getSnapshotOffers } from './market.js';

/**
 * Aggregate platform buyer demand, quantity requirements, and price expectation notes
 * for a given crop without exposing private contact details.
 */
export function summarizeBuyerDemand(buyerProfiles = [], cropName = '') {
  const target = String(cropName || '').trim().toLowerCase();
  const matched = (Array.isArray(buyerProfiles) ? buyerProfiles : []).filter((b) => {
    const crops = b.interestedCrops || b.requiredCrops || [];
    if (!target) return true;
    return crops.some((c) => String(c).trim().toLowerCase() === target);
  });

  const totalRequiredQtyKg = matched.reduce(
    (sum, b) => sum + Math.max(0, Number(b.requiredQuantity ?? b.requiredQuantityKg) || 0),
    0
  );

  return {
    cropName: cropName || 'All Crops',
    matchingBuyerCount: matched.length,
    totalRequiredQtyKg: Math.round(totalRequiredQtyKg),
    buyers: matched.map((b) => ({
      id: String(b._id || b.id || ''),
      businessName: b.businessName,
      businessType: b.businessType,
      location: b.businessLocation || b.location || '',
      interestedCrops: b.interestedCrops || b.requiredCrops || [],
      requiredQuantityKg: Math.max(0, Number(b.requiredQuantity ?? b.requiredQuantityKg) || 0),
      indicativeOfferRange: b.indicativeOfferRange || null,
    })),
  };
}

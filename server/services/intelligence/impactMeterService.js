import { normalizeCropRecord } from './cropNormalization.js';

/**
 * Feature J: BachatAI Impact Meter
 * Strictly separates actual recorded values (supported by committed sales / completed enquiries)
 * from estimated future opportunities. Never invents waste reduction without evidence.
 */
export function calculateImpactMeter({ crops = [], enquiries = [], surplusItems = [] }) {
  const normalizedCrops = crops.map(normalizeCropRecord);

  // Produce sold = committed quantities on crops + completed enquiry quantities (avoiding double count if crop already reflects it?
  // Note: Enquiries may exist independently of crop.committedQuantity updates, so track completed enquiries cleanly).
  const completedEnquiries = enquiries.filter((e) => e.status === 'Completed');
  const activeEnquiries = enquiries.filter(
    (e) => e.status === 'Pending' || e.status === 'Accepted'
  );

  const committedFromCropsKg = normalizedCrops.reduce((sum, c) => sum + c.committedKg, 0);
  const completedEnquiriesKg = completedEnquiries.reduce(
    (sum, e) => sum + Math.max(0, Number(e.requestedQuantityKg) || 0),
    0
  );
  const produceSoldKg = Math.max(committedFromCropsKg, completedEnquiriesKg);

  // Actual revenue ONLY from Completed enquiries with an agreed price
  const actualRevenue = completedEnquiries.reduce((sum, e) => {
    const qty = Math.max(0, Number(e.requestedQuantityKg) || 0);
    const price = Math.max(0, Number(e.proposedPricePerKg) || 0);
    return sum + qty * price;
  }, 0);

  // Evidence-backed waste reduction ONLY when a surplus-flagged lot has completed enquiries or committed sales
  const surplusCropIds = new Set([
    ...normalizedCrops
      .filter((c) => c.availabilityStatus === 'Surplus Risk')
      .map((c) => c.id),
    ...surplusItems
      .filter((s) => s.riskLevel === 'High Risk' || s.riskLevel === 'Medium Risk')
      .map((s) => s.cropId),
  ]);

  const completedSurplusKg = completedEnquiries
    .filter((e) => surplusCropIds.has(String(e.cropId)))
    .reduce((sum, e) => sum + Math.max(0, Number(e.requestedQuantityKg) || 0), 0);

  const committedSurplusKg = normalizedCrops
    .filter((c) => surplusCropIds.has(c.id))
    .reduce((sum, c) => sum + c.committedKg, 0);

  const recordedWasteReductionKg = Math.max(completedSurplusKg, committedSurplusKg);

  // Remaining & estimated opportunity metrics (clearly separated)
  const produceRemainingKg = normalizedCrops.reduce(
    (sum, c) => sum + c.effectiveAvailableKg,
    0
  );

  const potentialSurplusAddressedKg = activeEnquiries
    .filter((e) => surplusCropIds.has(String(e.cropId)))
    .reduce((sum, e) => sum + Math.max(0, Number(e.requestedQuantityKg) || 0), 0);

  const estimatedRevenueOpportunity = Math.round(
    normalizedCrops.reduce(
      (sum, c) => sum + c.effectiveAvailableKg * c.unitPricePerKg,
      0
    )
  );

  return {
    actualMetrics: {
      produceSoldKg: Math.round(produceSoldKg),
      actualRevenue: Math.round(actualRevenue),
      completedTransactionsCount: completedEnquiries.length,
      recordedWasteReductionKg: Math.round(recordedWasteReductionKg),
      evidenceNote:
        recordedWasteReductionKg > 0
          ? 'Supported by committed or completed transactions on surplus-flagged crop lots.'
          : 'No surplus-flagged lots have recorded completed or committed sales yet.',
    },
    estimatedOpportunityMetrics: {
      produceRemainingKg: Math.round(produceRemainingKg),
      potentialSurplusAddressedKg: Math.round(potentialSurplusAddressedKg),
      estimatedRevenueOpportunity,
      activeEnquiriesCount: activeEnquiries.length,
      estimateNote:
        'Estimated revenue opportunity reflects uncommitted available inventory × farmer asking price (not realised revenue).',
    },
  };
}

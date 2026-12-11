import { addInr, multiplyInr, roundInr } from '../money.js';
import { normalizeCropRecord } from '../normalize.js';

/**
 * BachatAI Impact Meter.
 * Strictly separates actual recorded values (committed sales / completed
 * enquiries) from estimated future opportunities. Never invents waste
 * reduction without evidence.
 */
export function calculateImpactMeter({ crops = [], enquiries = [], surplusItems = [] }) {
  const normalizedCrops = crops.map(normalizeCropRecord);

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

  const actualRevenue = completedEnquiries.reduce((sum, e) => {
    const qty = Math.max(0, Number(e.requestedQuantityKg) || 0);
    const price = Math.max(0, Number(e.proposedPricePerKg) || 0);
    return addInr(sum, multiplyInr(qty, price));
  }, 0);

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

  const produceRemainingKg = normalizedCrops.reduce(
    (sum, c) => sum + c.effectiveAvailableKg,
    0
  );

  const potentialSurplusAddressedKg = activeEnquiries
    .filter((e) => surplusCropIds.has(String(e.cropId)))
    .reduce((sum, e) => sum + Math.max(0, Number(e.requestedQuantityKg) || 0), 0);

  const estimatedRevenueOpportunity = normalizedCrops.reduce(
    (sum, c) => addInr(sum, multiplyInr(c.effectiveAvailableKg, c.unitPricePerKg)),
    0
  );

  return {
    actualMetrics: {
      produceSoldKg: Math.round(produceSoldKg),
      actualRevenue: roundInr(actualRevenue),
      completedTransactionsCount: completedEnquiries.length,
      recordedWasteReductionKg: Math.round(recordedWasteReductionKg),
      evidenceCode:
        recordedWasteReductionKg > 0 ? 'evidence_transactions_on_surplus' : 'no_surplus_sales_yet',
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
      estimateCode: 'uncommitted_stock_x_asking_price',
      estimateNote:
        'Estimated revenue opportunity reflects uncommitted available inventory × farmer asking price (not realised revenue).',
    },
  };
}

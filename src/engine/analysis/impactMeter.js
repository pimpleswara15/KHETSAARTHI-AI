
import {
  addInr,
  multiplyInr,
  roundInr,
} from '../money.js';

import { normalizeCropRecord } from '../normalize.js';

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function safeNonNegativeNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : fallback;
}

function getQuantity(enquiry) {
  return safeNonNegativeNumber(
    enquiry.requestedQuantityKg ?? enquiry.requestedQuantity,
    0
  );
}

function getCropId(value) {
  return value === null || value === undefined
    ? ''
    : String(value);
}

/**
 * BachatAI Impact Meter.
 *
 * Strictly separates actual recorded values (committed sales /
 * completed enquiries) from estimated future opportunities.
 *
 * Never invents waste reduction without evidence.
 */
export function calculateImpactMeter({
  crops = [],
  enquiries = [],
  surplusItems = [],
} = {}) {
  const normalizedCrops = safeArray(crops)
    .filter(
      (crop) =>
        crop &&
        typeof crop === 'object' &&
        !Array.isArray(crop)
    )
    .map((crop) => normalizeCropRecord(crop));

  const safeEnquiries = safeArray(enquiries).filter(
    (enquiry) =>
      enquiry &&
      typeof enquiry === 'object' &&
      !Array.isArray(enquiry)
  );

  const safeSurplusItems = safeArray(surplusItems).filter(
    (item) =>
      item &&
      typeof item === 'object' &&
      !Array.isArray(item)
  );

  const completedEnquiries = safeEnquiries.filter(
    (enquiry) => enquiry.status === 'Completed'
  );

  const activeEnquiries = safeEnquiries.filter(
    (enquiry) =>
      enquiry.status === 'Pending' ||
      enquiry.status === 'Accepted'
  );

  const committedFromCropsKg = normalizedCrops.reduce(
    (sum, crop) =>
      sum + safeNonNegativeNumber(crop.committedKg, 0),
    0
  );

  const completedEnquiriesKg = completedEnquiries.reduce(
    (sum, enquiry) => sum + getQuantity(enquiry),
    0
  );

  const produceSoldKg = Math.max(
    committedFromCropsKg,
    completedEnquiriesKg
  );

  const actualRevenue = completedEnquiries.reduce(
    (sum, enquiry) => {
      const quantity = getQuantity(enquiry);

      const price = safeNonNegativeNumber(
        enquiry.proposedPricePerKg ?? enquiry.pricePerKg,
        0
      );

      return addInr(
        sum,
        multiplyInr(quantity, price)
      );
    },
    0
  );

  const surplusCropIds = new Set([
    ...normalizedCrops
      .filter(
        (crop) =>
          crop.availabilityStatus === 'Surplus Risk'
      )
      .map((crop) => getCropId(crop.id))
      .filter(Boolean),

    ...safeSurplusItems
      .filter(
        (item) =>
          item.riskLevel === 'High Risk' ||
          item.riskLevel === 'Medium Risk'
      )
      .map((item) => getCropId(item.cropId))
      .filter(Boolean),
  ]);

  const completedSurplusKg = completedEnquiries
    .filter((enquiry) =>
      surplusCropIds.has(getCropId(enquiry.cropId))
    )
    .reduce(
      (sum, enquiry) => sum + getQuantity(enquiry),
      0
    );

  const committedSurplusKg = normalizedCrops
    .filter((crop) =>
      surplusCropIds.has(getCropId(crop.id))
    )
    .reduce(
      (sum, crop) =>
        sum + safeNonNegativeNumber(crop.committedKg, 0),
      0
    );

  const recordedWasteReductionKg = Math.max(
    completedSurplusKg,
    committedSurplusKg
  );

  const produceRemainingKg = normalizedCrops.reduce(
    (sum, crop) =>
      sum +
      safeNonNegativeNumber(crop.effectiveAvailableKg, 0),
    0
  );

  const potentialSurplusAddressedKg = activeEnquiries
    .filter((enquiry) =>
      surplusCropIds.has(getCropId(enquiry.cropId))
    )
    .reduce(
      (sum, enquiry) => sum + getQuantity(enquiry),
      0
    );

  const estimatedRevenueOpportunity = normalizedCrops.reduce(
    (sum, crop) => {
      const availableKg = safeNonNegativeNumber(
        crop.effectiveAvailableKg,
        0
      );

      const pricePerKg = safeNonNegativeNumber(
        crop.unitPricePerKg,
        0
      );

      return addInr(
        sum,
        multiplyInr(availableKg, pricePerKg)
      );
    },
    0
  );

  return {
    actualMetrics: {
      produceSoldKg: Math.round(produceSoldKg),
      actualRevenue: roundInr(actualRevenue),
      completedTransactionsCount: completedEnquiries.length,
      recordedWasteReductionKg: Math.round(
        recordedWasteReductionKg
      ),
      evidenceCode:
        recordedWasteReductionKg > 0
          ? 'evidence_transactions_on_surplus'
          : 'no_surplus_sales_yet',
      evidenceNote:
        recordedWasteReductionKg > 0
          ? 'Supported by committed or completed transactions on surplus-flagged crop lots.'
          : 'No surplus-flagged lots have recorded completed or committed sales yet.',
    },

    estimatedOpportunityMetrics: {
      produceRemainingKg: Math.round(produceRemainingKg),
      potentialSurplusAddressedKg: Math.round(
        potentialSurplusAddressedKg
      ),
      estimatedRevenueOpportunity,
      activeEnquiriesCount: activeEnquiries.length,
      estimateCode: 'uncommitted_stock_x_asking_price',
      estimateNote:
        'Estimated revenue opportunity reflects uncommitted available inventory × farmer asking price (not realised revenue).',
    },
  };
}


import {
  addInr,
  multiplyInr,
  roundInr,
  subtractInr,
} from '../money.js';

function safeNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : fallback;
}

function nonNegative(value, fallback = 0) {
  return Math.max(0, safeNumber(value, fallback));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function optionalNumber(value, fallback) {
  return value === undefined || value === null || value === ''
    ? fallback
    : safeNumber(value, fallback);
}

function computeScenarioResult({
  id,
  name,
  nameCode,
  availableQtyKg,
  askingPricePerKg,
  proposedPricePerKg,
  productionCost,
  transportCost,
  additionalHoldingCost,
  unsoldQtyKg,
  assumptionNote,
  assumptionCode,
}) {
  const safeAvailableKg = nonNegative(availableQtyKg);

  const safeUnsoldKg = clamp(
    nonNegative(unsoldQtyKg),
    0,
    safeAvailableKg
  );

  const soldQtyKg = safeAvailableKg - safeUnsoldKg;

  const expectedGrossRevenue = multiplyInr(
    soldQtyKg,
    nonNegative(proposedPricePerKg)
  );

  const estimatedCosts = addInr(
    nonNegative(productionCost),
    nonNegative(transportCost),
    nonNegative(additionalHoldingCost)
  );

  const estimatedNetRevenue = subtractInr(
    expectedGrossRevenue,
    estimatedCosts
  );

  return {
    id,
    name,
    nameCode,
    availableQtyKg: safeAvailableKg,
    soldQtyKg: Math.round(soldQtyKg),
    unsoldQtyKg: Math.round(safeUnsoldKg),
    sellingPricePerKg: roundInr(
      nonNegative(proposedPricePerKg)
    ),
    askingPricePerKg: roundInr(
      nonNegative(askingPricePerKg)
    ),
    expectedGrossRevenue,
    estimatedCosts,
    additionalHoldingCost: roundInr(
      nonNegative(additionalHoldingCost)
    ),
    estimatedNetRevenue,
    assumptionNote,
    assumptionCode,
  };
}

/**
 * Smart Price Simulator.
 *
 * Waiting and discount scenarios use editable assumptions.
 * Results are estimates, never guaranteed future prices or sales.
 */
export function simulateSellingScenarios(input = {}) {
  const safeInput =
    input && typeof input === 'object' && !Array.isArray(input)
      ? input
      : {};

  const availableQtyKg = nonNegative(
    safeInput.availableQtyKg
  );

  const askingPricePerKg = nonNegative(
    safeInput.askingPricePerKg
  );

  const proposedPricePerKg = nonNegative(
    optionalNumber(
      safeInput.proposedPricePerKg,
      askingPricePerKg
    )
  );

  const productionCost = nonNegative(
    safeInput.productionCost
  );

  const transportCost = nonNegative(
    safeInput.transportCost
  );

  const additionalHoldingCost = nonNegative(
    safeInput.additionalHoldingCost
  );

  const estimatedUnsoldKg = clamp(
    nonNegative(safeInput.estimatedUnsoldKg),
    0,
    availableQtyKg
  );

  const wait3DayPricePerKg = nonNegative(
    optionalNumber(
      safeInput.wait3DayPricePerKg,
      proposedPricePerKg
    )
  );

  const wait5DayPricePerKg = nonNegative(
    optionalNumber(
      safeInput.wait5DayPricePerKg,
      proposedPricePerKg
    )
  );

  const discountInput = safeInput.discountPercent;

  const discountPercent =
    discountInput === undefined ||
      discountInput === null ||
      discountInput === ''
      ? 8
      : clamp(safeNumber(discountInput, 8), 0, 60);

  const discountPricePerKg = nonNegative(
    optionalNumber(
      safeInput.discountPricePerKg,
      roundInr(
        askingPricePerKg * (1 - discountPercent / 100)
      )
    )
  );

  const wait3ExtraUnsoldKg = clamp(
    nonNegative(
      optionalNumber(
        safeInput.wait3UnsoldKg,
        Math.round(
          Math.max(
            estimatedUnsoldKg,
            availableQtyKg * 0.05
          )
        )
      )
    ),
    0,
    availableQtyKg
  );

  const wait5ExtraUnsoldKg = clamp(
    nonNegative(
      optionalNumber(
        safeInput.wait5UnsoldKg,
        Math.round(
          Math.max(
            estimatedUnsoldKg,
            availableQtyKg * 0.1
          )
        )
      )
    ),
    0,
    availableQtyKg
  );

  const discountUnsoldKg = clamp(
    nonNegative(
      optionalNumber(
        safeInput.discountUnsoldKg,
        Math.round(estimatedUnsoldKg * 0.25)
      )
    ),
    0,
    availableQtyKg
  );

  const scenarioA = computeScenarioResult({
    id: 'sell_now',
    name: 'Scenario A: Sell Now',
    nameCode: 'sell_now',
    availableQtyKg,
    askingPricePerKg,
    proposedPricePerKg: askingPricePerKg,
    productionCost,
    transportCost,
    additionalHoldingCost: 0,
    unsoldQtyKg: estimatedUnsoldKg,
    assumptionNote:
      `Immediate sale at current asking price (₹${askingPricePerKg}/kg) with ${Math.round(estimatedUnsoldKg)} kg estimated unsold and ₹0 extra holding cost.`,
    assumptionCode: 'immediate_sale_at_asking_price',
  });

  const scenarioB = computeScenarioResult({
    id: 'wait_3_days',
    name: 'Scenario B: Wait 3 Days',
    nameCode: 'wait_3_days',
    availableQtyKg,
    askingPricePerKg,
    proposedPricePerKg: wait3DayPricePerKg,
    productionCost,
    transportCost,
    additionalHoldingCost,
    unsoldQtyKg: wait3ExtraUnsoldKg,
    assumptionNote:
      `Uses farmer-entered 3-day assumed price (₹${wait3DayPricePerKg}/kg), ₹${Math.round(additionalHoldingCost)} holding cost, and ${wait3ExtraUnsoldKg} kg assumed unsold/shrinkage. Not a price guarantee.`,
    assumptionCode: 'user_wait_3_day_assumption',
  });

  const fiveDayHoldingCost = roundInr(
    additionalHoldingCost * 1.65
  );

  const scenarioC = computeScenarioResult({
    id: 'wait_5_days',
    name: 'Scenario C: Wait 5 Days',
    nameCode: 'wait_5_days',
    availableQtyKg,
    askingPricePerKg,
    proposedPricePerKg: wait5DayPricePerKg,
    productionCost,
    transportCost,
    additionalHoldingCost: fiveDayHoldingCost,
    unsoldQtyKg: wait5ExtraUnsoldKg,
    assumptionNote:
      `Uses farmer-entered 5-day assumed price (₹${wait5DayPricePerKg}/kg), scaled holding cost (₹${fiveDayHoldingCost}), and ${wait5ExtraUnsoldKg} kg assumed unsold/shrinkage. Not a price guarantee.`,
    assumptionCode: 'user_wait_5_day_assumption',
  });

  const scenarioD = computeScenarioResult({
    id: 'offer_discount',
    name: 'Scenario D: Offer a Discount',
    nameCode: 'offer_discount',
    availableQtyKg,
    askingPricePerKg,
    proposedPricePerKg: discountPricePerKg,
    productionCost,
    transportCost,
    additionalHoldingCost: 0,
    unsoldQtyKg: discountUnsoldKg,
    assumptionNote:
      `Applies ${discountPercent}% discount (₹${discountPricePerKg}/kg) to accelerate buyer take-up, reducing assumed unsold volume to ${discountUnsoldKg} kg.`,
    assumptionCode: 'discount_to_accelerate_takeup',
  });

  const scenarios = [
    scenarioA,
    scenarioB,
    scenarioC,
    scenarioD,
  ].map((scenario) => {
    const netDifferenceVsNow = subtractInr(
      scenario.estimatedNetRevenue,
      scenarioA.estimatedNetRevenue
    );

    return {
      ...scenario,
      revenueDifferenceVsNow: subtractInr(
        scenario.expectedGrossRevenue,
        scenarioA.expectedGrossRevenue
      ),
      potentialGainOrLossVsNow: netDifferenceVsNow,
      outcomeTag:
        netDifferenceVsNow > 0
          ? 'Estimated Gain vs Sell Now'
          : netDifferenceVsNow < 0
            ? 'Estimated Loss vs Sell Now'
            : 'Baseline',
      outcomeCode:
        netDifferenceVsNow > 0
          ? 'estimated_gain_vs_now'
          : netDifferenceVsNow < 0
            ? 'estimated_loss_vs_now'
            : 'baseline',
    };
  });

  const bestScenario = [...scenarios].sort(
    (a, b) =>
      b.estimatedNetRevenue - a.estimatedNetRevenue
  )[0];

  return {
    cropName: safeInput.cropName || 'Selected Crop',
    scenarios,
    bestScenarioId: bestScenario?.id || 'sell_now',
    assumptionsSummary: [
      'Waiting scenario prices are editable user assumptions, never guaranteed future market prices.',
      'Production and holding costs are included exactly as provided; leave production cost at 0 if comparing revenue after selling/holding expenses only.',
      'Estimated unsold quantity represents stock that may not clear within the scenario window under your chosen assumptions.',
    ],
  };
}

/**
 * What-If Selling Lab.
 *
 * Models the effect of price changes, buyer outreach and lot splitting.
 * Outreach improvements are illustrative assumptions, not guaranteed demand.
 */
export function runWhatIfLab(input = {}) {
  const safeInput =
    input && typeof input === 'object' && !Array.isArray(input)
      ? input
      : {};

  const availableQtyKg = nonNegative(
    safeInput.availableQtyKg
  );

  const currentPricePerKg = nonNegative(
    safeInput.currentPricePerKg
  );

  const currentSellSharePercent = clamp(
    optionalNumber(
      safeInput.baselineSellSharePercent,
      70
    ),
    0,
    100
  );

  const productionCost = nonNegative(
    safeInput.productionCost
  );

  const transportCost = nonNegative(
    safeInput.transportCost
  );

  const priceChangePercent = clamp(
    safeNumber(safeInput.priceChangePercent, 0),
    -50,
    50
  );

  const targetSellSharePercent = clamp(
    optionalNumber(
      safeInput.sellSharePercent,
      currentSellSharePercent
    ),
    0,
    100
  );

  const bulkDiscountPercent = clamp(
    safeNumber(safeInput.bulkDiscountPercent, 0),
    0,
    40
  );

  const splitLotsCount = Math.round(
    clamp(
      safeNumber(safeInput.splitLotsCount, 1),
      1,
      10
    )
  );

  const additionalBuyersContacted = Math.round(
    clamp(
      safeNumber(safeInput.additionalBuyersContacted, 0),
      0,
      20
    )
  );

  const beforeSoldKg = Math.round(
    (availableQtyKg * currentSellSharePercent) / 100
  );

  const beforeUnsoldKg = Math.max(
    0,
    availableQtyKg - beforeSoldKg
  );

  const beforeGrossRevenue = multiplyInr(
    beforeSoldKg,
    currentPricePerKg
  );

  const beforeNetRevenue = subtractInr(
    beforeGrossRevenue,
    productionCost,
    transportCost
  );

  const outreachBoostPercent = Math.min(
    25,
    additionalBuyersContacted * 4 +
    (splitLotsCount > 1 ? 5 : 0)
  );

  const effectiveAfterShare = Math.min(
    100,
    targetSellSharePercent + outreachBoostPercent
  );

  const adjustedPrice =
    currentPricePerKg *
    (1 + priceChangePercent / 100);

  const afterPricePerKg = roundInr(
    adjustedPrice *
    (1 - bulkDiscountPercent / 100)
  );

  const afterSoldKg = Math.round(
    (availableQtyKg * effectiveAfterShare) / 100
  );

  const afterUnsoldKg = Math.max(
    0,
    availableQtyKg - afterSoldKg
  );

  const extraSplitPackagingCost =
    splitLotsCount > 1
      ? (splitLotsCount - 1) * 150
      : 0;

  const afterGrossRevenue = multiplyInr(
    afterSoldKg,
    afterPricePerKg
  );

  const afterNetRevenue = subtractInr(
    afterGrossRevenue,
    productionCost,
    transportCost,
    extraSplitPackagingCost
  );

  const lotSizePerSplitKg =
    availableQtyKg > 0
      ? Math.round(availableQtyKg / splitLotsCount)
      : 0;

  return {
    cropName: safeInput.cropName || 'Selected Crop',

    lotSizePerSplitKg,
    splitLotsCount,
    additionalBuyersContacted,

    before: {
      sellSharePercent: currentSellSharePercent,
      soldQtyKg: beforeSoldKg,
      unsoldQtyKg: beforeUnsoldKg,
      effectivePricePerKg: roundInr(
        currentPricePerKg
      ),
      grossRevenue: beforeGrossRevenue,
      netRevenue: beforeNetRevenue,
    },

    after: {
      sellSharePercent: effectiveAfterShare,
      soldQtyKg: afterSoldKg,
      unsoldQtyKg: afterUnsoldKg,
      effectivePricePerKg: afterPricePerKg,
      extraSplitCost: extraSplitPackagingCost,
      grossRevenue: afterGrossRevenue,
      netRevenue: afterNetRevenue,
    },

    delta: {
      revenueChange: subtractInr(
        afterGrossRevenue,
        beforeGrossRevenue
      ),
      netRevenueChange: subtractInr(
        afterNetRevenue,
        beforeNetRevenue
      ),
      unsoldReductionKg:
        beforeUnsoldKg - afterUnsoldKg,
    },

    explanation:
      `Splitting ${availableQtyKg} kg into ${splitLotsCount} lot(s) (~${lotSizePerSplitKg} kg/lot) and contacting ${additionalBuyersContacted} additional buyer(s) models up to +${outreachBoostPercent}% reach at ₹${afterPricePerKg}/kg effective price. Results are interactive planning estimates.`,
  };
}

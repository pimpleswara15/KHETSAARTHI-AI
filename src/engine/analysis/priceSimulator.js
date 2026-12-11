import { addInr, multiplyInr, roundInr, subtractInr } from '../money.js';

/**
 * Smart Price Simulator (4 scenarios) and What-If Selling Lab.
 *
 * Waiting/discount scenarios require user-editable assumptions and never claim
 * to predict guaranteed future prices. Uses INR paise precision via money.js.
 */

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
  const soldQtyKg = Math.max(0, availableQtyKg - Math.min(availableQtyKg, unsoldQtyKg));
  const expectedGrossRevenue = multiplyInr(soldQtyKg, proposedPricePerKg);
  const estimatedCosts = addInr(productionCost, transportCost, additionalHoldingCost);
  const estimatedNetRevenue = subtractInr(expectedGrossRevenue, estimatedCosts);

  return {
    id,
    name,
    nameCode,
    availableQtyKg,
    soldQtyKg: Math.round(soldQtyKg),
    unsoldQtyKg: Math.round(Math.min(availableQtyKg, unsoldQtyKg)),
    sellingPricePerKg: roundInr(proposedPricePerKg),
    askingPricePerKg: roundInr(askingPricePerKg),
    expectedGrossRevenue,
    estimatedCosts,
    additionalHoldingCost: roundInr(additionalHoldingCost),
    estimatedNetRevenue,
    assumptionNote,
    assumptionCode,
  };
}

export function simulateSellingScenarios(input = {}) {
  const availableQtyKg = Math.max(0, Number(input.availableQtyKg) || 0);
  const askingPricePerKg = Math.max(0, Number(input.askingPricePerKg) || 0);
  const proposedPricePerKg = Math.max(
    0,
    input.proposedPricePerKg !== undefined && input.proposedPricePerKg !== ''
      ? Number(input.proposedPricePerKg)
      : askingPricePerKg
  );
  const productionCost = Math.max(0, Number(input.productionCost) || 0);
  const transportCost = Math.max(0, Number(input.transportCost) || 0);
  const additionalHoldingCost = Math.max(0, Number(input.additionalHoldingCost) || 0);
  const estimatedUnsoldKg = Math.min(
    availableQtyKg,
    Math.max(0, Number(input.estimatedUnsoldKg) || 0)
  );

  const wait3DayPricePerKg =
    input.wait3DayPricePerKg !== undefined && input.wait3DayPricePerKg !== ''
      ? Math.max(0, Number(input.wait3DayPricePerKg))
      : proposedPricePerKg;
  const wait5DayPricePerKg =
    input.wait5DayPricePerKg !== undefined && input.wait5DayPricePerKg !== ''
      ? Math.max(0, Number(input.wait5DayPricePerKg))
      : proposedPricePerKg;
  const discountPercent = Math.min(60, Math.max(1, Number(input.discountPercent) || 8));
  const discountPricePerKg =
    input.discountPricePerKg !== undefined && input.discountPricePerKg !== ''
      ? Math.max(0, Number(input.discountPricePerKg))
      : Number((askingPricePerKg * (1 - discountPercent / 100)).toFixed(2));

  const wait3ExtraUnsoldKg = Math.min(
    availableQtyKg,
    input.wait3UnsoldKg !== undefined && input.wait3UnsoldKg !== ''
      ? Math.max(0, Number(input.wait3UnsoldKg))
      : Math.round(Math.max(estimatedUnsoldKg, availableQtyKg * 0.05))
  );
  const wait5ExtraUnsoldKg = Math.min(
    availableQtyKg,
    input.wait5UnsoldKg !== undefined && input.wait5UnsoldKg !== ''
      ? Math.max(0, Number(input.wait5UnsoldKg))
      : Math.round(Math.max(estimatedUnsoldKg, availableQtyKg * 0.1))
  );
  const discountUnsoldKg = Math.min(
    availableQtyKg,
    input.discountUnsoldKg !== undefined && input.discountUnsoldKg !== ''
      ? Math.max(0, Number(input.discountUnsoldKg))
      : Math.round(estimatedUnsoldKg * 0.25)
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
    assumptionNote: `Immediate sale at current asking price (₹${askingPricePerKg}/kg) with ${Math.round(estimatedUnsoldKg)} kg estimated unsold and ₹0 extra holding cost.`,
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
    assumptionNote: `Uses farmer-entered 3-day assumed price (₹${wait3DayPricePerKg}/kg), ₹${Math.round(additionalHoldingCost)} holding cost, and ${wait3ExtraUnsoldKg} kg assumed unsold/shrinkage. Not a price guarantee.`,
    assumptionCode: 'user_wait_3_day_assumption',
  });

  const fiveDayHoldingCost = Math.round(additionalHoldingCost * 1.65);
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
    assumptionNote: `Uses farmer-entered 5-day assumed price (₹${wait5DayPricePerKg}/kg), scaled holding cost (₹${fiveDayHoldingCost}), and ${wait5ExtraUnsoldKg} kg assumed unsold/shrinkage. Not a price guarantee.`,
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
    assumptionNote: `Applies ${discountPercent}% discount (₹${discountPricePerKg}/kg) to accelerate buyer take-up, reducing assumed unsold volume to ${discountUnsoldKg} kg.`,
    assumptionCode: 'discount_to_accelerate_takeup',
  });

  const scenarios = [scenarioA, scenarioB, scenarioC, scenarioD].map((s) => {
    const netDifferenceVsNow = subtractInr(s.estimatedNetRevenue, scenarioA.estimatedNetRevenue);
    return {
      ...s,
      revenueDifferenceVsNow: subtractInr(s.expectedGrossRevenue, scenarioA.expectedGrossRevenue),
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
    (a, b) => b.estimatedNetRevenue - a.estimatedNetRevenue
  )[0];

  return {
    cropName: input.cropName || 'Selected Crop',
    scenarios,
    bestScenarioId: bestScenario?.id || 'sell_now',
    assumptionsSummary: [
      'Waiting scenario prices are editable user assumptions, never guaranteed future market prices.',
      'Production and holding costs are included exactly as provided; leave production cost at 0 if comparing revenue after selling/holding expenses only.',
      'Estimated unsold quantity represents stock that may not clear within the scenario window under your chosen assumptions.',
    ],
  };
}

export function runWhatIfLab(input = {}) {
  const availableQtyKg = Math.max(0, Number(input.availableQtyKg) || 0);
  const currentPricePerKg = Math.max(0, Number(input.currentPricePerKg) || 0);
  const currentSellSharePercent = Math.min(
    100,
    Math.max(0, Number(input.baselineSellSharePercent ?? 70))
  );
  const productionCost = Math.max(0, Number(input.productionCost) || 0);
  const transportCost = Math.max(0, Number(input.transportCost) || 0);

  const priceChangePercent = Math.min(50, Math.max(-50, Number(input.priceChangePercent) || 0));
  const targetSellSharePercent = Math.min(
    100,
    Math.max(0, Number(input.sellSharePercent ?? currentSellSharePercent))
  );
  const bulkDiscountPercent = Math.min(40, Math.max(0, Number(input.bulkDiscountPercent) || 0));
  const splitLotsCount = Math.min(10, Math.max(1, Math.round(Number(input.splitLotsCount) || 1)));
  const additionalBuyersContacted = Math.min(
    20,
    Math.max(0, Math.round(Number(input.additionalBuyersContacted) || 0))
  );

  const beforeSoldKg = Math.round((availableQtyKg * currentSellSharePercent) / 100);
  const beforeUnsoldKg = Math.max(0, availableQtyKg - beforeSoldKg);
  const beforeGrossRevenue = multiplyInr(beforeSoldKg, currentPricePerKg);
  const beforeNetRevenue = subtractInr(beforeGrossRevenue, productionCost, transportCost);

  const outreachBoostPercent = Math.min(
    25,
    additionalBuyersContacted * 4 + (splitLotsCount > 1 ? 5 : 0)
  );
  const effectiveAfterShare = Math.min(100, targetSellSharePercent + outreachBoostPercent);

  const adjustedPrice = currentPricePerKg * (1 + priceChangePercent / 100);
  const afterPricePerKg = roundInr(adjustedPrice * (1 - bulkDiscountPercent / 100));
  const afterSoldKg = Math.round((availableQtyKg * effectiveAfterShare) / 100);
  const afterUnsoldKg = Math.max(0, availableQtyKg - afterSoldKg);
  const extraSplitPackagingCost = splitLotsCount > 1 ? (splitLotsCount - 1) * 150 : 0;
  const afterGrossRevenue = multiplyInr(afterSoldKg, afterPricePerKg);
  const afterNetRevenue = subtractInr(
    afterGrossRevenue,
    productionCost,
    transportCost,
    extraSplitPackagingCost
  );

  return {
    cropName: input.cropName || 'Selected Crop',
    lotSizePerSplitKg: availableQtyKg > 0 ? Math.round(availableQtyKg / splitLotsCount) : 0,
    splitLotsCount,
    additionalBuyersContacted,
    before: {
      sellSharePercent: currentSellSharePercent,
      soldQtyKg: beforeSoldKg,
      unsoldQtyKg: beforeUnsoldKg,
      effectivePricePerKg: roundInr(currentPricePerKg),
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
      revenueChange: subtractInr(afterGrossRevenue, beforeGrossRevenue),
      netRevenueChange: subtractInr(afterNetRevenue, beforeNetRevenue),
      unsoldReductionKg: beforeUnsoldKg - afterUnsoldKg,
    },
    explanation: `Splitting ${availableQtyKg} kg into ${splitLotsCount} lot(s) (~${
      availableQtyKg > 0 ? Math.round(availableQtyKg / splitLotsCount) : 0
    } kg/lot) and contacting ${additionalBuyersContacted} additional buyer(s) models up to +${outreachBoostPercent}% reach at ₹${afterPricePerKg}/kg effective price. Results are interactive planning estimates.`,
  };
}

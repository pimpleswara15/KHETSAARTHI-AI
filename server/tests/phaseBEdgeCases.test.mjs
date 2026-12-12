import assert from 'node:assert/strict';

import {
  addInr,
  subtractInr,
  multiplyInr,
  roundInr,
  normalizeCropRecord,
  evaluateSellingPaths,
  optimizeSplitAllocation,
  analyzeDemandRadar,
  analyzeSurplusRescue,
  analyzeHarvestClock,
  evaluateSpoilageRisk,
  estimateFreight,
  planTempoPool,
  simulateSellingScenarios,
  runWhatIfLab,
  adviseNegotiation,
  calculateDemandEstimate,
  detectProfitLeaks,
  calculateImpactMeter,
  matchBuyersForCrops,
  recommendSellingStrategy,
  buildSellingPlan,
  projectSpoilage,
} from '../../src/engine/index.js';

import {
  calculateSurplusAnalysis,
  calculateSellingScenario,
  computeFarmPortfolioSummary,
} from '../../src/utils/calculations.js';

const REF = new Date('2026-12-12T09:00:00+05:30');
const FARM = 'Nashik, Maharashtra';
const PUNE = 'Pune, Maharashtra';

/** Walk an engine result and fail on any NaN / Infinity anywhere. */
function assertFiniteDeep(value, label, path = '') {
  if (value === null || value === undefined) return;
  if (typeof value === 'number') {
    assert.ok(
      Number.isFinite(value),
      `${label}: ${path || '(root)'} must be finite, received ${value}`
    );
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertFiniteDeep(item, label, `${path}[${index}]`));
    return;
  }
  if (typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      assertFiniteDeep(nested, label, path ? `${path}.${key}` : key);
    }
  }
}

function makeCrop(overrides = {}) {
  return {
    _id: 'edge-1',
    cropName: 'Tomato',
    category: 'Vegetables',
    harvestDate: '2026-12-12',
    harvestedQuantity: 1000,
    committedQuantity: 0,
    availableQuantity: 1000,
    unit: 'kg',
    expectedSellingPrice: 25,
    ...overrides,
  };
}

/* ------------------------------------------------------------------ *
 * 1. Zero available quantity
 * ------------------------------------------------------------------ */
function testZeroAvailableQuantity() {
  const crop = normalizeCropRecord(makeCrop({ harvestedQuantity: 0, availableQuantity: 0 }));
  assert.equal(crop.effectiveAvailableKg, 0);

  const plan = evaluateSellingPaths({
    crop,
    buyerOffers: [{ buyerName: 'A', offeredPricePerKg: 30, requiredQtyKg: 500, pickup: true, location: FARM }],
    farmerLocation: FARM,
    referenceDate: REF,
  });
  assert.equal(plan.availableKg, 0);
  assert.equal(plan.sellableKg, 0);
  assert.equal(plan.paths.mandi.available, false, 'a zero-quantity lot has no sellable mandi path');
  assert.equal(plan.paths.mandi.grossRevenue, 0);
  assert.equal(plan.paths.direct.available, false);
  assert.equal(plan.paths.split.available, false);
  assert.equal(plan.savingsVsMandi, 0);
  assertFiniteDeep(plan, 'zero-available selling paths');

  const surplus = analyzeSurplusRescue([makeCrop({ harvestedQuantity: 0, availableQuantity: 0 })], [], REF);
  assert.equal(surplus.items[0].potentialUnsoldKg, 0);
  assert.equal(surplus.items[0].estimatedValueAtRisk, 0);
  assert.equal(surplus.summary.totalAvailableKg, 0);

  const clock = analyzeHarvestClock([makeCrop({ harvestedQuantity: 0, availableQuantity: 0 })], REF);
  assert.equal(clock.items[0].priorityScore, 0);
  assert.equal(clock.topPriorityCrop, null);
  console.log('1. Zero available quantity handled without phantom surplus.');
}

/* ------------------------------------------------------------------ *
 * 2 & 3. Committed equal to / greater than available
 * ------------------------------------------------------------------ */
function testCommittedStockNeverBecomesSurplus() {
  // Committed == available: nothing uncommitted may be sold or flagged.
  const equal = normalizeCropRecord(
    makeCrop({ harvestedQuantity: 500, committedQuantity: 500, availableQuantity: 500 })
  );
  assert.equal(equal.effectiveAvailableKg, 0, 'committed stock must not be treated as available');
  assert.equal(equal.harvestedKg, 500);
  assert.equal(equal.committedKg, 500);

  // Committed > available (bad data): still never negative, still never surplus.
  const overCommitted = normalizeCropRecord(
    makeCrop({ harvestedQuantity: 500, committedQuantity: 600, availableQuantity: 500 })
  );
  assert.equal(overCommitted.effectiveAvailableKg, 0);
  assert.ok(overCommitted.effectiveAvailableKg >= 0);

  const surplus = analyzeSurplusRescue(
    [makeCrop({ harvestedQuantity: 500, committedQuantity: 500, availableQuantity: 500 })],
    [],
    REF
  );
  assert.equal(surplus.items[0].potentialUnsoldKg, 0);
  assert.equal(surplus.items[0].availableQtyKg, 0);
  assert.equal(surplus.summary.totalCommittedKg, 500);
  assert.equal(surplus.items[0].riskCode, 'risk_low');

  // A fully committed lot must not be allocated any quantity by the split optimiser.
  const split = optimizeSplitAllocation({
    availableKg: 500,
    harvestedKg: 500,
    committedKg: 500,
    sellableRatio: 1,
    offers: [{ buyerName: 'A', price: 40, capacity: 500, pickup: true, location: FARM, effectiveUnit: 40 }],
    mandiPricePerKg: 25,
    farmLocation: FARM,
  });
  assert.equal(split.maxAllowedKg, 0);
  assert.equal(split.candidates.length, 0);
  assert.equal(split.bestScenario, null);
  assert.equal(split.harvestCeilingRespected, true, 'no allocation means the ceiling is trivially respected');
  console.log('2-3. Committed stock is never counted as available surplus.');
}

/* ------------------------------------------------------------------ *
 * 4. Missing or invalid crop data
 * ------------------------------------------------------------------ */
function testMissingAndInvalidCropData() {
  const empty = normalizeCropRecord({});
  assert.equal(empty.harvestedKg, 0);
  assert.equal(empty.committedKg, 0);
  assert.equal(empty.effectiveAvailableKg, 0);
  assert.equal(empty.unitPricePerKg, 0);
  assert.equal(empty.estimatedProductionCost, null);
  assertFiniteDeep(empty, 'empty crop');

  const plan = evaluateSellingPaths({ crop: empty, buyerOffers: [], referenceDate: REF });
  assertFiniteDeep(plan, 'empty crop selling paths');

  // Non-numeric garbage must degrade to zero, not NaN.
  const garbage = normalizeCropRecord({
    cropName: 'Tomato',
    harvestedQuantity: 'lots',
    committedQuantity: 'some',
    availableQuantity: null,
    expectedSellingPrice: 'negotiable',
  });
  assert.equal(garbage.harvestedKg, 0);
  assert.equal(garbage.effectiveAvailableKg, 0);
  assert.equal(garbage.unitPricePerKg, 0);
  assertFiniteDeep(garbage, 'garbage crop');

  // Every analysis module must survive a garbage record.
  assertFiniteDeep(analyzeDemandRadar([garbage], []), 'demand radar garbage');
  assertFiniteDeep(analyzeSurplusRescue([garbage], [], REF), 'surplus garbage');
  assertFiniteDeep(analyzeHarvestClock([garbage], REF), 'harvest clock garbage');
  assertFiniteDeep(evaluateSpoilageRisk({ crop: garbage, referenceDate: REF }), 'spoilage garbage');
  assertFiniteDeep(adviseNegotiation({ crop: garbage, matchingBuyers: [] }), 'negotiation garbage');
  assertFiniteDeep(detectProfitLeaks({ crops: [garbage], buyerProfiles: [] }), 'leaks garbage');
  assertFiniteDeep(calculateImpactMeter({ crops: [garbage], enquiries: [] }), 'impact garbage');
  assertFiniteDeep(matchBuyersForCrops([garbage], [], {}), 'matching garbage');
  console.log('4. Missing and invalid crop data degrade to zero without NaN.');
}

/* ------------------------------------------------------------------ *
 * 5. Invalid and expired harvest dates
 * ------------------------------------------------------------------ */
function testInvalidAndExpiredDates() {
  // Unparseable date must not produce NaN or a negative age.
  const invalid = normalizeCropRecord(makeCrop({ harvestDate: 'not-a-date' }));
  const invalidPlan = evaluateSellingPaths({ crop: invalid, buyerOffers: [], referenceDate: REF });
  assert.equal(invalidPlan.ageDays, 0);
  assertFiniteDeep(invalidPlan, 'invalid date');

  // A future harvest date must not yield a negative age.
  const future = normalizeCropRecord(makeCrop({ harvestDate: '2030-01-01' }));
  const futurePlan = evaluateSellingPaths({ crop: future, buyerOffers: [], referenceDate: REF });
  assert.equal(futurePlan.ageDays, 0);
  assert.ok(futurePlan.spoilage.lossFraction >= 0);

  // An expired lot is capped, never unbounded.
  const expired = projectSpoilage({ cropName: 'Tomato', harvestDate: '2020-01-01', referenceDate: REF });
  assert.equal(expired.lossFraction, 0.55, 'spoilage loss is capped at the tier maximum');
  assert.ok(Number.isFinite(expired.lossFraction));

  const expiredPlan = evaluateSellingPaths({
    crop: normalizeCropRecord(makeCrop({ harvestDate: '2020-01-01' })),
    buyerOffers: [],
    referenceDate: REF,
  });
  assert.equal(expiredPlan.spoilage.lossFraction, 0.55);
  assert.ok(expiredPlan.sellableKg < expiredPlan.availableKg);
  assertFiniteDeep(expiredPlan, 'expired date');

  // Missing date behaves like age 0 rather than throwing.
  const missing = normalizeCropRecord(makeCrop({ harvestDate: undefined }));
  assert.equal(evaluateSellingPaths({ crop: missing, referenceDate: REF }).ageDays, 0);
  console.log('5. Invalid, future and expired harvest dates are safe and bounded.');
}

/* ------------------------------------------------------------------ *
 * 6. Zero and negative prices
 * ------------------------------------------------------------------ */
function testZeroAndNegativePrices() {
  // An unknown crop with a 0 asking price has no reference at all.
  const zeroPrice = normalizeCropRecord(
    makeCrop({ cropName: 'Dragonfruit', category: 'Fruits', expectedSellingPrice: 0 })
  );
  assert.equal(zeroPrice.unitPricePerKg, 0);
  const zeroPlan = evaluateSellingPaths({
    crop: zeroPrice,
    buyerOffers: [],
    farmerLocation: FARM,
    referenceDate: REF,
  });
  assert.equal(zeroPlan.paths.mandi.available, false, 'no price and no benchmark means no mandi path');
  assert.equal(zeroPlan.paths.mandi.grossRevenue, 0);
  assert.equal(zeroPlan.paths.mandi.pricePerKg, 0);
  assert.equal(zeroPlan.reference, null);
  assertFiniteDeep(zeroPlan, 'zero price');

  // A crop with a dated benchmark still gets a reference at a 0 asking price;
  // the benchmark is independent of what the farmer asks for.
  const knownZero = evaluateSellingPaths({
    crop: normalizeCropRecord(makeCrop({ expectedSellingPrice: 0 })),
    buyerOffers: [],
    farmerLocation: FARM,
    referenceDate: REF,
  });
  assert.equal(knownZero.paths.mandi.available, true);
  assert.equal(knownZero.paths.mandi.pricePerKg, 23, 'dated Nashik tomato benchmark');
  assert.equal(knownZero.isLive, false);

  const negativePrice = normalizeCropRecord(makeCrop({ expectedSellingPrice: -50 }));
  assert.equal(negativePrice.unitPricePerKg, 0, 'negative prices clamp to zero');

  const negativeOffer = evaluateSellingPaths({
    crop: normalizeCropRecord(makeCrop()),
    buyerOffers: [{ buyerName: 'Bad', offeredPricePerKg: -10, requiredQtyKg: 100, pickup: true, location: FARM }],
    farmerLocation: FARM,
    referenceDate: REF,
  });
  assert.equal(negativeOffer.paths.direct.available, false, 'a negative offer is not a usable path');

  const zeroOffer = evaluateSellingPaths({
    crop: normalizeCropRecord(makeCrop()),
    buyerOffers: [{ buyerName: 'Zero', offeredPricePerKg: 0, requiredQtyKg: 100, pickup: true, location: FARM }],
    farmerLocation: FARM,
    referenceDate: REF,
  });
  assert.equal(zeroOffer.paths.direct.available, false);
  console.log('6. Zero and negative prices are clamped and never create a sellable path.');
}

/* ------------------------------------------------------------------ *
 * 7. Very large quantities and prices
 * ------------------------------------------------------------------ */
function testVeryLargeValues() {
  assert.equal(multiplyInr(1e9, 1e5), 1e14, '1 billion kg at ₹100,000/kg is exact');

  const huge = normalizeCropRecord(
    makeCrop({ harvestedQuantity: 1e9, availableQuantity: 1e9, expectedSellingPrice: 1e5, estimatedProductionCost: 1e6 })
  );
  const plan = evaluateSellingPaths({
    crop: huge,
    buyerOffers: [{ buyerName: 'Huge', offeredPricePerKg: 1e5, requiredQtyKg: 1e9, pickup: true, location: FARM }],
    farmerLocation: FARM,
    referenceDate: REF,
  });
  assertFiniteDeep(plan, 'huge values');
  assert.ok(plan.paths.mandi.grossRevenue > 0);
  assert.ok(Number.isFinite(plan.paths.mandi.netProceeds));
  assert.ok(Number.isFinite(plan.savingsVsMandi));

  // Paise math must stay exact at scale: deductions + net === gross.
  const mandi = plan.paths.mandi;
  assert.equal(
    Math.round((mandi.grossRevenue - mandi.deductions - mandi.netRevenue) * 100),
    0,
    'large-value deductions must reconcile to the paise'
  );
  console.log('7. Very large quantities and prices stay exact and finite.');
}

/* ------------------------------------------------------------------ *
 * 8. No available buyers
 * ------------------------------------------------------------------ */
function testNoAvailableBuyers() {
  const plan = evaluateSellingPaths({
    crop: normalizeCropRecord(makeCrop({ cropName: 'Dragonfruit', category: 'Fruits', expectedSellingPrice: 120 })),
    buyerOffers: [],
    farmerLocation: FARM,
    referenceDate: REF,
  });
  assert.equal(plan.paths.direct.available, false);
  assert.equal(plan.paths.split.available, false);
  assert.equal(plan.bestPathId, 'mandi');
  assert.equal(plan.savingsVsMandi, 0);
  assert.equal(plan.reference, null, 'an unknown crop must not receive an invented benchmark');
  assert.equal(plan.recommendationCode, 'find_buyers_first');

  const matches = matchBuyersForCrops([makeCrop()], [], {});
  assert.equal(matches.matches.length, 0);
  assert.equal(matches.noteCode, 'no_registered_buyers');
  assertFiniteDeep(matches, 'no buyers');
  console.log('8. No available buyers yields an honest mandi-only recommendation.');
}

/* ------------------------------------------------------------------ *
 * 9. Buyer demand exceeding available stock
 * ------------------------------------------------------------------ */
function testBuyerDemandExceedingStock() {
  const crop = makeCrop({ harvestedQuantity: 200, availableQuantity: 200 });
  const bigBuyer = [
    { _id: 'b1', businessName: 'Mega Mart', businessLocation: 'Pune', interestedCrops: ['Tomato'], requiredQuantity: 5000 },
  ];
  const surplus = analyzeSurplusRescue([crop], bigBuyer, REF);
  assert.equal(surplus.items[0].potentialUnsoldKg, 0, 'demand above stock cannot create surplus');
  assert.equal(surplus.items[0].estimatedValueAtRisk, 0);
  assert.equal(surplus.items[0].matchingBuyersCount, 1);
  assert.equal(
    surplus.items[0].expectedDemandKg,
    2990,
    'buyer demand (5000 kg) and the 7-day benchmark (140 x 7 = 980 kg) average out'
  );

  const radar = analyzeDemandRadar([crop], bigBuyer);
  assert.equal(radar.items[0].trend, 'rising');
  assert.equal(radar.items[0].buyerInterestLevel, 'strong');

  const leaks = detectProfitLeaks({ crops: [crop], buyerProfiles: bigBuyer });
  assert.ok(
    !leaks.leaks.some((leak) => leak.code === 'leak_uncovered_excess'),
    'over-covered stock must not be reported as uncovered exposure'
  );
  console.log('9. Buyer demand exceeding stock never creates phantom surplus.');
}

/* ------------------------------------------------------------------ *
 * 10. Allocation exceeding stock limits
 * ------------------------------------------------------------------ */
function testAllocationRespectsStockLimits() {
  const offers = [
    { buyerName: 'A', price: 40, capacity: 1000, pickup: true, location: FARM, effectiveUnit: 40 },
    { buyerName: 'B', price: 38, capacity: 1000, pickup: true, location: FARM, effectiveUnit: 38 },
    { buyerName: 'C', price: 36, capacity: 1000, pickup: true, location: FARM, effectiveUnit: 36 },
  ];

  // Total buyer capacity (3000) far exceeds the stock (500) and the harvest ceiling (600 - 100 = 500).
  const res = optimizeSplitAllocation({
    availableKg: 500,
    harvestedKg: 600,
    committedKg: 100,
    sellableRatio: 1,
    offers,
    mandiPricePerKg: 25,
    farmLocation: FARM,
  });

  assert.equal(res.maxAllowedKg, 500);
  assert.equal(res.harvestCeilingRespected, true);
  assert.ok(res.candidates.length >= 3);
  for (const candidate of res.candidates) {
    const directKg = candidate.allocations.reduce((sum, a) => sum + a.takeKg, 0);
    assert.ok(directKg <= res.maxAllowedKg, 'direct allocation must never exceed stock');
    assert.equal(directKg + candidate.remainderMandiKg, res.maxAllowedKg, 'every kg is accounted for exactly once');
    for (const allocation of candidate.allocations) {
      const offer = offers.find((o) => o.buyerName === allocation.buyerName);
      assert.ok(allocation.takeKg <= offer.capacity, 'a buyer is never allocated beyond their capacity');
    }
  }
  assert.equal(res.bestScenario.allocations[0].takeKg, 500, 'greedy fills the highest-value buyer up to stock');
  assert.equal(res.bestScenario.allocations.length, 1, 'no second buyer once the stock is exhausted');
  assert.equal(res.bestScenario.remainderMandiKg, 0);

  // A stale availableKg larger than harvested-minus-committed must still be capped.
  const stale = optimizeSplitAllocation({
    availableKg: 9999,
    harvestedKg: 1000,
    committedKg: 300,
    sellableRatio: 1,
    offers,
    mandiPricePerKg: 25,
    farmLocation: FARM,
  });
  assert.equal(stale.maxAllowedKg, 700);
  assert.equal(stale.harvestCeilingRespected, true);
  console.log('10. Allocation never exceeds stock, harvest ceiling, or buyer capacity.');
}

/* ------------------------------------------------------------------ *
 * 11. Freight cost greater than the selling benefit
 * ------------------------------------------------------------------ */
function testFreightExceedingSellingBenefit() {
  // 20 kg delivered 165 km costs more in freight than the produce is worth.
  const crop = normalizeCropRecord(
    makeCrop({ harvestedQuantity: 20, availableQuantity: 20, expectedSellingPrice: 20 })
  );
  const plan = evaluateSellingPaths({
    crop,
    buyerOffers: [{ buyerName: 'Far', offeredPricePerKg: 21, requiredQtyKg: 20, pickup: false, location: PUNE }],
    farmerLocation: FARM,
    referenceDate: REF,
  });

  const direct = plan.paths.direct;
  assert.equal(direct.available, true);
  assert.ok(direct.transportCost > direct.grossRevenue, 'freight exceeds the gross sale value');
  assert.ok(direct.netRevenue < 0, 'the direct path is honestly shown as loss-making');
  assert.equal(plan.bestPathId, 'mandi', 'a loss-making delivery must not be recommended');
  assert.ok(plan.paths.mandi.netRevenue > direct.netRevenue);
  assertFiniteDeep(plan, 'freight above benefit');
  console.log('11. Freight above the selling benefit is detected and never recommended.');
}

/* ------------------------------------------------------------------ *
 * 12. Rounding and paise precision
 * ------------------------------------------------------------------ */
function testRoundingAndPaisePrecision() {
  assert.equal(addInr(0.1, 0.2), 0.3);
  assert.equal(roundInr(1.005), 1.01);
  assert.equal(subtractInr(100, 33.33, 33.33), 33.34);
  // The rate is normalised to whole paise before multiplying, so a sub-paise
  // rate of 33.335 becomes 33.34/kg and 3 kg is 100.02, not 100.005.
  assert.equal(multiplyInr(3, 33.335), 100.02);
  assert.equal(multiplyInr(3, 33.34), 100.02, 'a whole-paise rate is unaffected by the normalisation');

  // Every deduction line must reconcile to the paise.
  const plan = evaluateSellingPaths({
    crop: normalizeCropRecord(makeCrop({ harvestedQuantity: 3, availableQuantity: 3, expectedSellingPrice: 33.335 })),
    buyerOffers: [],
    farmerLocation: FARM,
    referenceDate: REF,
  });
  const mandi = plan.paths.mandi;
  assert.equal(Math.round((mandi.grossRevenue - mandi.deductions - mandi.netRevenue) * 100), 0);
  const lineSum = mandi.deductionLines.reduce((sum, line) => addInr(sum, line.amount), 0);
  assert.equal(lineSum, mandi.sellingExpenses + mandi.transportCost, 'deduction lines sum to the total deductions');

  // netProceeds must always equal netRevenue minus production cost.
  const withCost = evaluateSellingPaths({
    crop: normalizeCropRecord(makeCrop({ estimatedProductionCost: 11500 })),
    buyerOffers: [],
    farmerLocation: FARM,
    referenceDate: REF,
  });
  for (const path of Object.values(withCost.paths)) {
    assert.equal(path.netProceeds, subtractInr(path.netRevenue, path.productionCost));
    assert.ok(Number.isFinite(path.perKgRealization));
  }
  console.log('12. Paise rounding reconciles across deductions, lines and net proceeds.');
}

/* ------------------------------------------------------------------ *
 * 13. Different selling options produce different net proceeds
 * ------------------------------------------------------------------ */
function testSellingOptionsProduceDifferentNetProceeds() {
  const plan = evaluateSellingPaths({
    crop: normalizeCropRecord(makeCrop({ harvestedQuantity: 500, availableQuantity: 500, estimatedProductionCost: 9000 })),
    buyerOffers: [
      { buyerName: 'Pickup A', offeredPricePerKg: 30, requiredQtyKg: 200, pickup: true, location: FARM },
      { buyerName: 'Deliver B', offeredPricePerKg: 32, requiredQtyKg: 400, pickup: false, location: PUNE },
    ],
    farmerLocation: FARM,
    referenceDate: REF,
  });

  const mandi = plan.paths.mandi.netProceeds;
  const direct = plan.paths.direct.netProceeds;
  const split = plan.paths.split.netProceeds;
  assert.ok(mandi !== direct, 'mandi and direct must differ');
  assert.ok(mandi !== split, 'mandi and split must differ');
  assert.ok(plan.paths.split.available);

  // The winner is the highest net proceeds, not the highest gross revenue.
  const byNetProceeds = [plan.paths.mandi, plan.paths.direct, plan.paths.split]
    .filter((p) => p.available)
    .sort((a, b) => b.netProceeds - a.netProceeds)[0];
  assert.equal(plan.bestPathId, byNetProceeds.id);
  assert.equal(plan.bestNetProceeds, byNetProceeds.netProceeds);
  assert.equal(plan.savingsVsMandi, subtractInr(plan.bestNetProceeds, plan.paths.mandi.netProceeds));
  assert.equal(plan.recommendation.recommendedPath, byNetProceeds.id);

  const byGross = [plan.paths.mandi, plan.paths.direct, plan.paths.split]
    .filter((p) => p.available)
    .sort((a, b) => b.grossRevenue - a.grossRevenue)[0];
  assert.notEqual(plan.bestPathId, byGross.id, 'ranking must not follow gross revenue');
  console.log('13. Selling options differ and are ranked by net proceeds.');
}

/* ------------------------------------------------------------------ *
 * 14. Regression: freight quoted for the quantity actually sold
 * ------------------------------------------------------------------ */
function testFreightQuotedForDeliveredQuantity() {
  // A buyer who can take 3000 kg is only taking our 100 kg.
  const crop = normalizeCropRecord(makeCrop({ harvestedQuantity: 100, availableQuantity: 100 }));
  const plan = evaluateSellingPaths({
    crop,
    buyerOffers: [{ buyerName: 'Huge', offeredPricePerKg: 60, requiredQtyKg: 3000, pickup: false, location: PUNE }],
    farmerLocation: FARM,
    referenceDate: REF,
  });

  const oneTrip = estimateFreight({ from: FARM, to: PUNE, quantityKg: 100 });
  const twoTrips = estimateFreight({ from: FARM, to: PUNE, quantityKg: 3000 });
  assert.equal(oneTrip.trips, 1);
  assert.equal(twoTrips.trips, 2);
  assert.notEqual(oneTrip.totalCost, twoTrips.totalCost, 'the two bases must differ for this test to mean anything');

  assert.equal(plan.paths.direct.directQtyKg, 100);
  assert.equal(
    plan.paths.direct.transportCost,
    oneTrip.totalCost,
    'freight must be quoted for the 100 kg actually delivered, not the buyer capacity'
  );
  assert.notEqual(plan.paths.direct.transportCost, twoTrips.totalCost);
  assert.equal(plan.paths.direct.deliveryCostIfFarmerDelivers, oneTrip.totalCost);
  console.log('14. Regression: direct-path freight uses the delivered quantity.');
}

/* ------------------------------------------------------------------ *
 * 15. Regression: zero-stock lots must not report rising demand
 * ------------------------------------------------------------------ */
function testZeroStockDemandTrend() {
  const buyers = [
    { _id: 'b1', businessName: 'Shop', businessLocation: 'Pune', interestedCrops: ['Tomato'], requiredQuantity: 50 },
  ];
  const soldOut = makeCrop({ harvestedQuantity: 100, committedQuantity: 100, availableQuantity: 0 });
  const noStock = makeCrop({ harvestedQuantity: 0, committedQuantity: 0, availableQuantity: 0 });

  for (const [label, crop] of [['sold out', soldOut], ['no stock', noStock]]) {
    const item = analyzeDemandRadar([crop], buyers).items[0];
    assert.equal(item.availableQtyKg, 0);
    assert.notEqual(
      item.trendCode,
      'demand_buyer_volume_matches_stock',
      `${label}: demand cannot "match" a 0 kg stock`
    );
    assert.notEqual(item.trend, 'rising', `${label}: a lot with no stock must not report rising demand`);
    assert.ok(!item.reason.includes('matching your 0 kg'), `${label}: reason must not reference a 0 kg match`);
  }
  console.log('15. Regression: zero-stock lots no longer report rising demand.');
}

/* ------------------------------------------------------------------ *
 * 16. Regression: explicit 0% discount means 0%
 * ------------------------------------------------------------------ */
function testExplicitZeroDiscount() {
  const base = { availableQtyKg: 1000, askingPricePerKg: 25 };
  const pick = (res) => res.scenarios.find((s) => s.id === 'offer_discount').sellingPricePerKg;

  assert.equal(pick(simulateSellingScenarios({ ...base, discountPercent: 0 })), 25, '0% must not become 8%');
  assert.equal(pick(simulateSellingScenarios({ ...base, discountPercent: 8 })), 23);
  assert.equal(pick(simulateSellingScenarios({ ...base })), 23, 'a blank value keeps the documented default');
  assert.equal(pick(simulateSellingScenarios({ ...base, discountPercent: -20 })), 25, 'negative clamps to 0%');
  assert.equal(pick(simulateSellingScenarios({ ...base, discountPercent: 90 })), 10, 'above-range clamps to 60%');
  console.log('16. Regression: explicit 0% discount is honoured.');
}

/* ------------------------------------------------------------------ *
 * 17. Regression: recommendation ranks by net proceeds
 * ------------------------------------------------------------------ */
function testRecommendationRanksByNetProceeds() {
  // Higher net revenue but lower actual proceeds after production cost.
  const paths = {
    mandi: { id: 'mandi', available: true, grossRevenue: 1000, netRevenue: 900, netProceeds: 800 },
    direct: {
      id: 'direct',
      available: true,
      buyerName: 'Buyer B',
      grossRevenue: 1200,
      netRevenue: 1000,
      netProceeds: 100,
    },
    split: { id: 'split', available: false, grossRevenue: 0, netRevenue: 0, netProceeds: 0 },
  };

  const rec = recommendSellingStrategy({ cropName: 'Tomato', paths, offersCount: 2, ageDays: 1, shelfLifeDays: 5 });
  assert.equal(rec.recommendedPath, 'mandi', 'the path with the highest actual proceeds must win');
  assert.equal(rec.isGuaranteed, false);
  console.log('17. Regression: recommendation ranks on net proceeds after production cost.');
}

/* ------------------------------------------------------------------ *
 * 18. Regression: client wrapper shares the engine's availability clamp
 * ------------------------------------------------------------------ */
function testClientWrapperUsesSharedClamp() {
  const shared = normalizeCropRecord({
    harvestedQuantity: 500,
    committedQuantity: 300,
    availableQuantity: 400,
    expectedSellingPrice: 25,
  });
  const wrapper = calculateSurplusAnalysis({
    harvestedQty: 500,
    availableQty: 400,
    committedQty: 300,
    expectedDemand: 120,
    estimatedPricePerKg: 25,
  });
  assert.equal(wrapper.effectiveAvailable, shared.effectiveAvailableKg);
  assert.equal(wrapper.effectiveAvailable, 200);
  assert.equal(wrapper.potentialSurplus, 80);
  assert.equal(wrapper.valueAtRisk, 2000, '80 kg surplus at the 25/kg asking price');

  // Over-committed input must agree with the engine too.
  const overCommitted = calculateSurplusAnalysis({
    harvestedQty: 500,
    availableQty: 500,
    committedQty: 700,
    expectedDemand: 0,
    estimatedPricePerKg: 25,
  });
  assert.equal(overCommitted.effectiveAvailable, 0);
  assert.equal(overCommitted.potentialSurplus, 0);
  assert.equal(overCommitted.valueAtRisk, 0);
  assert.equal(overCommitted.riskLevel, 'low');
  console.log('18. Regression: the client wrapper shares the engine availability clamp.');
}

/* ------------------------------------------------------------------ *
 * 19. Logistics: capacity limits, pooling and no double counting
 * ------------------------------------------------------------------ */
function testLogisticsCapacityAndPooling() {
  const at = (qty) => estimateFreight({ from: FARM, to: PUNE, quantityKg: qty });
  const local = (qty) => estimateFreight({ from: FARM, to: FARM, quantityKg: qty });

  assert.equal(at(0).totalCost, 0, 'no load means no freight');
  assert.equal(at(-100).totalCost, 0, 'negative loads are not billable');
  assert.equal(at(NaN).totalCost, 0);
  assert.equal(at(1).trips, 1);
  assert.equal(at(1500).trips, 1, 'exactly at capacity is one trip');
  assert.equal(at(1501).trips, 2, 'one kilo over capacity is two trips');
  assert.equal(at(4500).trips, 3);
  assert.equal(at(1501).totalCost, multiplyInr(2, at(1501).perTripCost));

  // Every freight estimate must be labelled as a planning estimate, never a booking.
  assert.equal(at(100).isLive, false);
  assert.equal(at(100).sourceCode, 'planning_estimate');

  // Pooling two part-loads on the same corridor is cheaper than two separate trips.
  const pools = planTempoPool([
    { from: FARM, to: PUNE, quantityKg: 400 },
    { from: FARM, to: PUNE, quantityKg: 400 },
  ]);
  assert.equal(pools.length, 1);
  assert.equal(pools[0].quantityKg, 800);
  assert.equal(pools[0].trips, 1);
  assert.equal(pools[0].separateCost, addInr(at(400).totalCost, at(400).totalCost));
  assert.equal(pools[0].pooledCost, at(800).totalCost);
  assert.equal(pools[0].savedCost, subtractInr(pools[0].separateCost, pools[0].pooledCost));
  assert.ok(pools[0].savedCost > 0);

  // Freight is charged once per path: transportCost equals the sum of its own legs.
  const plan = evaluateSellingPaths({
    crop: normalizeCropRecord(makeCrop({ harvestedQuantity: 500, availableQuantity: 500 })),
    buyerOffers: [
      { buyerName: 'P1', offeredPricePerKg: 34, requiredQtyKg: 200, pickup: false, location: PUNE },
      { buyerName: 'P2', offeredPricePerKg: 33, requiredQtyKg: 200, pickup: false, location: PUNE },
    ],
    farmerLocation: FARM,
    referenceDate: REF,
  });
  const split = plan.paths.split;
  // Two 200 kg deliveries to Pune plus one 100 kg local haul for the mandi remainder.
  assert.equal(split.transportCost, addInr(at(200).totalCost, at(200).totalCost, local(100).totalCost));
  assert.equal(split.deductions, addInr(split.sellingExpenses, split.transportCost));
  console.log('19. Freight capacity, pooling and single-count transport verified.');
}

/* ------------------------------------------------------------------ *
 * 20. Empty and degenerate inputs across every module
 * ------------------------------------------------------------------ */
function testDegenerateInputsAcrossModules() {
  assertFiniteDeep(analyzeDemandRadar([], []), 'demand radar empty');
  assertFiniteDeep(analyzeSurplusRescue([], [], REF), 'surplus empty');
  assertFiniteDeep(analyzeHarvestClock([], REF), 'clock empty');
  assertFiniteDeep(detectProfitLeaks({ crops: [], buyerProfiles: [] }), 'leaks empty');
  assertFiniteDeep(calculateImpactMeter({ crops: [], enquiries: [] }), 'impact empty');
  assertFiniteDeep(matchBuyersForCrops([], [], {}), 'matching empty');
  assertFiniteDeep(simulateSellingScenarios({}), 'simulator empty');
  assertFiniteDeep(runWhatIfLab({}), 'what-if empty');
  assertFiniteDeep(adviseNegotiation({ crop: {}, matchingBuyers: [] }), 'negotiation empty');
  assertFiniteDeep(buildSellingPlan({ crops: [], buyerProfiles: [] }), 'selling plan empty');
  assertFiniteDeep(computeFarmPortfolioSummary([], []), 'portfolio empty');
  assertFiniteDeep(calculateSellingScenario({}), 'selling scenario empty');

  // Zero-quantity demand estimates must not divide by zero.
  const demand = calculateDemandEstimate({ availableQty: 0, baselineDailyDemand: 0, periodDays: 0, seasonalFactor: 0 });
  assert.equal(demand.estimatedDemand, 0);
  assert.equal(demand.potentialOversupply, 0);
  assert.equal(demand.recommendedSellQty, 0);
  assert.equal(demand.coveragePercent, 0);

  // Negative period / factor inputs are clamped, not multiplied through.
  const negative = calculateDemandEstimate({ availableQty: 100, baselineDailyDemand: 10, periodDays: -5, seasonalFactor: -2 });
  assert.equal(negative.estimatedDemand, 0);
  assert.equal(negative.potentialOversupply, 100);

  // A what-if lab on an empty lot must not invent revenue.
  const lab = runWhatIfLab({ availableQtyKg: 0, currentPricePerKg: 0 });
  assert.equal(lab.before.grossRevenue, 0);
  assert.equal(lab.after.grossRevenue, 0);
  assert.equal(lab.delta.netRevenueChange, 0);
  console.log('20. Degenerate inputs across every module stay finite and zero-safe.');
}

testZeroAvailableQuantity();
testCommittedStockNeverBecomesSurplus();
testMissingAndInvalidCropData();
testInvalidAndExpiredDates();
testZeroAndNegativePrices();
testVeryLargeValues();
testNoAvailableBuyers();
testBuyerDemandExceedingStock();
testAllocationRespectsStockLimits();
testFreightExceedingSellingBenefit();
testRoundingAndPaisePrecision();
testSellingOptionsProduceDifferentNetProceeds();
testFreightQuotedForDeliveredQuantity();
testZeroStockDemandTrend();
testExplicitZeroDiscount();
testRecommendationRanksByNetProceeds();
testClientWrapperUsesSharedClamp();
testLogisticsCapacityAndPooling();
testDegenerateInputsAcrossModules();

console.log('ALL PHASE B EDGE CASE TESTS PASSED.');

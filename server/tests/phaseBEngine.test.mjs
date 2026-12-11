import assert from 'node:assert/strict';

import {
  CURRENCY,
  addInr,
  subtractInr,
  multiplyInr,
  percentOfInr,
  perKgInr,
  roundInr,
  validateCropRecord,
  estimateRemainingShelfLife,
  evaluateSpoilageRisk,
  optimizeSplitAllocation,
  evaluateSellingPaths,
  recommendSellingStrategy,
  summarizeBuyerDemand,
  estimateFreight,
  analyzeDemandRadar,
  analyzeSurplusRescue,
  normalizeCropRecord,
} from '../../src/engine/index.js';

import {
  calculateSurplusAnalysis,
  calculateDemandEstimate,
  calculateSellingScenario,
  computeFarmPortfolioSummary,
} from '../../src/utils/calculations.js';

const REF_DATE = new Date('2026-12-12T09:00:00+05:30');

function testInrRoundingAccuracy() {
  assert.equal(CURRENCY, 'INR');
  assert.equal(addInr(0.1, 0.2), 0.3);
  assert.equal(roundInr(1.005), 1.01);
  assert.equal(subtractInr(100, 33.33, 33.33), 33.34);
  assert.equal(multiplyInr(12.5, 19.99), 249.88);
  assert.equal(percentOfInr(1001, 6), 60.06);
  assert.equal(perKgInr(100, 3), 33.33);
  assert.equal(perKgInr(100, 0), 0);
  console.log('1. INR paise rounding accuracy tests passed.');
}

function testCropCatalogValidation() {
  const valid = validateCropRecord({
    cropName: 'Tomato',
    unit: 'quintal',
    harvestedQuantity: 20,
    availableQuantity: 15,
    committedQuantity: 5,
    expectedSellingPrice: 2400,
    estimatedProductionCost: 18000,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.errors.length, 0);

  const invalid = validateCropRecord({
    cropName: '',
    unit: 'bushel',
    harvestedQuantity: 100,
    availableQuantity: 80,
    committedQuantity: 30,
    expectedSellingPrice: -10,
    estimatedProductionCost: -5,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.some((e) => e.code === 'crop_name_required'));
  assert.ok(invalid.errors.some((e) => e.code === 'unsupported_unit'));
  assert.ok(invalid.errors.some((e) => e.code === 'available_plus_committed_exceeds_harvested'));
  assert.ok(invalid.errors.some((e) => e.code === 'invalid_price'));
  assert.ok(invalid.errors.some((e) => e.code === 'invalid_production_cost'));
  console.log('2. Crop catalog validation tests passed.');
}

function testShelfLifeBoundaries() {
  // Tomato ambient typicalShelfLifeDays = 5, optimumSellDays = 2
  const day0 = estimateRemainingShelfLife({ cropName: 'Tomato', ageDays: 0 });
  assert.equal(day0.estimatedRemainingDays, 5);
  assert.equal(day0.approachingSpoilage, false);
  assert.equal(day0.pastExpectedWindow, false);
  assert.equal(day0.isMeasuredQuality, false);

  const atOptimum = estimateRemainingShelfLife({ cropName: 'Tomato', ageDays: 2 });
  assert.equal(atOptimum.estimatedRemainingDays, 3);
  assert.equal(atOptimum.approachingSpoilage, true);

  const atBoundary = estimateRemainingShelfLife({ cropName: 'Tomato', ageDays: 5 });
  assert.equal(atBoundary.estimatedRemainingDays, 0);
  assert.equal(atBoundary.pastExpectedWindow, true);
  assert.equal(atBoundary.statusCode, 'past_typical_window');

  const pastBoundary = estimateRemainingShelfLife({ cropName: 'Tomato', ageDays: 10 });
  assert.equal(pastBoundary.estimatedRemainingDays, 0);

  const coldStorage = estimateRemainingShelfLife({ cropName: 'Tomato', ageDays: 4, storage: 'cold' });
  const ambientStorage = estimateRemainingShelfLife({ cropName: 'Tomato', ageDays: 4, storage: 'ambient' });
  assert.ok(coldStorage.estimatedRemainingDays > ambientStorage.estimatedRemainingDays);
  console.log('3. Shelf-life boundary tests passed.');
}

function testThreePathPnlAndNegativeProfit() {
  const highCostCrop = normalizeCropRecord({
    _id: 'neg-1',
    cropName: 'Tomato',
    category: 'Vegetables',
    harvestDate: '2026-12-10', // 2 days old -> 0 spoilage beyond 1d grace? dailyLossRate=0.06*(2-1)=6%
    harvestedQuantity: 200,
    committedQuantity: 0,
    availableQuantity: 200,
    unit: 'kg',
    expectedSellingPrice: 20,
    estimatedProductionCost: 15000, // deliberately exceeds gross revenue -> negative profit!
  });

  const offers = [
    { buyerName: 'Buyer A', offeredPricePerKg: 25, requiredQtyKg: 120, pickup: true, location: 'Nashik, Maharashtra' },
    { buyerName: 'Buyer B', offeredPricePerKg: 23, requiredQtyKg: 100, pickup: false, location: 'Pune, Maharashtra' },
  ];

  const pnl = evaluateSellingPaths({
    crop: highCostCrop,
    buyerOffers: offers,
    farmerLocation: 'Nashik, Maharashtra',
    referenceDate: REF_DATE,
  });

  for (const pathKey of ['mandi', 'direct', 'split']) {
    const p = pnl.paths[pathKey];
    assert.ok('grossRevenue' in p);
    assert.ok('productionCost' in p);
    assert.ok('transportCost' in p);
    assert.ok('sellingExpenses' in p);
    assert.ok('netProceeds' in p);
    assert.ok('perKgRealization' in p);
    assert.ok('differenceVsMandi' in p);
    assert.equal(p.productionCost, 15000);
    assert.equal(p.netProceeds, subtractInr(p.netRevenue, p.productionCost));
    assert.ok(p.netProceeds < 0, `${pathKey} must accurately reflect negative net proceeds`);
  }

  assert.equal(pnl.isGuaranteed, false);
  assert.ok(pnl.recommendation);
  assert.equal(pnl.recommendation.isGuaranteed, false);
  assert.ok(pnl.recommendation.reasons.length > 0);
  assert.ok(pnl.recommendation.assumptions.length > 0);
  console.log('4. Three-path P&L and negative profit tests passed.');
}

function testSplitOptimizerAndHarvestCeiling() {
  const res = optimizeSplitAllocation({
    availableKg: 900, // stale higher number than harvested - committed (1000 - 300 = 700)
    harvestedKg: 1000,
    committedKg: 300,
    sellableRatio: 1,
    offers: [
      { buyerName: 'Premium Shop', price: 32, capacity: 400, pickup: true, location: 'Nashik', deliveryCost: 0, effectiveUnit: 30.8 },
      { buyerName: 'Retail Mart', price: 29, capacity: 500, pickup: true, location: 'Nashik', deliveryCost: 0, effectiveUnit: 27.8 },
    ],
    mandiPricePerKg: 23,
    commissionPercent: 6,
    packagingCostPerKg: 1.2,
    productionCost: 5000,
    farmLocation: 'Nashik, Maharashtra',
  });

  assert.equal(res.harvestCeilingRespected, true);
  assert.equal(res.maxAllowedKg, 700, 'Must strictly cap allocation at harvested minus committed');
  assert.ok(res.candidatesEvaluated >= 3, 'Must compare multiple candidate allocation strategies');
  for (const cand of res.candidates) {
    const allocatedDirect = cand.allocations.reduce((s, a) => s + a.takeKg, 0);
    assert.equal(allocatedDirect + cand.remainderMandiKg, 700);
    assert.ok(allocatedDirect <= 700);
  }
  assert.equal(res.bestScenario.strategyId, 'greedy_best_unit');
  assert.equal(res.bestScenario.allocations[0].takeKg, 400);
  assert.equal(res.bestScenario.allocations[1].takeKg, 300);
  assert.equal(res.bestScenario.remainderMandiKg, 0);
  console.log('5. Split optimizer and harvest ceiling tests passed.');
}

function testSpoilageAndZeroInvalidInputs() {
  const zeroSpoilage = evaluateSpoilageRisk({
    crop: { cropName: 'Tomato', availableQuantity: 0, harvestedQuantity: 0, expectedSellingPrice: 0 },
    expectedDemandKg: 0,
    referenceDate: REF_DATE,
  });
  assert.equal(zeroSpoilage.availableKg, 0);
  assert.equal(zeroSpoilage.estimatedUnsoldKg, 0);
  assert.equal(zeroSpoilage.valueAtRiskInr, 0);
  assert.equal(zeroSpoilage.urgencyScore, 0);

  const emptyPaths = evaluateSellingPaths({
    crop: { cropName: '', availableQuantity: -50, harvestedQuantity: -10, expectedSellingPrice: NaN },
    buyerOffers: [],
    referenceDate: REF_DATE,
  });
  assert.equal(emptyPaths.availableKg, 0);
  assert.equal(emptyPaths.paths.mandi.grossRevenue, 0);
  assert.equal(emptyPaths.paths.mandi.available, false);

  const freightMultiTrip = estimateFreight({
    from: 'Nashik, Maharashtra',
    to: 'Pune, Maharashtra',
    quantityKg: 1600, // > 1500 kg capacity -> 2 trips
  });
  assert.equal(freightMultiTrip.trips, 2);
  assert.equal(freightMultiTrip.totalCost, multiplyInr(2, freightMultiTrip.perTripCost));

  const rec = recommendSellingStrategy({
    cropName: 'Tomato',
    paths: emptyPaths.paths,
    offersCount: 0,
    ageDays: 6,
    shelfLifeDays: 5,
    assumptions: ['Demo test assumption'],
  });
  assert.equal(rec.recommendationCode, 'sell_immediately');
  assert.equal(rec.isGuaranteed, false);
  console.log('6. Spoilage urgency, cost scaling, and zero/invalid input tests passed.');
}

function testClientWrapperParityAndDemand() {
  // Verify client wrapper (src/utils/calculations.js) matches shared engine (src/engine/)
  const surplus = calculateSurplusAnalysis({
    harvestedQty: 500,
    availableQty: 400,
    committedQty: 300,
    expectedDemand: 120,
    estimatedPricePerKg: 25.5,
  });
  assert.equal(surplus.effectiveAvailable, 200);
  assert.equal(surplus.potentialSurplus, 80);
  assert.equal(surplus.valueAtRisk, 2040);

  const dem = calculateDemandEstimate({
    availableQty: 500,
    baselineDailyDemand: 60,
    periodDays: 7,
    seasonalFactor: 1,
  });
  assert.equal(dem.estimatedDemand, 420);
  assert.equal(dem.potentialOversupply, 80);

  const negSim = calculateSellingScenario({
    quantityToSell: 100,
    sellingPrice: 10,
    productionCost: 1500,
    transportCost: 200,
  });
  assert.equal(negSim.netProfit, -700);

  const summary = computeFarmPortfolioSummary(
    [
      {
        id: 'c-wrap',
        cropName: 'Tomato',
        category: 'Vegetables',
        harvestDate: '2026-12-06',
        harvestedQtyKg: 1000,
        committedQtyKg: 100,
        availableQtyKg: 900,
        sellingPricePerKg: 24,
      },
    ],
    []
  );
  assert.equal(summary.totalAvailableKg, 900);

  const buyerSummary = summarizeBuyerDemand(
    [
      { _id: '1', businessName: 'Shop A', businessType: 'Grocery Shop', businessLocation: 'Nashik', interestedCrops: ['Tomato'], requiredQuantity: 400 },
      { _id: '2', businessName: 'Shop B', businessType: 'Wholesale Buyer', businessLocation: 'Pune', interestedCrops: ['Onion'], requiredQuantity: 900 },
    ],
    'Tomato'
  );
  assert.equal(buyerSummary.matchingBuyerCount, 1);
  assert.equal(buyerSummary.totalRequiredQtyKg, 400);

  const radarEmpty = analyzeDemandRadar([], []);
  assert.equal(radarEmpty.items.length, 0);
  const surplusEmpty = analyzeSurplusRescue([], []);
  assert.equal(surplusEmpty.items.length, 0);

  console.log('7. Client calculation wrapper parity & buyer demand summary passed.');
}

testInrRoundingAccuracy();
testCropCatalogValidation();
testShelfLifeBoundaries();
testThreePathPnlAndNegativeProfit();
testSplitOptimizerAndHarvestCeiling();
testSpoilageAndZeroInvalidInputs();
testClientWrapperParityAndDemand();

console.log('ALL PHASE B SHARED ENGINE VERIFICATION TESTS PASSED.');

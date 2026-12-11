import assert from 'node:assert/strict';

import {
  toKg,
  pricePerKg,
  normalizeCropRecord,
  findCropBenchmark,
  getShelfLife,
  CROP_CATALOG,
  SNAPSHOT_META,
  MARKET_SNAPSHOT,
  findMarketSnapshot,
  getSnapshotOffers,
  projectSpoilage,
  evaluateSellingPaths,
  buildSellingPlan,
  planTempoPool,
  buildIntelligenceOverview,
  analyzeSurplusRescue,
  fromClientBuyer,
} from '../../src/engine/index.js';
import { INITIAL_DEMO_CROPS } from '../../src/data/demoCrops.js';
import { DEMO_BUYERS } from '../../src/data/demoBuyers.js';
import { INITIAL_DEMO_ENQUIRIES } from '../../src/data/demoEnquiries.js';
import { DEMO_FARMER_PROFILE } from '../../src/data/demoUsers.js';

const REFERENCE = new Date('2026-12-12T09:00:00+05:30');

function approx(actual, expected, tolerance = 1.01) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

function testUnitsAndNormalization() {
  assert.equal(toKg(2, 'quintal'), 200);
  assert.equal(toKg(1.5, 'tonne'), 1500);
  assert.equal(pricePerKg(2400, 'quintal'), 24);
  assert.equal(pricePerKg(24000, 'tonne'), 24);

  const crop = normalizeCropRecord({
    _id: 'c1',
    cropName: 'Tomato',
    harvestedQuantity: 500,
    committedQuantity: 300,
    availableQuantity: 400,
    unit: 'kg',
    expectedSellingPrice: 20,
    estimatedProductionCost: 0,
  });
  assert.equal(crop.harvestedKg, 500);
  assert.equal(crop.committedKg, 300);
  assert.equal(crop.effectiveAvailableKg, 200, 'available must clamp to harvested minus committed');
  assert.equal(crop.unitPricePerKg, 20);
  assert.equal(crop.estimatedProductionCost, null, 'zero production cost is treated as unknown');
  console.log('1. Units and crop normalization passed.');
}

function testCatalogAndSnapshotHonesty() {
  assert.equal(SNAPSHOT_META.isLive, false);
  assert.equal(MARKET_SNAPSHOT.isLive, false);
  assert.ok(CROP_CATALOG.length >= 7);
  for (const entry of CROP_CATALOG) {
    assert.ok(entry.shelfLifeDays > 0, `${entry.crop} needs a shelf life`);
    assert.ok(entry.optimumSellDays > 0, `${entry.crop} needs an optimum selling window`);
    assert.equal(entry.isLive, false);
    assert.match(entry.source, /Not Live|Demo/i);
  }
  for (const record of MARKET_SNAPSHOT.records) {
    assert.equal(record.isLive, false);
    assert.ok(record.asOf, 'every snapshot record needs an as-of date');
  }
  assert.equal(findMarketSnapshot('Tomato', 'Nashik, Maharashtra').indicativePricePerKg, 23);
  assert.equal(findCropBenchmark('Tomato').indicativePricePerKg, 25);
  assert.equal(findCropBenchmark('Dragonfruit'), null);
  assert.equal(getShelfLife('Dragonfruit', 'Fruits').tier, 'medium');
  console.log('2. Catalog, snapshot dates and demo labelling passed.');
}

function testSpoilageProjection() {
  const now = projectSpoilage({ cropName: 'Tomato', ageDays: 2 });
  const later = projectSpoilage({ cropName: 'Tomato', ageDays: 2, horizonDays: 3 });
  assert.ok(later.lossFraction >= now.lossFraction, 'loss cannot decrease with time');
  assert.ok(later.lossFraction <= 0.55, 'loss is capped');
  assert.equal(later.lossPercent, Math.round(later.lossFraction * 100));

  const cold = projectSpoilage({ cropName: 'Tomato', ageDays: 4, storage: 'cold' });
  const ambient = projectSpoilage({ cropName: 'Tomato', ageDays: 4, storage: 'ambient' });
  assert.ok(cold.lossFraction < ambient.lossFraction, 'cold storage reduces estimated loss');

  const onion = projectSpoilage({ cropName: 'Onion', ageDays: 4 });
  assert.ok(onion.lossFraction <= 0.05, 'low-perishability crop loses less in 4 days');
  console.log('3. Spoilage projection passed.');
}

function testThreePathMoneyMath() {
  const tomato = {
    _id: 'crop-1',
    cropName: 'Tomato',
    category: 'Vegetables',
    location: 'Nashik, Maharashtra',
    harvestDate: '2026-12-06',
    harvestedQuantity: 1400,
    committedQuantity: 350,
    availableQuantity: 1050,
    unit: 'kg',
    expectedSellingPrice: 24,
    estimatedProductionCost: 11500,
    availabilityStatus: 'Surplus Risk',
  };

  const normalized = normalizeCropRecord(tomato);
  const offers = getSnapshotOffers('Tomato', 'Nashik, Maharashtra');
  assert.ok(offers.length >= 2);

  const plan = evaluateSellingPaths({
    crop: normalized,
    buyerOffers: offers,
    farmerLocation: 'Nashik, Maharashtra',
    referenceDate: REFERENCE,
  });

  assert.equal(plan.ageDays, 6);
  assert.equal(plan.availableKg, 1050);
  assert.equal(plan.sellableKg, 735, '30% estimated loss at 6 days for high-perishability tomato');
  assert.equal(plan.spoilage.lossPercent, 30);

  // Mandi: 735 kg x ₹23 benchmark, 6% commission, ₹480 local haul.
  approx(plan.paths.mandi.grossRevenue, 16905);
  approx(plan.paths.mandi.deductions, 1494.3);
  approx(plan.paths.mandi.netRevenue, 15410.7);

  // Split: 600 kg at ₹25 + 450 kg at ₹24, 1.2/kg packaging.
  assert.equal(plan.bestPathId, 'split');
  assert.deepEqual(
    plan.paths.split.allocations.map((a) => [a.buyerName, a.takeKg]),
    [
      ['Annapurna Fresh Mart (Demo)', 600],
      ['Deccan Agro Wholesale (Demo)', 450],
    ]
  );
  approx(plan.paths.split.grossRevenue, 18060);
  approx(plan.paths.split.deductions, 882);
  approx(plan.paths.split.netRevenue, 17178);
  approx(plan.savingsVsMandi, 1767.3);

  // The split allocations can never exceed recorded stock.
  const allocated = plan.paths.split.allocations.reduce((sum, a) => sum + a.takeKg, 0);
  assert.ok(allocated <= plan.availableKg);

  // Direct path includes the mandi remainder and must also beat mandi alone.
  assert.equal(plan.paths.direct.available, true);
  assert.ok(plan.paths.direct.netRevenue > plan.paths.mandi.netRevenue);
  assert.equal(plan.paths.direct.buyerPickup, true);
  console.log('4. Three-path money math and split optimiser passed.');
}

function testNoOfferHonesty() {
  const dragonfruit = normalizeCropRecord({
    _id: 'c9',
    cropName: 'Dragonfruit',
    category: 'Fruits',
    harvestDate: '2026-12-11',
    harvestedQuantity: 200,
    committedQuantity: 0,
    availableQuantity: 200,
    expectedSellingPrice: 120,
  });

  const plan = evaluateSellingPaths({
    crop: dragonfruit,
    buyerOffers: [],
    farmerLocation: 'Nashik, Maharashtra',
    referenceDate: REFERENCE,
  });

  assert.equal(plan.paths.direct.available, false);
  assert.equal(plan.paths.split.available, false);
  assert.equal(plan.bestPathId, 'mandi');
  assert.equal(plan.savingsVsMandi, 0);
  assert.equal(plan.recommendationCode, 'find_buyers_first');
  assert.equal(plan.reference, null, 'unknown crop must not receive an invented benchmark');
  console.log('5. No-offer honesty passed.');
}

function testTempoPooling() {
  const pools = planTempoPool([
    { from: 'Nashik, Maharashtra', to: 'Pune, Maharashtra', quantityKg: 400 },
    { from: 'Nashik, Maharashtra', to: 'Pune, Maharashtra', quantityKg: 400 },
  ]);
  assert.equal(pools.length, 1);
  assert.equal(pools[0].quantityKg, 800);
  assert.equal(pools[0].trips, 1);
  assert.ok(pools[0].savedCost > 0, 'pooling two part-loads should save money');
  console.log('6. Tempo pooling estimate passed.');
}

function testDemoOverviewParity() {
  const farmerCrops = INITIAL_DEMO_CROPS.filter((c) => c.farmerId === 'farmer-demo-01');
  const overview = buildIntelligenceOverview({
    farmerCrops,
    buyers: DEMO_BUYERS,
    enquiries: INITIAL_DEMO_ENQUIRIES,
    farmerProfile: DEMO_FARMER_PROFILE,
    referenceDate: REFERENCE,
  });

  assert.equal(overview.meta.mode, 'demo');
  assert.equal(overview.meta.isLive, false);
  assert.equal(overview.surplusRescue.items.length, 3);
  assert.equal(overview.impactMeter.estimatedOpportunityMetrics.produceRemainingKg, 2690);
  assert.equal(overview.sellingPlan.items.length, 3);
  assert.ok(overview.sellingPlan.summary.totalSavingsVsMandi > 0);

  // Demo mode must equal a direct engine call with the same inputs.
  const adaptedCrops = farmerCrops.map((c) => ({
    _id: c.id,
    cropName: c.cropName,
    category: c.category,
    harvestDate: c.harvestDate,
    harvestedQuantity: c.harvestedQtyKg,
    committedQuantity: c.committedQtyKg,
    availableQuantity: c.availableQtyKg,
    expectedSellingPrice: c.sellingPricePerKg,
    estimatedProductionCost: c.estimatedProductionCost,
    availabilityStatus: c.status,
  }));
  const direct = analyzeSurplusRescue(adaptedCrops, DEMO_BUYERS.map(fromClientBuyer), REFERENCE);
  assert.deepEqual(overview.surplusRescue.summary, direct.summary);

  // Every generated risk and action carries a machine code for translation.
  for (const item of overview.surplusRescue.items) {
    assert.ok(item.riskCode);
    assert.ok(Array.isArray(item.reasonCodes));
    assert.ok(Array.isArray(item.actionCodes));
  }
  console.log('7. Demo/live engine parity and message codes passed.');
}

function testSellingPlanFromPortfolio() {
  const adapted = INITIAL_DEMO_CROPS.filter((c) => c.farmerId === 'farmer-demo-01').map((c) =>
    normalizeCropRecord({
      _id: c.id,
      cropName: c.cropName,
      category: c.category,
      location: c.location,
      harvestDate: c.harvestDate,
      harvestedQuantity: c.harvestedQtyKg,
      committedQuantity: c.committedQtyKg,
      availableQuantity: c.availableQtyKg,
      expectedSellingPrice: c.sellingPricePerKg,
      estimatedProductionCost: c.estimatedProductionCost,
      availabilityStatus: c.status,
    })
  );
  const plan = buildSellingPlan({
    crops: adapted,
    buyerProfiles: DEMO_BUYERS,
    farmerLocation: 'Nashik, Maharashtra',
    referenceDate: REFERENCE,
  });
  assert.equal(plan.isLive, false);
  assert.ok(plan.items.every((item) => item.savingsVsMandi >= 0));
  assert.equal(
    plan.summary.totalSavingsVsMandi,
    Math.round(plan.items.reduce((sum, item) => sum + item.savingsVsMandi, 0) * 100) / 100
  );
  console.log('8. Portfolio selling plan passed.');
}

testUnitsAndNormalization();
testCatalogAndSnapshotHonesty();
testSpoilageProjection();
testThreePathMoneyMath();
testNoOfferHonesty();
testTempoPooling();
testDemoOverviewParity();
testSellingPlanFromPortfolio();

console.log('ALL SHARED ENGINE TESTS PASSED.');

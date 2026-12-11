import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../server.js';

import { analyzeDemandRadar } from '../services/intelligence/demandRadarService.js';
import { analyzeSurplusRescue } from '../services/intelligence/surplusRescueService.js';
import { simulateSellingScenarios, runWhatIfLab } from '../services/intelligence/priceSimulatorService.js';
import { matchBuyersForCrops } from '../services/intelligence/buyerMatchingService.js';
import { analyzeHarvestClock } from '../services/intelligence/harvestClockService.js';
import { adviseNegotiation } from '../services/intelligence/negotiationCoachService.js';
import { detectProfitLeaks } from '../services/intelligence/profitLeakService.js';
import { calculateImpactMeter } from '../services/intelligence/impactMeterService.js';
import { askBachatCopilot } from '../services/intelligence/copilotService.js';

process.env.JWT_SECRET = 'test-jwt-secret-key-for-phase3-tests';
process.env.NODE_ENV = 'test';
delete process.env.AI_API_KEY;

async function runUnitTests() {
  console.log('--- Phase 3 Unit Tests ---');

  const sampleBuyers = [
    {
      _id: 'b1',
      userId: 'bu1',
      businessName: 'Nashik Fresh Mart',
      businessType: 'Grocery Shop',
      businessLocation: 'Nashik, Maharashtra',
      interestedCrops: ['Onion', 'Tomato'],
      requiredQuantity: 900,
      email: 'secret@example.com',
      mobile: '9999999999',
    },
    {
      _id: 'b2',
      userId: 'bu2',
      businessName: 'Pune Bulk Traders',
      businessType: 'Wholesale Buyer',
      businessLocation: 'Pune, Maharashtra',
      interestedCrops: ['Onion'],
      requiredQuantity: 1500,
    },
  ];

  const sampleCrops = [
    {
      _id: 'c1',
      cropName: 'Tomato',
      category: 'Vegetables',
      harvestDate: new Date(Date.now() - 5 * 86400000),
      harvestedQuantity: 2000,
      committedQuantity: 400,
      availableQuantity: 1600,
      unit: 'kg',
      expectedSellingPrice: 24,
      availabilityStatus: 'Surplus Risk',
    },
    {
      _id: 'c2',
      cropName: 'Onion',
      category: 'Vegetables',
      harvestDate: new Date(Date.now() - 2 * 86400000),
      harvestedQuantity: 1500,
      committedQuantity: 300,
      availableQuantity: 1200,
      unit: 'kg',
      expectedSellingPrice: 30,
      estimatedProductionCost: 22500,
      availabilityStatus: 'Available',
    },
    {
      _id: 'c3',
      cropName: 'Dragonfruit',
      category: 'Fruits',
      harvestDate: new Date(),
      harvestedQuantity: 200,
      committedQuantity: 0,
      availableQuantity: 200,
      unit: 'kg',
      expectedSellingPrice: 120,
      availabilityStatus: 'Available',
    },
  ];

  // 1. Demand Radar
  const radar = analyzeDemandRadar(sampleCrops, sampleBuyers);
  assert.equal(radar.items.length, 3);
  const onionRadar = radar.items.find((i) => i.cropName === 'Onion');
  const unknownRadar = radar.items.find((i) => i.cropName === 'Dragonfruit');
  assert.equal(onionRadar.trend, 'rising');
  assert.equal(onionRadar.buyerInterestLevel, 'strong');
  assert.ok(onionRadar.confidencePercent > 0 && onionRadar.confidencePercent <= 85);
  assert.equal(unknownRadar.confidencePercent, null, 'Unknown crop without buyer/benchmark must return null confidence');
  console.log('1. Demand Radar unit tests passed.');

  // 2. Surplus Rescue (including no double-counting of committed quantity)
  const surplus = analyzeSurplusRescue(sampleCrops, sampleBuyers);
  const tomatoSurplus = surplus.items.find((i) => i.cropName === 'Tomato');
  assert.equal(tomatoSurplus.committedQtyKg, 400);
  assert.equal(tomatoSurplus.availableQtyKg, 1600);
  assert.equal(tomatoSurplus.riskLevel, 'High Risk');
  assert.ok(tomatoSurplus.recommendedActions.length > 0);
  // Test capped effectiveAvailable when raw available exceeds (harvested - committed)
  const doubleCountCheck = analyzeSurplusRescue(
    [
      {
        _id: 'dc',
        cropName: 'Tomato',
        harvestedQuantity: 500,
        committedQuantity: 300,
        availableQuantity: 400, // stale higher value should be clamped to 200
        expectedSellingPrice: 20,
      },
    ],
    []
  );
  assert.equal(doubleCountCheck.items[0].availableQtyKg, 200);
  console.log('2. Surplus Rescue unit tests passed.');

  // 3. Smart Price Simulator & What-If Lab
  const sim = simulateSellingScenarios({
    cropName: 'Tomato',
    availableQtyKg: 1000,
    askingPricePerKg: 24,
    wait3DayPricePerKg: 27,
    wait5DayPricePerKg: 28,
    discountPercent: 10,
    productionCost: 10000,
    transportCost: 1200,
    additionalHoldingCost: 500,
    estimatedUnsoldKg: 200,
  });
  assert.equal(sim.scenarios.length, 4);
  const sellNow = sim.scenarios.find((s) => s.id === 'sell_now');
  assert.equal(sellNow.soldQtyKg, 800);
  assert.equal(sellNow.expectedGrossRevenue, 19200);
  assert.equal(sellNow.estimatedNetRevenue, 8000);

  const lab = runWhatIfLab({
    cropName: 'Tomato',
    availableQtyKg: 1000,
    currentPricePerKg: 24,
    baselineSellSharePercent: 70,
    priceChangePercent: -5,
    sellSharePercent: 85,
    bulkDiscountPercent: 0,
    splitLotsCount: 4,
    additionalBuyersContacted: 2,
  });
  assert.equal(lab.lotSizePerSplitKg, 250);
  assert.ok(lab.after.unsoldQtyKg < lab.before.unsoldQtyKg);
  console.log('3. Smart Price Simulator & What-If Lab unit tests passed.');

  // 4. Buyer Matching & Privacy
  const matching = matchBuyersForCrops(sampleCrops, sampleBuyers, {
    farmLocation: 'Nashik, Maharashtra',
  });
  assert.ok(matching.matches.length >= 2);
  const topOnionMatch = matching.matches.find(
    (m) => m.cropName === 'Onion' && m.businessName === 'Nashik Fresh Mart'
  );
  assert.ok(topOnionMatch.matchPercentage >= 80);
  assert.equal(topOnionMatch.email, undefined);
  assert.equal(topOnionMatch.mobile, undefined);
  console.log('4. Buyer Matching & PII exclusion unit tests passed.');

  // 5. Harvest Survival Clock
  const clock = analyzeHarvestClock(sampleCrops);
  assert.equal(clock.topPriorityCrop.cropName, 'Tomato');
  assert.equal(clock.topPriorityCrop.priorityLevel, 'High Priority');
  console.log('5. Harvest Survival Clock unit tests passed.');

  // 6. Negotiation Coach (never invent missing production costs)
  const coachMissingCost = adviseNegotiation({
    crop: sampleCrops[0],
    matchingBuyers: sampleBuyers,
    recordedProductionCost: null,
  });
  assert.equal(coachMissingCost.costBasisAvailable, false);
  assert.equal(coachMissingCost.minimumProfitablePricePerKg, null);

  const coachWithCost = adviseNegotiation({
    crop: sampleCrops[1], // harvested 1500, recorded cost 22500 -> floor 15/kg
    matchingBuyers: sampleBuyers,
  });
  assert.equal(coachWithCost.costBasisAvailable, true);
  assert.equal(coachWithCost.minimumProfitablePricePerKg, 15);
  console.log('6. Negotiation Coach honesty & cost floor unit tests passed.');

  // 7. Profit Leak Detector & Impact Meter
  const leaks = detectProfitLeaks({
    crops: sampleCrops,
    buyerProfiles: sampleBuyers,
    holdingCostPerDay: 250,
    holdingDaysAssumed: 3,
  });
  assert.ok(leaks.leaks.some((l) => l.cropName === 'Dragonfruit'));
  assert.ok(leaks.leaks.some((l) => l.id === 'leak-holding-cost' && l.estimatedFinancialImpact === 750));

  const impactNoCompleted = calculateImpactMeter({
    crops: sampleCrops,
    enquiries: [],
    surplusItems: surplus.items,
  });
  assert.equal(impactNoCompleted.actualMetrics.actualRevenue, 0);
  assert.ok(impactNoCompleted.estimatedOpportunityMetrics.estimatedRevenueOpportunity > 0);
  console.log('7. Profit Leak & Impact Meter separation unit tests passed.');

  // 8. Copilot Deterministic + Out-of-scope + External LLM test
  const copilotDet = await askBachatCopilot({
    question: 'Which crop should I sell first?',
    language: 'en',
    farmerContext: {
      farmerName: 'Ramesh',
      farmLocation: 'Nashik',
      crops: sampleCrops,
      demandRadar: radar,
      surplusRescue: surplus,
      harvestClock: clock,
      buyerMatches: matching,
      impactMeter: impactNoCompleted,
      profitLeaks: leaks,
    },
  });
  assert.equal(copilotDet.mode, 'deterministic_engine');
  assert.ok(copilotDet.answer.includes('Tomato'));

  const copilotUnsupported = await askBachatCopilot({
    question: 'Will it rain in Nashik tomorrow and give me PM-Kisan eligibility?',
    language: 'en',
    farmerContext: {
      farmerName: 'Ramesh',
      crops: sampleCrops,
      surplusRescue: surplus,
      harvestClock: clock,
    },
  });
  assert.ok(copilotUnsupported.answer.toLowerCase().includes('cannot provide weather'));

  // Test external LLM path using local mock OpenAI-compatible HTTP server
  const mockLlmServer = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        choices: [{ message: { content: 'Grounded Mock LLM: Prioritise Tomato surplus first.' } }],
      })
    );
  });
  await new Promise((resolve) => mockLlmServer.listen(0, '127.0.0.1', resolve));
  const mockPort = mockLlmServer.address().port;

  process.env.AI_API_KEY = 'dummy-test-key';
  process.env.AI_PROVIDER = 'openai';
  process.env.AI_API_URL = `http://127.0.0.1:${mockPort}/v1/chat/completions`;
  try {
    const llmReply = await askBachatCopilot({
      question: 'Which crop should I sell first?',
      language: 'en',
      farmerContext: {
        farmerName: 'Ramesh',
        crops: sampleCrops,
        surplusRescue: surplus,
        harvestClock: clock,
        buyerMatches: matching,
        impactMeter: impactNoCompleted,
        profitLeaks: leaks,
        demandRadar: radar,
      },
    });
    assert.equal(llmReply.mode, 'external_llm');
    assert.ok(llmReply.answer.includes('Grounded Mock LLM'));
  } finally {
    delete process.env.AI_API_KEY;
    delete process.env.AI_PROVIDER;
    delete process.env.AI_API_URL;
    await new Promise((resolve) => mockLlmServer.close(resolve));
  }
  console.log('8. Copilot deterministic + external LLM tests passed.');
}

async function runApiIntegrationTests() {
  console.log('--- Phase 3 API Integration Tests ---');
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  async function req(path, { method = 'GET', token, body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json };
  }

  try {
    // Register Farmer 1, Farmer 2, and Buyer
    const f1 = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Farmer One',
        email: 'p3farmer1@test.com',
        mobile: '9823011111',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'farmer',
        farmLocation: 'Nashik, Maharashtra',
      },
    });
    const f1Token = f1.json.data.token;

    const f2 = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Farmer Two',
        email: 'p3farmer2@test.com',
        mobile: '9823022222',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'farmer',
        farmLocation: 'Pune, Maharashtra',
      },
    });
    const f2Token = f2.json.data.token;

    const buyerReg = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Buyer Owner',
        businessName: 'Nashik Green Shop',
        businessType: 'Grocery Shop',
        businessLocation: 'Nashik, Maharashtra',
        interestedCrops: ['Tomato', 'Onion'],
        requiredQuantity: 600,
        email: 'p3buyer@test.com',
        mobile: '9765033333',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'buyer',
      },
    });
    const buyerToken = buyerReg.json.data.token;
    const buyerProfileId = buyerReg.json.data.profile._id;

    // 1. Empty crops overview returns cleanly
    const emptyOverview = await req('/intelligence/overview', { token: f1Token });
    assert.equal(emptyOverview.status, 200);
    assert.equal(emptyOverview.json.data.surplusRescue.items.length, 0);
    assert.equal(emptyOverview.json.data.impactMeter.actualMetrics.actualRevenue, 0);

    // 2. Role restriction: Buyer cannot access farmer intelligence endpoints
    const buyerForbidden = await req('/intelligence/overview', { token: buyerToken });
    assert.equal(buyerForbidden.status, 403);

    // 3. Farmer 1 creates Tomato crop
    const cropRes = await req('/crops', {
      method: 'POST',
      token: f1Token,
      body: {
        cropName: 'Tomato',
        category: 'Vegetables',
        harvestDate: '2026-12-05',
        harvestedQuantity: 1000,
        availableQuantity: 900,
        committedQuantity: 100,
        unit: 'kg',
        expectedSellingPrice: 25,
        availabilityStatus: 'Surplus Risk',
      },
    });
    assert.equal(cropRes.status, 201);
    const f1CropId = cropRes.json.data._id;

    // 4. Data isolation: Farmer 2 cannot run simulator or negotiation coach on Farmer 1's cropId
    const f2ProbeCoach = await req('/intelligence/negotiation-coach', {
      method: 'POST',
      token: f2Token,
      body: { cropId: f1CropId },
    });
    assert.equal(f2ProbeCoach.status, 403);

    const f2ProbeSim = await req('/intelligence/price-simulator', {
      method: 'POST',
      token: f2Token,
      body: { cropId: f1CropId },
    });
    assert.equal(f2ProbeSim.status, 403);

    // 5. Validation on invalid/negative inputs
    const badSim = await req('/intelligence/price-simulator', {
      method: 'POST',
      token: f1Token,
      body: { availableQtyKg: -50, askingPricePerKg: 25 },
    });
    assert.equal(badSim.status, 400);

    const emptyCopilot = await req('/intelligence/copilot', {
      method: 'POST',
      token: f1Token,
      body: { question: '   ' },
    });
    assert.equal(emptyCopilot.status, 400);

    // 6. Farmer 1 gets overview with matched buyer + sends enquiry -> marks Completed -> verifies Impact Meter updates
    const overview = await req('/intelligence/overview', { token: f1Token });
    assert.equal(overview.status, 200);
    assert.equal(overview.json.data.buyerMatches.matches.length, 1);
    assert.equal(overview.json.data.buyerMatches.matches[0].businessName, 'Nashik Green Shop');

    const enqCreate = await req('/intelligence/enquiries', {
      method: 'POST',
      token: f1Token,
      body: {
        buyerProfileId,
        cropId: f1CropId,
        requestedQuantityKg: 300,
        proposedPricePerKg: 26,
        message: 'Fresh tomatoes ready for pickup',
      },
    });
    assert.equal(enqCreate.status, 201);
    const enquiryId = enqCreate.json.data.id;

    // Buyer sees enquiry
    const buyerEnqs = await req('/buyer/enquiries', { token: buyerToken });
    assert.equal(buyerEnqs.status, 200);
    assert.equal(buyerEnqs.json.data.length, 1);

    // Farmer marks enquiry Completed -> updates crop committed/available & Impact Meter actualRevenue
    const completeRes = await req(`/intelligence/enquiries/${enquiryId}/status`, {
      method: 'PATCH',
      token: f1Token,
      body: { status: 'Completed' },
    });
    assert.equal(completeRes.status, 200);

    const updatedImpact = await req('/intelligence/impact-meter', { token: f1Token });
    assert.equal(updatedImpact.status, 200);
    assert.equal(updatedImpact.json.data.actualMetrics.actualRevenue, 300 * 26);
    assert.equal(updatedImpact.json.data.actualMetrics.produceSoldKg, 400); // 100 initial + 300 completed
    assert.equal(updatedImpact.json.data.estimatedOpportunityMetrics.produceRemainingKg, 600);

    // Copilot end-to-end persistence
    const copilotRes = await req('/intelligence/copilot', {
      method: 'POST',
      token: f1Token,
      body: { question: 'Why is my tomato surplus risk high?', language: 'en' },
    });
    assert.equal(copilotRes.status, 200);
    assert.equal(copilotRes.json.data.mode, 'deterministic_engine');
    assert.ok(copilotRes.json.data.answer.toLowerCase().includes('tomato'));

    console.log('ALL PHASE 3 API INTEGRATION TESTS PASSED.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongod.stop();
  }
}

await runUnitTests();
await runApiIntegrationTests();

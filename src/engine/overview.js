
import {
  fromClientBuyer,
  fromClientCrop,
  fromClientEnquiry,
} from './normalize.js';

import { analyzeDemandRadar } from './analysis/demandRadar.js';
import { analyzeSurplusRescue } from './analysis/surplusRescue.js';
import { matchBuyersForCrops } from './analysis/buyerMatching.js';
import { analyzeHarvestClock } from './analysis/harvestClock.js';
import { detectProfitLeaks } from './analysis/profitLeaks.js';
import { calculateImpactMeter } from './analysis/impactMeter.js';
import { buildSellingPlan } from './economics.js';
import { MARKET_SNAPSHOT } from './market.js';

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function safeProfile(value) {
  return value &&
    typeof value === 'object' &&
    !Array.isArray(value)
    ? value
    : {};
}

function safeNonNegativeNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : fallback;
}

/**
 * Compose the full farmer intelligence overview for demo mode.
 *
 * Demo mode and the MongoDB-backed API use the same pure intelligence
 * functions; only the underlying data source differs.
 */
export function buildIntelligenceOverview({
  farmerCrops = [],
  buyers = [],
  enquiries = [],
  farmerProfile = {},
  referenceDate = new Date(),
  holdingCostPerDay = 0,
  holdingDaysAssumed = 3,
} = {}) {
  const crops = safeArray(farmerCrops)
    .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
    .map(fromClientCrop);

  const buyerProfiles = safeArray(buyers)
    .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
    .map(fromClientBuyer);

  const enquiryRecords = safeArray(enquiries)
    .filter((item) => item && typeof item === 'object' && !Array.isArray(item))
    .map(fromClientEnquiry);

  const profile = safeProfile(farmerProfile);

  const farmLocation = String(
    profile.farmLocation || profile.location || ''
  ).trim();

  const safeHoldingCostPerDay = safeNonNegativeNumber(
    holdingCostPerDay,
    0
  );

  const safeHoldingDaysAssumed = safeNonNegativeNumber(
    holdingDaysAssumed,
    3
  );

  const demandRadar = analyzeDemandRadar(
    crops,
    buyerProfiles
  );

  const surplusRescue = analyzeSurplusRescue(
    crops,
    buyerProfiles,
    referenceDate
  );

  const buyerMatches = matchBuyersForCrops(
    crops,
    buyerProfiles,
    { farmLocation }
  );

  const harvestClock = analyzeHarvestClock(
    crops,
    referenceDate
  );

  const profitLeaks = detectProfitLeaks({
    crops,
    buyerProfiles,
    holdingCostPerDay: safeHoldingCostPerDay,
    holdingDaysAssumed: safeHoldingDaysAssumed,
  });

  const impactMeter = calculateImpactMeter({
    crops,
    enquiries: enquiryRecords,
    surplusItems: safeArray(surplusRescue?.items),
  });

  const sellingPlan = buildSellingPlan({
    crops,
    buyerProfiles,
    farmerLocation: farmLocation,
    referenceDate,
  });

  return {
    demandRadar,
    surplusRescue,
    buyerMatches,
    harvestClock,
    profitLeaks,
    impactMeter,
    sellingPlan,
    recentLogs: [],
    copilotStatus: {
      externalLlmConfigured: false,
      mode: 'deterministic_engine',
    },
    meta: {
      mode: 'demo',
      isLive: false,
      asOf: MARKET_SNAPSHOT.asOf,
      sourceCode: MARKET_SNAPSHOT.sourceCode,
      sourceLabel: MARKET_SNAPSHOT.sourceLabel,
      engineVersion: '1.0.0',
    },
  };
}

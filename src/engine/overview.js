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

/**
 * Compose the full farmer intelligence overview for demo mode.
 * Demo mode and the MongoDB-backed API run the exact same pure functions;
 * only the data source differs.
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
  const crops = farmerCrops.map(fromClientCrop);
  const buyerProfiles = buyers.map(fromClientBuyer);
  const enquiryRecords = enquiries.map(fromClientEnquiry);
  const farmLocation = farmerProfile.farmLocation || farmerProfile.location || '';

  const demandRadar = analyzeDemandRadar(crops, buyerProfiles);
  const surplusRescue = analyzeSurplusRescue(crops, buyerProfiles, referenceDate);
  const buyerMatches = matchBuyersForCrops(crops, buyerProfiles, {
    farmLocation,
  });
  const harvestClock = analyzeHarvestClock(crops, referenceDate);
  const profitLeaks = detectProfitLeaks({
    crops,
    buyerProfiles,
    holdingCostPerDay,
    holdingDaysAssumed,
  });
  const impactMeter = calculateImpactMeter({
    crops,
    enquiries: enquiryRecords,
    surplusItems: surplusRescue.items,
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
    copilotStatus: { externalLlmConfigured: false, mode: 'deterministic_engine' },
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

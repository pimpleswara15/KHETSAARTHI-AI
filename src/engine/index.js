/**
 * KhetSaarthi shared engine.
 *
 * Pure, I/O-free calculations imported by both the Express API and the React client.
 * No database, network, DOM or environment access belongs in these modules.
 */

export * from './money.js';
export * from './cropCatalog.js';
export * from './shelfLifeEngine.js';
export * from './spoilageEngine.js';
export * from './market.js';
export * from './logistics.js';
export * from './buyerIntelligence.js';
export * from './splitOptimizer.js';
export * from './recommendationRules.js';
export * from './economics.js';
export * from './normalize.js';
export * from './analysis/demandRadar.js';
export * from './analysis/surplusRescue.js';
export * from './analysis/buyerMatching.js';
export * from './analysis/harvestClock.js';
export * from './analysis/profitLeaks.js';
export * from './analysis/impactMeter.js';
export * from './analysis/priceSimulator.js';
export * from './analysis/negotiationCoach.js';
export * from './overview.js';

export const ENGINE_VERSION = '1.1.0';

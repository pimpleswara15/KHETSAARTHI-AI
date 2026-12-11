import { subtractInr } from './money.js';

/**
 * Pure Recommendation Rules Engine.
 * Selects between mandi, direct, split (or action advisories), explains why,
 * lists explicit assumptions, and never claims guaranteed earnings.
 */
export function recommendSellingStrategy({
  cropName = 'Crop',
  paths = {},
  offersCount = 0,
  ageDays = 0,
  shelfLifeDays = 7,
  assumptions = [],
} = {}) {
  const availablePaths = Object.values(paths).filter((p) => p && p.available);
  const ranked = [...availablePaths].sort((a, b) => b.netRevenue - a.netRevenue);
  const best = ranked[0] || paths.mandi || { id: 'mandi', label: 'Mandi / local wholesale', netRevenue: 0 };
  const mandiNet = paths.mandi?.netRevenue || 0;
  const diffVsMandi = subtractInr(best.netRevenue, mandiNet);

  let recommendedPath = best.id; // 'mandi' | 'direct' | 'split'
  let recommendationCode = 'sell_mandi';
  const reasons = [];

  if (best.id === 'direct') {
    recommendationCode = 'sell_direct';
    reasons.push(
      `Selling directly to ${best.buyerName || 'the matched buyer'} yields an estimated ₹${best.netRevenue} net before production cost (₹${diffVsMandi} higher than mandi alone under current assumptions).`
    );
  } else if (best.id === 'split') {
    recommendationCode = 'split_lots';
    reasons.push(
      `Splitting the lot across ${best.allocations?.length || 2} buyer(s)${
        best.remainderMandiKg > 0 ? ' plus mandi remainder' : ''
      } captures an estimated ₹${diffVsMandi} above selling 100% in mandi.`
    );
  } else {
    reasons.push(
      offersCount === 0
        ? `No active buyer offers matched ${cropName}; mandi benchmark serves as your fallback reference.`
        : `Mandi wholesale benchmark gives the highest estimated net revenue (₹${mandiNet}) after packaging and delivery costs.`
    );
  }

  if (offersCount === 0) {
    recommendationCode = 'find_buyers_first';
    reasons.push('Search or invite grocery/wholesale buyers before accepting a low mandi rate.');
  }

  if (ageDays >= shelfLifeDays) {
    recommendationCode = 'sell_immediately';
    reasons.push(
      `Harvest age (${ageDays} days) has reached or exceeded typical shelf window (${shelfLifeDays} days) — prioritise immediate sale.`
    );
  }

  return {
    recommendedPath,
    recommendationCode,
    reasons,
    assumptions,
    isGuaranteed: false,
    guaranteeDisclaimer:
      'Recommendations are planning estimates derived from dated demo benchmarks, buyer profiles, and freight assumptions — never guaranteed earnings.',
  };
}

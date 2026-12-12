
import { subtractInr } from './money.js';

/**
 * Pure Recommendation Rules Engine.
 *
 * Compares selling strategies using farmer proceeds after production cost.
 * Explains recommendations using consistent financial figures.
 * Never claims guaranteed earnings.
 */

export function recommendSellingStrategy({
  cropName = 'Crop',
  paths = {},
  offersCount = 0,
  ageDays = 0,
  shelfLifeDays = 7,
  assumptions = [],
} = {}) {
  const availablePaths = Object.values(paths).filter(
    (path) => path && path.available
  );

  const getFarmerProceeds = (path) =>
    Number(path?.netProceeds ?? path?.netAfterProduction ?? path?.netRevenue ?? 0);

  const ranked = [...availablePaths].sort(
    (a, b) => getFarmerProceeds(b) - getFarmerProceeds(a)
  );

  const best =
    ranked[0] ||
    paths.mandi || {
      id: 'mandi',
      label: 'Mandi / local wholesale',
      netRevenue: 0,
      netProceeds: 0,
    };

  const mandiProceeds = getFarmerProceeds(paths.mandi);
  const bestProceeds = getFarmerProceeds(best);
  const differenceVsMandi = subtractInr(bestProceeds, mandiProceeds);

  let recommendedPath = best.id;
  let recommendationCode = 'sell_mandi';

  const reasons = [];

  if (best.id === 'direct') {
    recommendationCode = 'sell_direct';

    reasons.push(
      `Selling directly to ${best.buyerName || 'the matched buyer'} gives estimated farmer proceeds of ₹${bestProceeds} after production cost, compared with ₹${mandiProceeds} through mandi. The estimated difference is ₹${differenceVsMandi}.`
    );
  } else if (best.id === 'split') {
    recommendationCode = 'split_lots';

    reasons.push(
      `Splitting the lot across ${best.allocations?.length || 2} buyer(s)${best.remainderMandiKg > 0 ? ' plus mandi remainder' : ''
      } gives estimated farmer proceeds of ₹${bestProceeds}, compared with ₹${mandiProceeds} through mandi. The estimated difference is ₹${differenceVsMandi}.`
    );
  } else {
    reasons.push(
      offersCount === 0
        ? `No active buyer offers matched ${cropName}; the mandi benchmark serves as your fallback reference.`
        : `The mandi benchmark currently gives the highest estimated farmer proceeds of ₹${mandiProceeds} after estimated selling and production costs.`
    );
  }

  if (offersCount === 0) {
    recommendationCode = 'find_buyers_first';

    reasons.push(
      'Search for or invite suitable grocery and wholesale buyers before accepting a low mandi rate.'
    );
  }

  if (
    Number.isFinite(ageDays) &&
    Number.isFinite(shelfLifeDays) &&
    ageDays >= shelfLifeDays
  ) {
    recommendationCode = 'sell_immediately';

    reasons.push(
      `Harvest age (${ageDays} days) has reached or exceeded the typical shelf window (${shelfLifeDays} days). Prioritise an immediate sale.`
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

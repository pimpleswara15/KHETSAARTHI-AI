import { addInr, roundInr } from '../money.js';
import { findCropBenchmark, normalizeCropRecord } from '../normalize.js';

/**
 * Negotiation Coach.
 * Never invents production costs: without recorded cost data it explicitly says
 * a reliable minimum profitable price cannot be calculated.
 */
export function adviseNegotiation({
  crop,
  matchingBuyers = [],
  recordedProductionCost = null,
  recordedSellingCost = 0,
}) {
  const norm = normalizeCropRecord(crop);
  const benchmark = findCropBenchmark(norm.cropName);

  const askingPricePerKg = norm.unitPricePerKg;
  const totalLotQtyForCost = norm.harvestedKg > 0 ? norm.harvestedKg : norm.effectiveAvailableKg;

  const userProdCost =
    recordedProductionCost !== null &&
    recordedProductionCost !== undefined &&
    recordedProductionCost !== ''
      ? Math.max(0, Number(recordedProductionCost) || 0)
      : norm.estimatedProductionCost;

  const sellingCost = Math.max(0, Number(recordedSellingCost) || 0);
  const hasValidCostData = userProdCost !== null && userProdCost > 0 && totalLotQtyForCost > 0;

  let minimumProfitablePricePerKg = null;
  let costNote =
    'Production cost is not recorded for this lot, so a reliable minimum profitable price cannot yet be calculated. Enter your actual production and transport costs to compute a break-even floor.';

  if (hasValidCostData) {
    const totalCost = addInr(userProdCost, sellingCost);
    minimumProfitablePricePerKg = roundInr(totalCost / totalLotQtyForCost);
    costNote = `Calculated strictly from recorded production cost (₹${Math.round(
      userProdCost
    )}) + selling/transport cost (₹${Math.round(sellingCost)}) divided across ${totalLotQtyForCost} kg.`;
  }

  let suggestedAskingPrice = askingPricePerKg;
  if (benchmark && askingPricePerKg > 0) {
    suggestedAskingPrice = Number(
      Math.max(askingPricePerKg, benchmark.indicativePricePerKg).toFixed(2)
    );
  } else if (benchmark && askingPricePerKg === 0) {
    suggestedAskingPrice = benchmark.indicativePricePerKg;
  }

  let rangeLow = benchmark
    ? benchmark.suggestedRange[0]
    : Number((askingPricePerKg * 0.92).toFixed(2));
  let rangeHigh = benchmark
    ? Math.max(benchmark.suggestedRange[1], suggestedAskingPrice)
    : Number((suggestedAskingPrice * 1.05).toFixed(2));

  if (minimumProfitablePricePerKg !== null) {
    rangeLow = Math.max(rangeLow, minimumProfitablePricePerKg);
    if (rangeHigh < rangeLow) {
      rangeHigh = Number((rangeLow * 1.1).toFixed(2));
    }
    if (suggestedAskingPrice < rangeLow) {
      suggestedAskingPrice = Number((rangeLow * 1.08).toFixed(2));
    }
  }

  const totalBuyerDemandKg = matchingBuyers.reduce(
    (sum, b) => sum + Math.max(0, Number(b.requiredQuantityKg || b.requiredQuantity) || 0),
    0
  );

  const tips = [];
  const tipCodes = [];
  if (matchingBuyers.length >= 2) {
    tips.push(
      `You have ${matchingBuyers.length} matched buyer(s) requesting ~${totalBuyerDemandKg} kg — request parallel quotes before accepting the lowest offer.`
    );
    tipCodes.push('request_parallel_quotes');
  } else if (matchingBuyers.length === 1) {
    tips.push(
      `One matched buyer (${matchingBuyers[0].businessName}) is available. Emphasise harvest freshness and clean sorting to hold your target range.`
    );
    tipCodes.push('emphasise_freshness_with_single_buyer');
  } else {
    tips.push(
      'Platform buyer demand is currently low for this crop; consider offering smaller split-lot pickups to local grocery shops.'
    );
    tipCodes.push('offer_split_lots_to_local_shops');
  }

  if (benchmark) {
    tips.push(
      `Reference demo benchmark for ${norm.cropName} is ₹${benchmark.suggestedRange[0]}–₹${benchmark.suggestedRange[1]}/kg (${benchmark.source}). Use this only as a directional reference.`
    );
    tipCodes.push('use_benchmark_as_directional_reference');
  }

  if (!hasValidCostData) {
    tips.push(
      'Record your actual seed, fertiliser, labour, and transport costs in My Farm or the fields above before negotiating tight margins.'
    );
    tipCodes.push('record_costs_before_tight_margins');
  } else if (askingPricePerKg < minimumProfitablePricePerKg) {
    tips.push(
      `Warning: your current asking price (₹${askingPricePerKg}/kg) is below your recorded cost floor (₹${minimumProfitablePricePerKg}/kg).`
    );
    tipCodes.push('asking_price_below_cost_floor');
  }

  return {
    cropId: norm.id,
    cropName: norm.cropName,
    availableQtyKg: norm.effectiveAvailableKg,
    currentAskingPricePerKg: Number(askingPricePerKg.toFixed(2)),
    suggestedAskingPricePerKg: Number(suggestedAskingPrice.toFixed(2)),
    suggestedNegotiationRange: [
      Number(rangeLow.toFixed(2)),
      Number(rangeHigh.toFixed(2)),
    ],
    minimumProfitablePricePerKg,
    costBasisAvailable: hasValidCostData,
    costNote,
    marketReferenceAvailable: Boolean(benchmark),
    marketReferenceNote: benchmark
      ? `${benchmark.source} (₹${benchmark.suggestedRange[0]}–₹${benchmark.suggestedRange[1]}/kg, updated ${benchmark.lastUpdated})`
      : 'No historical market benchmark is stored for this crop.',
    matchingBuyersCount: matchingBuyers.length,
    tips,
    tipCodes,
  };
}

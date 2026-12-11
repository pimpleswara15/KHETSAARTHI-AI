import { getShelfLife, findCropCatalogEntry } from './cropCatalog.js';
import { getReferencePrice, getSnapshotOffers, snapshotMeta } from './market.js';
import { estimateFreight, planTempoPool, TRANSPORT_ASSUMPTIONS } from './logistics.js';
import { daysSinceHarvest } from './normalize.js';

/**
 * Shared money math for the three selling paths.
 * Every assumption is explicit and returned with the result. No profit number
 * is hardcoded; all figures derive from recorded quantity, dated benchmark and
 * seeded buyer offers.
 */

export const ECONOMICS_ASSUMPTIONS = Object.freeze({
  commissionPercent: 6,
  packagingCostPerKg: 1.2,
  buyerPickupByDefault: true,
  sourceCode: 'engine_estimate',
  sourceLabel: 'Deterministic estimate from recorded quantity + dated demo benchmark',
  disclaimer:
    'Path comparisons are planning estimates. They use a dated demo benchmark and seeded demo buyer offers, not live mandi prices or confirmed orders.',
});

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function projectSpoilage({
  cropName,
  category,
  ageDays = 0,
  horizonDays = 0,
  referenceDate,
  harvestDate,
  storage = 'ambient',
} = {}) {
  const shelf = getShelfLife(cropName, category);
  const age =
    Number.isFinite(Number(ageDays)) && Number(ageDays) >= 0
      ? Number(ageDays)
      : daysSinceHarvest(harvestDate, referenceDate);

  const effectiveDays = Math.max(
    0,
    age + Math.max(0, Number(horizonDays) || 0) - shelf.graceDays
  );
  const storageFactor = storage === 'cold' ? 0.35 : 1;
  const lossFraction = clamp(
    shelf.dailyLossRate * effectiveDays * storageFactor,
    0,
    shelf.maxLossFraction
  );

  return {
    tier: shelf.tier,
    shelfLifeDays: shelf.shelfLifeDays,
    optimumSellDays: shelf.optimumSellDays,
    ageDays: age,
    horizonDays: Math.max(0, Number(horizonDays) || 0),
    lossFraction: Math.round(lossFraction * 1000) / 1000,
    lossPercent: Math.round(lossFraction * 100),
    storage,
    sourceCode: 'spoilage_linear_estimate',
    sourceLabel:
      'Estimated post-harvest loss from crop perishability tier and days since harvest — not a guaranteed spoilage date.',
  };
}

function emptyPath(id, label, reasonCode) {
  return {
    id,
    label,
    available: false,
    reasonCode,
    grossRevenue: 0,
    deductions: 0,
    netRevenue: 0,
    netAfterProduction: 0,
    soldKg: 0,
    spoilageLossKg: 0,
    unitNetPerKg: 0,
    notes: [],
  };
}

/**
 * Evaluate mandi, direct-buyer and split-lot paths for one normalized crop.
 */
export function evaluateSellingPaths({
  crop,
  buyerOffers = [],
  farmerLocation = '',
  referenceDate = new Date(),
  location = '',
} = {}) {
  const qty = Math.max(0, Number(crop?.effectiveAvailableKg) || 0);
  const ageDays = daysSinceHarvest(crop?.harvestDate, referenceDate);
  const spoilage = projectSpoilage({
    cropName: crop?.cropName,
    category: crop?.category,
    ageDays,
  });
  const sellableRatio = 1 - spoilage.lossFraction;
  const sellableKg = qty * sellableRatio;

  const reference = getReferencePrice(crop?.cropName, location || farmerLocation);
  const fallbackPrice = Math.max(0, Number(crop?.unitPricePerKg) || 0);
  const mandiPrice = reference?.pricePerKg || fallbackPrice;
  const productionCost = Math.max(0, Number(crop?.estimatedProductionCost) || 0);
  const farm = farmerLocation || location;
  const localFreight = estimateFreight({ from: farm, to: farm, quantityKg: qty });

  const commissionPercent = ECONOMICS_ASSUMPTIONS.commissionPercent;
  const packagingPerKg = ECONOMICS_ASSUMPTIONS.packagingCostPerKg;

  const mandiGross = mandiPrice * sellableKg;
  const mandiCommission = mandiGross * (commissionPercent / 100);
  const mandiNet = mandiGross - mandiCommission - localFreight.totalCost;

  const paths = {
    mandi: {
      id: 'mandi',
      label: 'Mandi / local wholesale',
      available: mandiPrice > 0 && qty > 0,
      pricePerKg: roundMoney(mandiPrice),
      grossRevenue: roundMoney(mandiGross),
      deductions: roundMoney(mandiCommission + localFreight.totalCost),
      deductionLines: [
        {
          code: 'mandi_commission',
          amount: roundMoney(mandiCommission),
          note: `${commissionPercent}% commission assumption`,
        },
        {
          code: 'local_transport',
          amount: roundMoney(localFreight.totalCost),
          note: `${localFreight.distanceKm} km local haul`,
        },
      ],
      netRevenue: roundMoney(mandiNet),
      netAfterProduction: roundMoney(mandiNet - productionCost),
      soldKg: Math.round(sellableKg),
      spoilageLossKg: Math.round(qty - sellableKg),
      unitNetPerKg: sellableKg > 0 ? roundMoney(mandiNet / sellableKg) : 0,
      sourceCode: reference?.sourceCode || 'farmer_asking_price',
      notes: ['Mandi rate is the dated demo benchmark, not a live quote.'],
    },
    direct: emptyPath('direct', 'Direct to buyer', 'no_buyer_offer'),
    split: emptyPath('split', 'Split across buyers + mandi', 'fewer_than_two_offers'),
  };

  const offers = (Array.isArray(buyerOffers) ? buyerOffers : [])
    .map((offer) => {
      const price = Math.max(0, Number(offer.offeredPricePerKg) || 0);
      const capacity = Math.max(0, Number(offer.requiredQtyKg) || 0);
      const delivery = estimateFreight({
        from: farm,
        to: offer.location || farm,
        quantityKg: capacity || qty,
      });
      const pickup = offer.pickup !== false;
      const freightPerKg = pickup || capacity <= 0 ? 0 : delivery.totalCost / capacity;
      return {
        ...offer,
        price,
        capacity,
        pickup,
        deliveryCost: pickup ? 0 : delivery.totalCost,
        freightPerKg,
        effectiveUnit: price - freightPerKg - packagingPerKg,
      };
    })
    .filter((offer) => offer.price > 0 && offer.capacity > 0)
    .sort((a, b) => b.effectiveUnit - a.effectiveUnit);

  if (offers.length > 0 && qty > 0) {
    const bestOffer = offers[0];
    const directPhysical = Math.min(qty, bestOffer.capacity);
    const directSold = directPhysical * sellableRatio;
    const remainderPhysical = qty - directPhysical;
    const remainderSold = remainderPhysical * sellableRatio;

    const directGross = directSold * bestOffer.price + remainderSold * mandiPrice;
    const packaging = directSold * packagingPerKg;
    const remainderCommission = remainderSold * mandiPrice * (commissionPercent / 100);
    const remainderFreight = estimateFreight({
      from: farm,
      to: farm,
      quantityKg: remainderPhysical,
    });
    const directDelivery = bestOffer.pickup ? 0 : bestOffer.deliveryCost;
    const directNet =
      directGross - packaging - remainderCommission - remainderFreight.totalCost - directDelivery;

    paths.direct = {
      id: 'direct',
      label: 'Direct to buyer',
      available: true,
      buyerName: bestOffer.buyerName,
      buyerLocation: bestOffer.location,
      pricePerKg: roundMoney(bestOffer.price),
      grossRevenue: roundMoney(directGross),
      deductions: roundMoney(
        packaging + remainderCommission + remainderFreight.totalCost + directDelivery
      ),
      deductionLines: [
        { code: 'buyer_packaging', amount: roundMoney(packaging), note: 'Sorting/packaging assumption' },
        {
          code: 'mandi_commission_remainder',
          amount: roundMoney(remainderCommission),
          note: 'Commission on any remainder sold in mandi',
        },
        {
          code: 'local_transport_remainder',
          amount: roundMoney(remainderFreight.totalCost),
          note: 'Local haul for the remainder',
        },
        ...(directDelivery > 0
          ? [{ code: 'buyer_delivery', amount: roundMoney(directDelivery), note: 'Corridor freight if you deliver' }]
          : []),
      ],
      netRevenue: roundMoney(directNet),
      netAfterProduction: roundMoney(directNet - productionCost),
      soldKg: Math.round(directSold + remainderSold),
      spoilageLossKg: Math.round(qty - (directSold + remainderSold)),
      unitNetPerKg: sellableKg > 0 ? roundMoney(directNet / sellableKg) : 0,
      directQtyKg: Math.round(directPhysical),
      remainderQtyKg: Math.round(remainderPhysical),
      buyerPickup: bestOffer.pickup,
      deliveryCostIfFarmerDelivers: bestOffer.deliveryCost,
      sourceCode: bestOffer.sourceCode || 'demo_buyer_offer',
      notes: [
        bestOffer.pickup
          ? 'Buyer is assumed to collect from the farm.'
          : 'Buyer delivery freight is included in deductions.',
      ],
    };

    if (offers.length >= 2) {
      let remaining = qty;
      const allocations = [];
      for (const offer of offers) {
        if (remaining <= 0) break;
        const take = Math.min(remaining, offer.capacity);
        if (take <= 0) continue;
        allocations.push({ ...offer, takeKg: take });
        remaining -= take;
      }
      const splitSold = allocations.reduce((sum, a) => sum + a.takeKg * sellableRatio, 0);
      const remainderPhysical = Math.max(0, remaining);
      const remainderSold = remainderPhysical * sellableRatio;
      const splitGross =
        allocations.reduce((sum, a) => sum + a.takeKg * sellableRatio * a.price, 0) +
        remainderSold * mandiPrice;
      const packaging = splitSold * packagingPerKg;
      const delivery = allocations.reduce((sum, a) => sum + a.deliveryCost, 0);
      const remainderCommission = remainderSold * mandiPrice * (commissionPercent / 100);
      const remainderFreight = estimateFreight({
        from: farm,
        to: farm,
        quantityKg: remainderPhysical,
      });
      const splitNet =
        splitGross - packaging - delivery - remainderCommission - remainderFreight.totalCost;

      const corridors = allocations
        .filter((a) => !a.pickup)
        .map((a) => ({ from: farm, to: a.location, quantityKg: a.takeKg }));
      const pooled = corridors.length >= 2 ? planTempoPool(corridors) : [];

      paths.split = {
        id: 'split',
        label: 'Split across buyers + mandi',
        available: true,
        allocations: allocations.map((a) => ({
          buyerName: a.buyerName,
          pricePerKg: roundMoney(a.price),
          takeKg: Math.round(a.takeKg),
          location: a.location,
          pickup: a.pickup,
        })),
        remainderMandiKg: Math.round(remainderPhysical),
        grossRevenue: roundMoney(splitGross),
        deductions: roundMoney(
          packaging + delivery + remainderCommission + remainderFreight.totalCost
        ),
        deductionLines: [
          { code: 'buyer_packaging', amount: roundMoney(packaging), note: 'Sorting/packaging assumption' },
          { code: 'buyer_delivery', amount: roundMoney(delivery), note: 'Corridor freight for delivery lots' },
          {
            code: 'mandi_commission_remainder',
            amount: roundMoney(remainderCommission),
            note: 'Commission on mandi remainder',
          },
          {
            code: 'local_transport_remainder',
            amount: roundMoney(remainderFreight.totalCost),
            note: 'Local haul for the remainder',
          },
        ],
        netRevenue: roundMoney(splitNet),
        netAfterProduction: roundMoney(splitNet - productionCost),
        soldKg: Math.round(splitSold + remainderSold),
        spoilageLossKg: Math.round(qty - (splitSold + remainderSold)),
        unitNetPerKg: sellableKg > 0 ? roundMoney(splitNet / sellableKg) : 0,
        tempoPool: pooled,
        sourceCode: 'demo_buyer_offers',
        notes: ['Greedy allocation by best net unit price; no order is reserved automatically.'],
      };
    }
  }

  const ranked = Object.values(paths)
    .filter((path) => path.available)
    .sort((a, b) => b.netRevenue - a.netRevenue);
  const best = ranked[0] || paths.mandi;
  const savingsVsMandi = roundMoney(best.netRevenue - paths.mandi.netRevenue);

  let recommendationCode = 'sell_mandi';
  if (best.id === 'direct') recommendationCode = 'sell_direct';
  else if (best.id === 'split') recommendationCode = 'split_lots';
  if (offers.length === 0) recommendationCode = 'find_buyers_first';
  if (ageDays >= spoilage.shelfLifeDays) recommendationCode = 'sell_immediately';

  return {
    cropId: crop?.id || '',
    cropName: crop?.cropName || '',
    availableKg: Math.round(qty),
    sellableKg: Math.round(sellableKg),
    ageDays,
    productionCost,
    spoilage,
    reference: reference
      ? {
          pricePerKg: reference.pricePerKg,
          range: reference.range,
          asOf: reference.asOf,
          isLive: false,
          sourceCode: reference.sourceCode,
          sourceLabel: reference.sourceLabel,
        }
      : null,
    paths,
    bestPathId: best.id,
    bestPathLabel: best.label,
    bestNetRevenue: best.netRevenue,
    savingsVsMandi,
    savingsPercent:
      paths.mandi.netRevenue > 0
        ? Math.round((savingsVsMandi / paths.mandi.netRevenue) * 1000) / 10
        : 0,
    recommendationCode,
    assumptions: [
      `Mandi commission ${commissionPercent}% and local haul included.`,
      `Packaging ₹${packagingPerKg}/kg for buyer lots.`,
      'Direct offers are seeded demo offers assumed to be farm-gate unless marked otherwise.',
      'The same estimated spoilage is applied to every path so the comparison is like-for-like.',
    ],
    disclaimer: ECONOMICS_ASSUMPTIONS.disclaimer,
    sourceCode: ECONOMICS_ASSUMPTIONS.sourceCode,
    isLive: false,
  };
}

/**
 * Portfolio-level selling plan used by the demo overview and the API.
 */
export function buildSellingPlan({
  crops = [],
  buyerProfiles = [],
  offersByCrop = null,
  useSnapshotOffers = true,
  farmerLocation = '',
  referenceDate = new Date(),
} = {}) {
  const plans = crops.map((crop) => {
    const offers =
      (offersByCrop && offersByCrop[crop.cropName]) ||
      (useSnapshotOffers ? getSnapshotOffers(crop.cropName, crop.location || farmerLocation) : []);
    const matchingBuyerNames = buyerProfiles
      .filter((buyer) =>
        (buyer.interestedCrops || []).some(
          (name) => String(name).toLowerCase() === String(crop.cropName).toLowerCase()
        )
      )
      .map((buyer) => buyer.businessName);
    return {
      ...evaluateSellingPaths({
        crop,
        buyerOffers: offers,
        farmerLocation,
        referenceDate,
        location: crop.location || farmerLocation,
      }),
      matchingBuyerNames,
    };
  });

  const summary = plans.reduce(
    (acc, plan) => ({
      totalAvailableKg: acc.totalAvailableKg + plan.availableKg,
      totalSavingsVsMandi: roundMoney(acc.totalSavingsVsMandi + plan.savingsVsMandi),
      directRecommended: acc.directRecommended + (plan.bestPathId === 'direct' ? 1 : 0),
      splitRecommended: acc.splitRecommended + (plan.bestPathId === 'split' ? 1 : 0),
      mandiRecommended: acc.mandiRecommended + (plan.bestPathId === 'mandi' ? 1 : 0),
    }),
    {
      totalAvailableKg: 0,
      totalSavingsVsMandi: 0,
      directRecommended: 0,
      splitRecommended: 0,
      mandiRecommended: 0,
    }
  );

  return {
    items: plans,
    summary,
    snapshot: snapshotMeta(),
    transport: TRANSPORT_ASSUMPTIONS,
    assumptions: ECONOMICS_ASSUMPTIONS,
    isLive: false,
  };
}

export { findCropCatalogEntry };

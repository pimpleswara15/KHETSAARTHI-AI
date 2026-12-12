
import { getShelfLife, findCropCatalogEntry } from './cropCatalog.js';
import { getReferencePrice, getSnapshotOffers, snapshotMeta } from './market.js';
import { estimateFreight, TRANSPORT_ASSUMPTIONS } from './logistics.js';
import { daysSinceHarvest } from './normalize.js';
import { projectSpoilage } from './shelfLifeEngine.js';
import { optimizeSplitAllocation } from './splitOptimizer.js';
import { recommendSellingStrategy } from './recommendationRules.js';
import {
  addInr,
  multiplyInr,
  perKgInr,
  percentOfInr,
  roundInr,
  subtractInr,
} from './money.js';

/**
 * Shared Three-Path P&L Engine for Mandi, Direct Buyer, and Split Selling.
 * Uses integer-paise INR math via money.js and never claims guaranteed earnings.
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

export { projectSpoilage };

function emptyPath(id, label, reasonCode, productionCost = 0) {
  const prodCost = roundInr(productionCost);
  return {
    id,
    label,
    available: false,
    reasonCode,
    grossRevenue: 0,
    productionCost: prodCost,
    transportCost: 0,
    sellingExpenses: 0,
    deductions: 0,
    netRevenue: 0,
    netProceeds: roundInr(-prodCost),
    netAfterProduction: roundInr(-prodCost),
    soldKg: 0,
    spoilageLossKg: 0,
    perKgRealization: 0,
    unitNetPerKg: 0,
    differenceVsMandi: 0,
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
  storage = 'ambient',
} = {}) {
  const rawAvail = Math.max(0, Number(crop?.effectiveAvailableKg ?? crop?.availableQtyKg) || 0);
  const harvestedKg =
    crop?.harvestedKg !== undefined ? Math.max(0, Number(crop.harvestedKg) || 0) : null;
  const committedKg = Math.max(0, Number(crop?.committedKg) || 0);
  const qty =
    harvestedKg !== null && harvestedKg > 0
      ? Math.min(rawAvail, Math.max(0, harvestedKg - committedKg))
      : rawAvail;

  const ageDays = daysSinceHarvest(crop?.harvestDate, referenceDate);
  const spoilage = projectSpoilage({
    cropName: crop?.cropName,
    category: crop?.category,
    ageDays,
    storage,
  });
  const sellableRatio = 1 - spoilage.lossFraction;
  const sellableKg = qty * sellableRatio;

  const reference = getReferencePrice(crop?.cropName, location || farmerLocation);
  const fallbackPrice = Math.max(0, Number(crop?.unitPricePerKg ?? crop?.sellingPricePerKg) || 0);
  const mandiPrice = reference?.pricePerKg || fallbackPrice;
  const productionCost = roundInr(Math.max(0, Number(crop?.estimatedProductionCost) || 0));
  const farm = farmerLocation || location;
  const localFreight = estimateFreight({ from: farm, to: farm, quantityKg: qty });

  const commissionPercent = ECONOMICS_ASSUMPTIONS.commissionPercent;
  const packagingPerKg = ECONOMICS_ASSUMPTIONS.packagingCostPerKg;

  // Path A: Mandi / local wholesale
  const mandiGross = multiplyInr(sellableKg, mandiPrice);
  const mandiCommission = percentOfInr(mandiGross, commissionPercent);
  const mandiTransport = roundInr(localFreight.totalCost);
  const mandiSellingExpenses = roundInr(mandiCommission);
  const mandiDeductions = addInr(mandiSellingExpenses, mandiTransport);
  const mandiNet = subtractInr(mandiGross, mandiDeductions);
  const mandiNetProceeds = subtractInr(mandiNet, productionCost);
  const mandiPerKg = perKgInr(mandiNet, sellableKg);

  const paths = {
    mandi: {
      id: 'mandi',
      label: 'Mandi / local wholesale',
      available: mandiPrice > 0 && qty > 0,
      pricePerKg: roundInr(mandiPrice),
      grossRevenue: mandiGross,
      productionCost,
      transportCost: mandiTransport,
      sellingExpenses: mandiSellingExpenses,
      deductions: mandiDeductions,
      deductionLines: [
        {
          code: 'mandi_commission',
          amount: mandiCommission,
          note: `${commissionPercent}% commission assumption`,
        },
        {
          code: 'local_transport',
          amount: mandiTransport,
          note: `${localFreight.distanceKm} km local haul`,
        },
      ],
      netRevenue: mandiNet,
      netProceeds: mandiNetProceeds,
      netAfterProduction: mandiNetProceeds,
      soldKg: Math.round(sellableKg),
      spoilageLossKg: Math.round(qty - sellableKg),
      perKgRealization: mandiPerKg,
      unitNetPerKg: mandiPerKg,
      differenceVsMandi: 0,
      sourceCode: reference?.sourceCode || 'farmer_asking_price',
      notes: ['Mandi rate is the dated demo benchmark, not a live quote.'],
    },
    direct: emptyPath('direct', 'Direct to buyer', 'no_buyer_offer', productionCost),
    split: emptyPath('split', 'Split across buyers + mandi', 'fewer_than_two_offers', productionCost),
  };

  const offers = (Array.isArray(buyerOffers) ? buyerOffers : [])
    .map((offer) => {
      const price = Math.max(0, Number(offer.offeredPricePerKg) || 0);
      const capacity = Math.max(0, Number(offer.requiredQtyKg) || 0);
      const deliverableKg = Math.min(capacity, qty);
      const delivery = estimateFreight({
        from: farm,
        to: offer.location || farm,
        quantityKg: deliverableKg,
      });
      const pickup = offer.pickup !== false;
      const freightPerKg = pickup || deliverableKg <= 0 ? 0 : delivery.totalCost / deliverableKg;

      return {
        ...offer,
        price,
        capacity,
        pickup,
        deliveryCost: pickup ? 0 : roundInr(delivery.totalCost),
        freightPerKg,
        effectiveUnit: price - freightPerKg - packagingPerKg,
      };
    })
    .filter((offer) => offer.price > 0 && offer.capacity > 0)
    .sort((a, b) => b.effectiveUnit - a.effectiveUnit);

  let splitOptimization = null;

  if (offers.length > 0 && qty > 0) {
    // Path B: Direct to best buyer (+ mandi remainder if stock exceeds capacity)
    const bestOffer = offers[0];
    const directPhysical = Math.min(qty, bestOffer.capacity);
    const directSold = directPhysical * sellableRatio;
    const remainderPhysical = Math.max(0, qty - directPhysical);
    const remainderSold = remainderPhysical * sellableRatio;

    const directBuyerGross = multiplyInr(directSold, bestOffer.price);
    const remainderMandiGross = multiplyInr(remainderSold, mandiPrice);
    const directGross = addInr(directBuyerGross, remainderMandiGross);

    const packaging = multiplyInr(directSold, packagingPerKg);
    const remainderCommission = percentOfInr(remainderMandiGross, commissionPercent);
    const directSellingExpenses = addInr(packaging, remainderCommission);

    const remainderFreight =
      remainderPhysical > 0
        ? estimateFreight({ from: farm, to: farm, quantityKg: remainderPhysical })
        : { totalCost: 0 };

    const directDelivery = bestOffer.pickup ? 0 : bestOffer.deliveryCost;
    const directTransportCost = addInr(remainderFreight.totalCost, directDelivery);
    const directDeductions = addInr(directSellingExpenses, directTransportCost);
    const directNet = subtractInr(directGross, directDeductions);
    const directNetProceeds = subtractInr(directNet, productionCost);
    const directSoldTotal = directSold + remainderSold;
    const directPerKg = perKgInr(directNet, directSoldTotal);

    paths.direct = {
      id: 'direct',
      label: 'Direct to buyer',
      available: true,
      buyerName: bestOffer.buyerName,
      buyerLocation: bestOffer.location,
      pricePerKg: roundInr(bestOffer.price),
      grossRevenue: directGross,
      productionCost,
      transportCost: directTransportCost,
      sellingExpenses: directSellingExpenses,
      deductions: directDeductions,
      deductionLines: [
        { code: 'buyer_packaging', amount: packaging, note: 'Sorting/packaging assumption' },
        {
          code: 'mandi_commission_remainder',
          amount: remainderCommission,
          note: 'Commission on any remainder sold in mandi',
        },
        {
          code: 'local_transport_remainder',
          amount: roundInr(remainderFreight.totalCost),
          note: 'Local haul for the remainder',
        },
        ...(directDelivery > 0
          ? [{ code: 'buyer_delivery', amount: roundInr(directDelivery), note: 'Corridor freight if you deliver' }]
          : []),
      ],
      netRevenue: directNet,
      netProceeds: directNetProceeds,
      netAfterProduction: directNetProceeds,
      soldKg: Math.round(directSoldTotal),
      spoilageLossKg: Math.round(qty - directSoldTotal),
      perKgRealization: directPerKg,
      unitNetPerKg: directPerKg,

      // Compare farmer proceeds after production costs.
      differenceVsMandi: subtractInr(directNetProceeds, mandiNetProceeds),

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

    // Path C: Multi-buyer split optimization via splitOptimizer.js
    splitOptimization = optimizeSplitAllocation({
      availableKg: qty,
      harvestedKg,
      committedKg,
      sellableRatio,
      offers,
      mandiPricePerKg: mandiPrice,
      commissionPercent,
      packagingCostPerKg: packagingPerKg,
      productionCost,
      farmLocation: farm,
    });

    if (offers.length >= 2 && splitOptimization.bestMultiBuyerSplit) {
      const splitWin = splitOptimization.bestMultiBuyerSplit;

      // Compare farmer proceeds after production costs.
      const splitDiff = subtractInr(splitWin.netProceeds, mandiNetProceeds);

      paths.split = {
        id: 'split',
        label: 'Split across buyers + mandi',
        available: true,
        strategyId: splitWin.strategyId,
        strategyLabel: splitWin.strategyLabel,
        allocations: splitWin.allocations,
        remainderMandiKg: splitWin.remainderMandiKg,
        grossRevenue: splitWin.grossRevenue,
        productionCost: splitWin.productionCost,
        transportCost: splitWin.transportCost,
        sellingExpenses: splitWin.sellingExpenses,
        deductions: splitWin.deductions,
        deductionLines: [
          {
            code: 'buyer_packaging_and_commission',
            amount: splitWin.sellingExpenses,
            note: 'Sorting/packaging + remainder mandi commission',
          },
          {
            code: 'split_transport',
            amount: splitWin.transportCost,
            note: 'Delivery + remainder local haul',
          },
        ],
        netRevenue: splitWin.netRevenue,
        netProceeds: splitWin.netProceeds,
        netAfterProduction: splitWin.netProceeds,
        soldKg: splitWin.soldKg,
        spoilageLossKg: splitWin.spoilageLossKg,
        perKgRealization: splitWin.perKgRealization,
        unitNetPerKg: splitWin.perKgRealization,
        differenceVsMandi: splitDiff,
        tempoPool: splitWin.tempoPool,
        sourceCode: 'demo_buyer_offers',
        notes: [
          `Selected ${splitWin.strategyLabel} (${splitOptimization.candidatesEvaluated} candidate allocations compared; harvest ceiling respected).`,
        ],
      };
    }
  }

  // Rank paths by farmer proceeds after production cost.
  const ranked = Object.values(paths)
    .filter((path) => path.available)
    .sort((a, b) => b.netProceeds - a.netProceeds);

  const best = ranked[0] || paths.mandi;
  const savingsVsMandi = subtractInr(best.netProceeds, paths.mandi.netProceeds);

  const assumptions = [
    `Mandi commission ${commissionPercent}% and local haul included.`,
    `Packaging ₹${packagingPerKg}/kg for buyer lots.`,
    'Direct offers are seeded demo offers assumed to be farm-gate unless marked otherwise.',
    'The same estimated spoilage is applied to every path so the comparison is like-for-like.',
  ];

  const recommendation = recommendSellingStrategy({
    cropName: crop?.cropName || '',
    paths,
    offersCount: offers.length,
    ageDays,
    shelfLifeDays: spoilage.shelfLifeDays,
    assumptions,
  });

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
    splitOptimization,
    bestPathId: best.id,
    bestPathLabel: best.label,
    bestNetRevenue: best.netRevenue,
    bestNetProceeds: best.netProceeds,
    savingsVsMandi,
    differenceInEarningsVsMandi: savingsVsMandi,
    savingsPercent:
      paths.mandi.netProceeds > 0
        ? Math.round((savingsVsMandi / paths.mandi.netProceeds) * 1000) / 10
        : 0,
    recommendationCode: recommendation.recommendationCode,
    recommendation,
    assumptions,
    isGuaranteed: false,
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
      totalSavingsVsMandi: addInr(acc.totalSavingsVsMandi, plan.savingsVsMandi),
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

export { findCropCatalogEntry, getShelfLife };

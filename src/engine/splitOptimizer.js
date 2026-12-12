
import {
  addInr,
  multiplyInr,
  perKgInr,
  percentOfInr,
  roundInr,
  subtractInr,
} from './money.js';
import { estimateFreight, planTempoPool } from './logistics.js';

/**
 * Evaluate a single candidate buyer-allocation plan.
 * Physical allocation never exceeds available, uncommitted harvest.
 * Unallocated stock is sent to mandi only when a valid mandi price exists.
 */
function evaluateCandidateAllocation({
  strategyId,
  strategyLabel,
  allocationsInput,
  maxAllowedKg,
  sellableRatio,
  mandiPricePerKg,
  commissionPercent,
  packagingCostPerKg,
  productionCostInr,
  farmLocation,
}) {
  let remaining = Math.max(0, Number(maxAllowedKg) || 0);
  const allocations = [];

  for (const item of allocationsInput) {
    if (remaining <= 0) break;

    const cap = Math.max(0, Number(item.capacity) || 0);
    const requested = Math.max(0, Number(item.requestedKg ?? cap) || 0);
    const takeKg = Math.min(remaining, cap, requested);

    if (takeKg <= 0) continue;

    const delivery = item.pickup
      ? { totalCost: 0 }
      : estimateFreight({
        from: farmLocation,
        to: item.location || farmLocation,
        quantityKg: takeKg,
      });

    allocations.push({
      ...item,
      takeKg,
      deliveryCost: roundInr(delivery.totalCost),
    });

    remaining -= takeKg;
  }

  const totalDirectPhysicalKg = allocations.reduce(
    (sum, allocation) => sum + allocation.takeKg,
    0
  );

  // Without a valid mandi benchmark, do not pretend the remainder was sold.
  const mandiAvailable = Number(mandiPricePerKg) > 0;
  const remainderMandiPhysicalKg = mandiAvailable
    ? Math.max(0, maxAllowedKg - totalDirectPhysicalKg)
    : 0;

  const unsoldPhysicalKg = Math.max(
    0,
    maxAllowedKg - totalDirectPhysicalKg - remainderMandiPhysicalKg
  );

  const directSoldKg = totalDirectPhysicalKg * sellableRatio;
  const remainderSoldKg = remainderMandiPhysicalKg * sellableRatio;
  const totalSoldKg = directSoldKg + remainderSoldKg;

  const directGrossInr = allocations.reduce(
    (sum, allocation) =>
      addInr(
        sum,
        multiplyInr(allocation.takeKg * sellableRatio, allocation.price)
      ),
    0
  );

  const mandiGrossInr = multiplyInr(
    remainderSoldKg,
    mandiAvailable ? mandiPricePerKg : 0
  );

  const grossRevenue = addInr(directGrossInr, mandiGrossInr);

  const packagingExpenseInr = multiplyInr(
    directSoldKg,
    packagingCostPerKg
  );

  const mandiCommissionInr = percentOfInr(
    mandiGrossInr,
    commissionPercent
  );

  const sellingExpenses = addInr(
    packagingExpenseInr,
    mandiCommissionInr
  );

  const buyerDeliveryCostInr = allocations.reduce(
    (sum, allocation) => addInr(sum, allocation.deliveryCost),
    0
  );

  const remainderFreight =
    remainderMandiPhysicalKg > 0
      ? estimateFreight({
        from: farmLocation,
        to: farmLocation,
        quantityKg: remainderMandiPhysicalKg,
      })
      : { totalCost: 0 };

  const transportCost = addInr(
    buyerDeliveryCostInr,
    remainderFreight.totalCost
  );

  const deductions = addInr(sellingExpenses, transportCost);

  const netRevenue = subtractInr(grossRevenue, deductions);
  const netProceeds = subtractInr(netRevenue, productionCostInr);

  const corridors = allocations
    .filter((allocation) => !allocation.pickup)
    .map((allocation) => ({
      from: farmLocation,
      to: allocation.location,
      quantityKg: allocation.takeKg,
    }));

  const tempoPool =
    corridors.length >= 2 ? planTempoPool(corridors) : [];

  const totalPhysicalAllocated =
    totalDirectPhysicalKg + remainderMandiPhysicalKg;

  const valid =
    totalPhysicalAllocated <= maxAllowedKg + 1e-6 &&
    allocations.every(
      (allocation) => allocation.takeKg <= allocation.capacity + 1e-6
    );

  return {
    strategyId,
    strategyLabel,
    valid,

    allocations: allocations.map((allocation) => ({
      buyerName: allocation.buyerName,
      pricePerKg: roundInr(allocation.price),
      takeKg: Math.round(allocation.takeKg),
      location: allocation.location,
      pickup: allocation.pickup,
    })),

    directQtyKg: Math.round(totalDirectPhysicalKg),
    remainderMandiKg: Math.round(remainderMandiPhysicalKg),
    unsoldPhysicalKg: Math.round(unsoldPhysicalKg),
    soldKg: Math.round(totalSoldKg),

    spoilageLossKg: Math.round(
      Math.max(0, maxAllowedKg - totalSoldKg)
    ),

    grossRevenue,
    productionCost: roundInr(productionCostInr),
    transportCost,
    sellingExpenses,
    deductions,
    netRevenue,
    netProceeds,

    perKgRealization: perKgInr(netRevenue, totalSoldKg),

    netPerKgAfterProduction: perKgInr(
      netProceeds,
      totalSoldKg
    ),

    tempoPool,
  };
}

/**
 * Pure Split Optimizer.
 * Evaluates buyer allocation strategies without exceeding harvest,
 * committed-stock, or buyer-capacity limits.
 */
export function optimizeSplitAllocation({
  availableKg = 0,
  harvestedKg = null,
  committedKg = 0,
  sellableRatio = 1,
  offers = [],
  mandiPricePerKg = 0,
  commissionPercent = 6,
  packagingCostPerKg = 1.2,
  productionCost = 0,
  farmLocation = '',
} = {}) {
  const rawAvail = Math.max(0, Number(availableKg) || 0);

  const harvestedCap =
    harvestedKg !== null &&
      harvestedKg !== undefined &&
      Number(harvestedKg) > 0
      ? Math.max(
        0,
        Number(harvestedKg) -
        Math.max(0, Number(committedKg) || 0)
      )
      : rawAvail;

  const maxAllowedKg = Math.min(rawAvail, harvestedCap);

  const safeSellableRatio = Math.min(
    1,
    Math.max(0, Number(sellableRatio) || 0)
  );

  const safeMandiPrice = Math.max(0, Number(mandiPricePerKg) || 0);
  const safeProductionCost = roundInr(
    Math.max(0, Number(productionCost) || 0)
  );

  const validOffers = (Array.isArray(offers) ? offers : [])
    .filter(
      (offer) =>
        Number.isFinite(Number(offer.price)) &&
        Number(offer.price) > 0 &&
        Number.isFinite(Number(offer.capacity)) &&
        Number(offer.capacity) > 0
    )
    .sort((a, b) => b.effectiveUnit - a.effectiveUnit);

  const candidates = [];

  // Candidate 1: Greedy highest net-unit-price allocation.
  if (validOffers.length >= 1 && maxAllowedKg > 0) {
    candidates.push(
      evaluateCandidateAllocation({
        strategyId: 'greedy_best_unit',
        strategyLabel: 'Greedy Highest Net Price Split + Mandi Remainder',
        allocationsInput: validOffers,
        maxAllowedKg,
        sellableRatio: safeSellableRatio,
        mandiPricePerKg: safeMandiPrice,
        commissionPercent,
        packagingCostPerKg,
        productionCostInr: safeProductionCost,
        farmLocation,
      })
    );
  }

  // Candidate 2: Diversified buyer allocation.
  if (validOffers.length >= 2 && maxAllowedKg > 0) {
    const cappedPlan = validOffers.map((offer, index) =>
      index === 0
        ? {
          ...offer,
          requestedKg: Math.min(
            offer.capacity,
            Math.round(maxAllowedKg * 0.7)
          ),
        }
        : offer
    );

    candidates.push(
      evaluateCandidateAllocation({
        strategyId: 'diversified_70_30',
        strategyLabel: 'Diversified Buyer Split (70% First-Buyer Cap)',
        allocationsInput: cappedPlan,
        maxAllowedKg,
        sellableRatio: safeSellableRatio,
        mandiPricePerKg: safeMandiPrice,
        commissionPercent,
        packagingCostPerKg,
        productionCostInr: safeProductionCost,
        farmLocation,
      })
    );
  }

  // Candidate 3: Best single buyer plus mandi remainder.
  if (validOffers.length >= 1 && maxAllowedKg > 0) {
    candidates.push(
      evaluateCandidateAllocation({
        strategyId: 'single_best_plus_mandi',
        strategyLabel: 'Top Single Buyer + Mandi Remainder',
        allocationsInput: [validOffers[0]],
        maxAllowedKg,
        sellableRatio: safeSellableRatio,
        mandiPricePerKg: safeMandiPrice,
        commissionPercent,
        packagingCostPerKg,
        productionCostInr: safeProductionCost,
        farmLocation,
      })
    );
  }

  // Candidate 4: Mandi baseline only when a benchmark exists.
  if (maxAllowedKg > 0 && safeMandiPrice > 0) {
    candidates.push(
      evaluateCandidateAllocation({
        strategyId: 'mandi_baseline',
        strategyLabel: '100% Mandi Baseline',
        allocationsInput: [],
        maxAllowedKg,
        sellableRatio: safeSellableRatio,
        mandiPricePerKg: safeMandiPrice,
        commissionPercent,
        packagingCostPerKg,
        productionCostInr: safeProductionCost,
        farmLocation,
      })
    );
  }

  const validCandidates = candidates.filter(
    (candidate) => candidate.valid
  );

  const multiBuyerValid = validCandidates.filter(
    (candidate) => candidate.allocations.length >= 2
  );

  const bestMultiBuyer =
    [...multiBuyerValid].sort(
      (a, b) => b.netProceeds - a.netProceeds
    )[0] || null;

  const bestOverall =
    [...validCandidates].sort(
      (a, b) => b.netProceeds - a.netProceeds
    )[0] || null;

  return {
    maxAllowedKg: Math.round(maxAllowedKg),
    candidatesEvaluated: validCandidates.length,
    candidates: validCandidates,
    bestMultiBuyerSplit: bestMultiBuyer,
    bestScenario: bestOverall,
    harvestCeilingRespected: validCandidates.every(
      (candidate) => candidate.valid
    ),
  };
}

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
 * Evaluate a single candidate buyer-allocation plan in exact INR paise precision.
 * Strictly enforces that total physical allocation never exceeds maxAllowedKg
 * (harvested - committed, clamped to available) and each lot <= buyer capacity.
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

  const totalDirectPhysicalKg = allocations.reduce((sum, a) => sum + a.takeKg, 0);
  const remainderMandiPhysicalKg = Math.max(0, maxAllowedKg - totalDirectPhysicalKg);

  const directSoldKg = totalDirectPhysicalKg * sellableRatio;
  const remainderSoldKg = remainderMandiPhysicalKg * sellableRatio;
  const totalSoldKg = directSoldKg + remainderSoldKg;

  const directGrossInr = allocations.reduce(
    (sum, a) => addInr(sum, multiplyInr(a.takeKg * sellableRatio, a.price)),
    0
  );
  const mandiGrossInr = multiplyInr(remainderSoldKg, mandiPricePerKg);
  const grossRevenue = addInr(directGrossInr, mandiGrossInr);

  const packagingExpenseInr = multiplyInr(directSoldKg, packagingCostPerKg);
  const mandiCommissionInr = percentOfInr(mandiGrossInr, commissionPercent);
  const sellingExpenses = addInr(packagingExpenseInr, mandiCommissionInr);

  const buyerDeliveryCostInr = allocations.reduce(
    (sum, a) => addInr(sum, a.deliveryCost),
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
  const transportCost = addInr(buyerDeliveryCostInr, remainderFreight.totalCost);

  const deductions = addInr(sellingExpenses, transportCost);
  const netRevenue = subtractInr(grossRevenue, deductions);
  const netProceeds = subtractInr(netRevenue, productionCostInr);

  const corridors = allocations
    .filter((a) => !a.pickup)
    .map((a) => ({ from: farmLocation, to: a.location, quantityKg: a.takeKg }));
  const tempoPool = corridors.length >= 2 ? planTempoPool(corridors) : [];

  const totalPhysicalAllocated = totalDirectPhysicalKg + remainderMandiPhysicalKg;
  const valid =
    totalPhysicalAllocated <= maxAllowedKg + 1e-6 &&
    allocations.every((a) => a.takeKg <= a.capacity + 1e-6);

  return {
    strategyId,
    strategyLabel,
    valid,
    allocations: allocations.map((a) => ({
      buyerName: a.buyerName,
      pricePerKg: roundInr(a.price),
      takeKg: Math.round(a.takeKg),
      location: a.location,
      pickup: a.pickup,
    })),
    directQtyKg: Math.round(totalDirectPhysicalKg),
    remainderMandiKg: Math.round(remainderMandiPhysicalKg),
    soldKg: Math.round(totalSoldKg),
    spoilageLossKg: Math.round(Math.max(0, maxAllowedKg - totalSoldKg)),
    grossRevenue,
    productionCost: roundInr(productionCostInr),
    transportCost,
    sellingExpenses,
    deductions,
    netRevenue,
    netProceeds,
    perKgRealization: perKgInr(netRevenue, totalSoldKg),
    netPerKgAfterProduction: perKgInr(netProceeds, totalSoldKg),
    tempoPool,
  };
}

/**
 * Pure Split Optimizer.
 * Evaluates multiple valid quantity allocation strategies across buyer offers and mandi
 * without ever exceeding harvested - committed stock or buyer capacities.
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
    harvestedKg !== null && harvestedKg !== undefined && Number(harvestedKg) > 0
      ? Math.max(0, Number(harvestedKg) - Math.max(0, Number(committedKg) || 0))
      : rawAvail;
  const maxAllowedKg = Math.min(rawAvail, harvestedCap);

  const validOffers = (Array.isArray(offers) ? offers : [])
    .filter((o) => Number(o.price) > 0 && Number(o.capacity) > 0)
    .sort((a, b) => b.effectiveUnit - a.effectiveUnit);

  const candidates = [];

  // Candidate 1: Greedy highest net-unit-price first across all buyers + mandi remainder
  if (validOffers.length >= 1 && maxAllowedKg > 0) {
    candidates.push(
      evaluateCandidateAllocation({
        strategyId: 'greedy_best_unit',
        strategyLabel: 'Greedy Highest Net Price Split + Mandi Remainder',
        allocationsInput: validOffers,
        maxAllowedKg,
        sellableRatio,
        mandiPricePerKg,
        commissionPercent,
        packagingCostPerKg,
        productionCostInr: productionCost,
        farmLocation,
      })
    );
  }

  // Candidate 2: Best single direct buyer capped at 70% of stock + secondary buyers (promotes buyer diversification)
  if (validOffers.length >= 2 && maxAllowedKg > 0) {
    const cappedPlan = validOffers.map((o, idx) =>
      idx === 0 ? { ...o, requestedKg: Math.min(o.capacity, Math.round(maxAllowedKg * 0.7)) } : o
    );
    candidates.push(
      evaluateCandidateAllocation({
        strategyId: 'diversified_70_30',
        strategyLabel: 'Diversified 70/30 Multi-Buyer Split',
        allocationsInput: cappedPlan,
        maxAllowedKg,
        sellableRatio,
        mandiPricePerKg,
        commissionPercent,
        packagingCostPerKg,
        productionCostInr: productionCost,
        farmLocation,
      })
    );
  }

  // Candidate 3: Single best buyer + mandi remainder
  if (validOffers.length >= 1 && maxAllowedKg > 0) {
    candidates.push(
      evaluateCandidateAllocation({
        strategyId: 'single_best_plus_mandi',
        strategyLabel: 'Top Single Buyer + Mandi Remainder',
        allocationsInput: [validOffers[0]],
        maxAllowedKg,
        sellableRatio,
        mandiPricePerKg,
        commissionPercent,
        packagingCostPerKg,
        productionCostInr: productionCost,
        farmLocation,
      })
    );
  }

  // Candidate 4: 100% Mandi Baseline
  if (maxAllowedKg > 0 && mandiPricePerKg > 0) {
    candidates.push(
      evaluateCandidateAllocation({
        strategyId: 'mandi_baseline',
        strategyLabel: '100% Mandi Baseline',
        allocationsInput: [],
        maxAllowedKg,
        sellableRatio,
        mandiPricePerKg,
        commissionPercent,
        packagingCostPerKg,
        productionCostInr: productionCost,
        farmLocation,
      })
    );
  }

  const validCandidates = candidates.filter((c) => c.valid);
  const multiBuyerValid = validCandidates.filter((c) => c.allocations.length >= 2);
  const bestMultiBuyer =
    [...multiBuyerValid].sort((a, b) => b.netRevenue - a.netRevenue)[0] || null;
  const bestOverall =
    [...validCandidates].sort((a, b) => b.netRevenue - a.netRevenue)[0] || null;

  return {
    maxAllowedKg: Math.round(maxAllowedKg),
    candidatesEvaluated: validCandidates.length,
    candidates: validCandidates,
    bestMultiBuyerSplit: bestMultiBuyer,
    bestScenario: bestOverall,
    harvestCeilingRespected: true,
  };
}

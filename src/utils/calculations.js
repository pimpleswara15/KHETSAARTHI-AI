/**
 * Compatible frontend calculation wrappers backed directly by the shared pure engine (src/engine).
 * Avoids duplicated business formulas between React client and Express backend.
 */

import {
  addInr,
  analyzeSurplusRescue,
  calculateDemandEstimate as sharedDemandEstimate,
  multiplyInr,
  roundInr,
  subtractInr,
} from '../engine/index.js';

export function calculateSurplusAnalysis({
  harvestedQty = 0,
  availableQty = 0,
  committedQty = 0,
  expectedDemand = 0,
  estimatedPricePerKg = 0,
}) {
  const harvested = Math.max(0, Number(harvestedQty) || 0);
  const rawAvailable = Math.max(0, Number(availableQty) || 0);
  const committed = Math.max(0, Number(committedQty) || 0);
  const demand = Math.max(0, Number(expectedDemand) || 0);
  const price = Math.max(0, Number(estimatedPricePerKg) || 0);

  const maxRemainingFromHarvest = harvested > 0 ? Math.max(0, harvested - committed) : rawAvailable;
  const effectiveAvailable = Math.min(rawAvailable, maxRemainingFromHarvest);
  const potentialSurplus = Math.max(0, effectiveAvailable - demand);
  const valueAtRisk = roundInr(multiplyInr(potentialSurplus, price));

  let riskLevel = 'low';
  if (effectiveAvailable > 0) {
    const ratio = potentialSurplus / effectiveAvailable;
    if (ratio >= 0.35) riskLevel = 'high';
    else if (ratio >= 0.15) riskLevel = 'medium';
  }

  return {
    effectiveAvailable,
    committed,
    expectedDemand: demand,
    potentialSurplus,
    potentialUnsold: potentialSurplus,
    valueAtRisk,
    riskLevel,
  };
}

export function calculateDemandEstimate(params) {
  return sharedDemandEstimate(params);
}

export function calculateSellingScenario({
  quantityToSell = 0,
  sellingPrice = 0,
  productionCost = 0,
  transportCost = 0,
  otherSellingCost = 0,
  sellingCost = 0,
}) {
  const qty = Math.max(0, Number(quantityToSell) || 0);
  const price = Math.max(0, Number(sellingPrice) || 0);
  const prodCost = roundInr(Math.max(0, Number(productionCost) || 0));
  const transCost = roundInr(Math.max(0, Number(transportCost) || 0));
  const otherCost = roundInr(Math.max(0, Number(otherSellingCost) || 0));
  const legacySellCost = roundInr(Math.max(0, Number(sellingCost) || 0));

  const combinedSellingCost =
    addInr(transCost, otherCost) > 0 ? addInr(transCost, otherCost) : legacySellCost;
  const grossRevenue = multiplyInr(qty, price);
  const totalExpenses = addInr(prodCost, combinedSellingCost);
  const netProfit = subtractInr(grossRevenue, totalExpenses);
  const marginPercent = grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 1000) / 10 : 0;

  return {
    qty,
    price,
    grossRevenue,
    totalExpenses,
    netProfit,
    marginPercent,
  };
}

export function computeFarmPortfolioSummary(farmerCrops = [], marketPrices = []) {
  if (!Array.isArray(farmerCrops) || farmerCrops.length === 0) {
    return {
      totalAvailableKg: 0,
      totalPotentialSurplusKg: 0,
      totalValueAtRisk: 0,
      estimatedStockValue: 0,
      flaggedCrop: null,
      highestSurplusKg: 0,
    };
  }

  const adapted = farmerCrops.map((crop) => ({
    _id: crop.id,
    cropName: crop.cropName,
    category: crop.category,
    harvestDate: crop.harvestDate,
    harvestedQuantity: crop.harvestedQtyKg,
    committedQuantity: crop.committedQtyKg || 0,
    availableQuantity: crop.availableQtyKg,
    unit: crop.unit || 'kg',
    expectedSellingPrice: crop.sellingPricePerKg,
    availabilityStatus: crop.status || 'Available',
  }));

  const surplusResult = analyzeSurplusRescue(adapted, []);
  let flaggedCrop = null;
  let highestSurplusKg = 0;

  for (const item of surplusResult.items) {
    if (item.potentialUnsoldKg > highestSurplusKg) {
      highestSurplusKg = item.potentialUnsoldKg;
      flaggedCrop = {
        cropName: item.cropName,
        surplusKg: item.potentialUnsoldKg,
        valueAtRisk: item.estimatedValueAtRisk,
      };
    }
  }

  const estimatedStockValue = farmerCrops.reduce(
    (sum, crop) => addInr(sum, multiplyInr(crop.availableQtyKg || 0, crop.sellingPricePerKg || 0)),
    0
  );

  if (marketPrices.length > 0 && highestSurplusKg === 0) {
    for (const crop of farmerCrops) {
      const m = marketPrices.find((mp) => mp.crop === crop.cropName);
      const exp7d = (m ? m.baselineDailyDemandKg : 90) * 7;
      const calc = calculateSurplusAnalysis({
        harvestedQty: crop.harvestedQtyKg,
        availableQty: crop.availableQtyKg,
        committedQty: crop.committedQtyKg || 0,
        expectedDemand: exp7d,
        estimatedPricePerKg: crop.sellingPricePerKg,
      });
      if (calc.potentialSurplus > highestSurplusKg) {
        highestSurplusKg = calc.potentialSurplus;
        flaggedCrop = {
          cropName: crop.cropName,
          surplusKg: calc.potentialSurplus,
          valueAtRisk: calc.valueAtRisk,
        };
      }
    }
  }

  return {
    totalAvailableKg: surplusResult.summary.totalAvailableKg,
    totalPotentialSurplusKg: surplusResult.summary.totalPotentialUnsoldKg,
    totalValueAtRisk: surplusResult.summary.totalEstimatedValueAtRisk,
    estimatedStockValue,
    flaggedCrop,
    highestSurplusKg,
  };
}

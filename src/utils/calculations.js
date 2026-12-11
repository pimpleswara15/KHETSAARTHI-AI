/**
 * Pure calculation utilities for BachatAI intelligence tools.
 * Note: All outputs are deterministic calculations from user inputs and clearly labelled demo benchmarks.
 */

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

  // Never double-count committed produce as available stock
  const maxRemainingFromHarvest = harvested > 0 ? Math.max(0, harvested - committed) : rawAvailable;
  const effectiveAvailable = Math.min(rawAvailable, maxRemainingFromHarvest);

  const potentialSurplus = Math.max(0, effectiveAvailable - demand);
  const potentialUnsold = potentialSurplus;
  const valueAtRisk = potentialSurplus * price;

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
    potentialUnsold,
    valueAtRisk,
    riskLevel,
  };
}

export function calculateDemandEstimate({
  availableQty = 0,
  baselineDailyDemand = 120,
  periodDays = 7,
  seasonalFactor = 1,
}) {
  const available = Math.max(0, Number(availableQty) || 0);
  const days = Math.max(1, Number(periodDays) || 1);
  const estimatedDemand = Math.round(baselineDailyDemand * days * seasonalFactor);
  const potentialOversupply = Math.max(0, available - estimatedDemand);
  const recommendedSellQty = Math.min(available, estimatedDemand);

  return {
    estimatedDemand,
    potentialOversupply,
    recommendedSellQty,
    coveragePercent: available > 0 ? Math.min(100, Math.round((recommendedSellQty / available) * 100)) : 0,
  };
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
  const prodCost = Math.max(0, Number(productionCost) || 0);
  const transCost = Math.max(0, Number(transportCost) || 0);
  const otherCost = Math.max(0, Number(otherSellingCost) || 0);
  const legacySellCost = Math.max(0, Number(sellingCost) || 0);

  const combinedSellingCost = transCost + otherCost > 0 ? transCost + otherCost : legacySellCost;
  const grossRevenue = qty * price;
  const totalExpenses = prodCost + combinedSellingCost;
  const netProfit = grossRevenue - totalExpenses;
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

/**
 * Deterministic farm-wide surplus & potential revenue summary derived directly from My Farm crops.
 */
export function computeFarmPortfolioSummary(farmerCrops = [], marketPrices = []) {
  return farmerCrops.reduce(
    (acc, crop) => {
      const avail = Math.max(0, Number(crop.availableQtyKg) || 0);
      const price = Math.max(0, Number(crop.sellingPricePerKg) || 0);
      const marketMatch = marketPrices.find((m) => m.crop === crop.cropName);
      const dailyBaseline = marketMatch ? marketMatch.baselineDailyDemandKg : 90;
      const expected7dDemand = dailyBaseline * 7;

      const surplusInfo = calculateSurplusAnalysis({
        harvestedQty: crop.harvestedQtyKg,
        availableQty: avail,
        committedQty: crop.committedQtyKg || 0,
        expectedDemand: expected7dDemand,
        estimatedPricePerKg: price,
      });

      return {
        totalAvailableKg: acc.totalAvailableKg + avail,
        totalPotentialSurplusKg: acc.totalPotentialSurplusKg + surplusInfo.potentialSurplus,
        totalValueAtRisk: acc.totalValueAtRisk + surplusInfo.valueAtRisk,
        estimatedStockValue: acc.estimatedStockValue + avail * price,
        flaggedCrop:
          surplusInfo.potentialSurplus > acc.highestSurplusKg
            ? {
                cropName: crop.cropName,
                surplusKg: surplusInfo.potentialSurplus,
                valueAtRisk: surplusInfo.valueAtRisk,
              }
            : acc.flaggedCrop,
        highestSurplusKg: Math.max(acc.highestSurplusKg, surplusInfo.potentialSurplus),
      };
    },
    {
      totalAvailableKg: 0,
      totalPotentialSurplusKg: 0,
      totalValueAtRisk: 0,
      estimatedStockValue: 0,
      flaggedCrop: null,
      highestSurplusKg: 0,
    }
  );
}

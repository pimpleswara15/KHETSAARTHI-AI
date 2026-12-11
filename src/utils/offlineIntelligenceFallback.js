import { DEMO_MARKET_PRICES } from '../data/demoMarketPrices';

/**
 * Pure client-side fallback ONLY for explicit Offline UI Preview mode
 * (when user has not signed in to the MongoDB backend).
 */
export function buildOfflineIntelligenceOverview({ farmerCrops = [], buyers = [], enquiries = [], farmerProfile = {} }) {
  const today = new Date();

  const demandItems = farmerCrops.map((crop) => {
    const cropKey = String(crop.cropName || '').toLowerCase();
    const matchedBuyers = buyers.filter((b) =>
      (b.requiredCrops || []).some((rc) => rc.toLowerCase() === cropKey)
    );
    const buyerDemandKg = matchedBuyers.reduce((s, b) => s + (Number(b.requiredQuantityKg) || 0), 0);
    const bench = DEMO_MARKET_PRICES.find((m) => m.crop.toLowerCase() === cropKey);
    const benchWeeklyKg = bench ? bench.baselineDailyDemandKg * 7 : null;
    const trend =
      buyerDemandKg >= (crop.availableQtyKg || 0) * 0.85
        ? 'rising'
        : bench?.trend === 'down'
        ? 'falling'
        : 'stable';
    const buyerInterestLevel =
      matchedBuyers.length >= 2 ? 'strong' : matchedBuyers.length === 1 ? 'moderate' : 'weak';

    return {
      cropId: crop.id,
      cropName: crop.cropName,
      category: crop.category,
      availableQtyKg: Number(crop.availableQtyKg) || 0,
      unit: crop.unit || 'kg',
      trend,
      buyerInterestLevel,
      matchingBuyersCount: matchedBuyers.length,
      platformBuyerDemandKg: buyerDemandKg,
      benchmarkWeeklyDemandKg: benchWeeklyKg,
      confidencePercent: matchedBuyers.length > 0 || bench ? 68 : null,
      confidenceNote:
        matchedBuyers.length > 0 || bench
          ? 'Offline preview coverage score (demo records only).'
          : 'Insufficient demo buyer/benchmark data for confidence score.',
      reason: `${matchedBuyers.length} demo buyer(s) seek ~${buyerDemandKg} kg.`,
      dataSource: 'Offline UI Preview Demo Records',
      lastUpdated: '2026-12-11',
    };
  });

  const surplusItems = farmerCrops.map((crop) => {
    const avail = Number(crop.availableQtyKg) || 0;
    const harvested = Number(crop.harvestedQtyKg) || avail;
    const committed = Number(crop.committedQtyKg) || 0;
    const effectiveAvail = Math.min(avail, Math.max(0, harvested - committed));
    const cropKey = String(crop.cropName || '').toLowerCase();
    const matchedBuyers = buyers.filter((b) =>
      (b.requiredCrops || []).some((rc) => rc.toLowerCase() === cropKey)
    );
    const buyerDemandKg = matchedBuyers.reduce((s, b) => s + (Number(b.requiredQuantityKg) || 0), 0);
    const bench = DEMO_MARKET_PRICES.find((m) => m.crop.toLowerCase() === cropKey);
    const expDemand = bench ? Math.round((buyerDemandKg + bench.baselineDailyDemandKg * 7) / 2) : buyerDemandKg;
    const potentialUnsoldKg = Math.max(0, effectiveAvail - expDemand);
    const riskLevel =
      potentialUnsoldKg > effectiveAvail * 0.35
        ? 'High Risk'
        : potentialUnsoldKg > 0 || matchedBuyers.length === 0
        ? 'Medium Risk'
        : 'Low Risk';
    const ageDays = crop.harvestDate
      ? Math.max(0, Math.floor((today - new Date(crop.harvestDate)) / 86400000))
      : 0;

    return {
      cropId: crop.id,
      cropName: crop.cropName,
      category: crop.category,
      harvestedQtyKg: harvested,
      committedQtyKg: committed,
      availableQtyKg: effectiveAvail,
      harvestAgeDays: ageDays,
      perishabilityTier: crop.category === 'Leafy Greens' || crop.cropName === 'Tomato' ? 'high' : 'medium',
      expectedDemandKg: expDemand,
      matchingBuyersCount: matchedBuyers.length,
      potentialUnsoldKg,
      estimatedValueAtRisk: Math.round(potentialUnsoldKg * (Number(crop.sellingPricePerKg) || 0)),
      riskLevel,
      needsSellingPriority: riskLevel !== 'Low Risk',
      reasons: [
        potentialUnsoldKg > 0
          ? `${potentialUnsoldKg} kg exceeds demo short-term demand (${expDemand} kg).`
          : 'Available stock aligns with demo buyer demand.',
      ],
      recommendedActions:
        riskLevel === 'Low Risk'
          ? ['Monitor buyer enquiries']
          : ['Contact matching buyers', 'Divide large lots into smaller quantities', 'Offer a suitable discount'],
    };
  });

  const matches = [];
  for (const crop of farmerCrops) {
    if ((Number(crop.availableQtyKg) || 0) <= 0) continue;
    for (const buyer of buyers) {
      const hasCrop = (buyer.requiredCrops || []).some(
        (rc) => rc.toLowerCase() === String(crop.cropName || '').toLowerCase()
      );
      if (!hasCrop) continue;
      const sameCity =
        farmerProfile?.location &&
        buyer.location?.toLowerCase().includes(farmerProfile.location.split(',')[0].trim().toLowerCase());
      const score = Math.min(100, 45 + 20 + (sameCity ? 20 : 10) + 10);
      matches.push({
        matchKey: `${crop.id}_${buyer.id}`,
        cropId: crop.id,
        cropName: crop.cropName,
        cropAvailableQtyKg: Number(crop.availableQtyKg) || 0,
        cropAskingPricePerKg: Number(crop.sellingPricePerKg) || 0,
        buyerProfileId: buyer.id,
        businessName: `${buyer.businessName} (Demo)`,
        businessType: buyer.businessType,
        businessLocation: buyer.location,
        interestedCrops: buyer.requiredCrops,
        requiredQuantityKg: buyer.requiredQuantityKg,
        matchPercentage: score,
        quantityCompatibility:
          buyer.requiredQuantityKg >= (crop.availableQtyKg || 0) * 0.7 ? 'Strong Full-Lot Fit' : 'Partial-Lot Compatible',
        reasons: [`Seeks ${crop.cropName}`, `Located in ${buyer.location}`],
      });
    }
  }
  matches.sort((a, b) => b.matchPercentage - a.matchPercentage);

  const clockItems = surplusItems
    .map((item) => {
      const score = Math.min(100, (item.perishabilityTier === 'high' ? 50 : 30) + item.harvestAgeDays * 5);
      return {
        cropId: item.cropId,
        cropName: item.cropName,
        category: item.category,
        availableQtyKg: item.availableQtyKg,
        daysSinceHarvest: item.harvestAgeDays,
        perishabilityTier: item.perishabilityTier,
        priorityScore: item.availableQtyKg > 0 ? score : 0,
        priorityLevel: score >= 70 ? 'High Priority' : score >= 45 ? 'Moderate Priority' : 'Standard Priority',
        factors: [`${item.harvestAgeDays} day(s) since harvest`, `${item.availableQtyKg} kg uncommitted`],
        recommendedNextAction: item.recommendedActions[0] || 'Review buyers',
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const completedEnqs = enquiries.filter((e) => e.status === 'Completed');
  const actualRev = completedEnqs.reduce(
    (s, e) => s + (Number(e.requestedQtyKg) || 0) * (Number(e.proposedPricePerKg) || 0),
    0
  );
  const prodSold = Math.max(
    farmerCrops.reduce((s, c) => s + (Number(c.committedQtyKg) || 0), 0),
    completedEnqs.reduce((s, e) => s + (Number(e.requestedQtyKg) || 0), 0)
  );
  const remKg = farmerCrops.reduce((s, c) => s + (Number(c.availableQtyKg) || 0), 0);
  const estOpp = Math.round(
    farmerCrops.reduce((s, c) => s + (Number(c.availableQtyKg) || 0) * (Number(c.sellingPricePerKg) || 0), 0)
  );

  return {
    demandRadar: {
      items: demandItems,
      strongInterestCrops: demandItems.filter((i) => i.buyerInterestLevel === 'strong').map((i) => i.cropName),
      weakDemandCrops: demandItems.filter((i) => i.buyerInterestLevel === 'weak' || i.trend === 'falling').map((i) => i.cropName),
      dataSource: 'Offline UI Preview Demo Records',
      lastUpdated: '2026-12-11',
      disclaimer: 'Offline UI Preview uses local demo data. Sign in to compute analytics from MongoDB Atlas.',
    },
    surplusRescue: {
      items: surplusItems,
      summary: {
        totalAvailableKg: remKg,
        totalCommittedKg: prodSold,
        totalPotentialUnsoldKg: surplusItems.reduce((s, i) => s + i.potentialUnsoldKg, 0),
        totalEstimatedValueAtRisk: surplusItems.reduce((s, i) => s + i.estimatedValueAtRisk, 0),
        highRiskCount: surplusItems.filter((i) => i.riskLevel === 'High Risk').length,
        mediumRiskCount: surplusItems.filter((i) => i.riskLevel === 'Medium Risk').length,
        lowRiskCount: surplusItems.filter((i) => i.riskLevel === 'Low Risk').length,
      },
      disclaimer: 'Offline preview estimates only — sign in for live persisted intelligence.',
    },
    buyerMatches: { matches, byCrop: [], note: 'Demo buyer matches (Offline UI Preview).' },
    harvestClock: {
      items: clockItems,
      topPriorityCrop: clockItems.find((i) => i.availableQtyKg > 0) || null,
      disclaimer: 'Displays estimated selling priority — never an exact guaranteed shelf-life countdown.',
    },
    profitLeaks: {
      leaks: surplusItems
        .filter((s) => s.potentialUnsoldKg > 0)
        .map((s) => ({
          id: `offline-leak-${s.cropId}`,
          cropId: s.cropId,
          cropName: s.cropName,
          issue: 'Potential Unsold Stock Exposure (Demo)',
          severity: s.riskLevel === 'High Risk' ? 'High' : 'Medium',
          estimatedFinancialImpact: s.estimatedValueAtRisk,
          impactLabel: `~₹${s.estimatedValueAtRisk} hypothetical exposure`,
          reason: s.reasons[0],
          recommendedAction: s.recommendedActions[0],
        })),
      totalCalculableExposure: surplusItems.reduce((s, i) => s + i.estimatedValueAtRisk, 0),
      disclaimer: 'Offline preview estimates only.',
    },
    impactMeter: {
      actualMetrics: {
        produceSoldKg: prodSold,
        actualRevenue: actualRev,
        completedTransactionsCount: completedEnqs.length,
        recordedWasteReductionKg: 0,
        evidenceNote: 'Offline preview mode.',
      },
      estimatedOpportunityMetrics: {
        produceRemainingKg: remKg,
        potentialSurplusAddressedKg: 0,
        estimatedRevenueOpportunity: estOpp,
        activeEnquiriesCount: enquiries.filter((e) => e.status === 'Pending' || e.status === 'Accepted').length,
        estimateNote: 'Uncommitted stock × asking price (not realised income).',
      },
    },
    recentLogs: [],
    copilotStatus: { externalLlmConfigured: false, mode: 'deterministic_engine' },
  };
}

import mongoose from 'mongoose';
import Crop from '../models/Crop.js';
import FarmerProfile from '../models/FarmerProfile.js';
import BuyerProfile from '../models/BuyerProfile.js';
import Enquiry from '../models/Enquiry.js';
import AnalysisLog from '../models/AnalysisLog.js';
import { DEMO_HISTORICAL_BENCHMARKS, normalizeCropRecord } from '../services/intelligence/cropNormalization.js';
import { analyzeDemandRadar } from '../services/intelligence/demandRadarService.js';
import { analyzeSurplusRescue } from '../services/intelligence/surplusRescueService.js';
import { simulateSellingScenarios, runWhatIfLab } from '../services/intelligence/priceSimulatorService.js';
import { matchBuyersForCrops } from '../services/intelligence/buyerMatchingService.js';
import { analyzeHarvestClock } from '../services/intelligence/harvestClockService.js';
import { adviseNegotiation } from '../services/intelligence/negotiationCoachService.js';
import { detectProfitLeaks } from '../services/intelligence/profitLeakService.js';
import { calculateImpactMeter } from '../services/intelligence/impactMeterService.js';
import { askBachatCopilot } from '../services/intelligence/copilotService.js';
import { buildSellingPlan } from '../../src/engine/economics.js';

async function loadFarmerIntelligenceBundle(user, options = {}) {
  const [farmerProfile, crops, buyerProfiles, enquiries] = await Promise.all([
    FarmerProfile.findOne({ userId: user._id }).lean(),
    Crop.find({ farmerId: user._id }).sort({ createdAt: -1 }).lean(),
    // Select ONLY non-sensitive public business discovery fields
    BuyerProfile.find({})
      .select('_id userId businessName businessType businessLocation interestedCrops requiredQuantity')
      .lean(),
    Enquiry.find({ farmerId: user._id }).sort({ createdAt: -1 }).lean(),
  ]);

  const demandRadar = analyzeDemandRadar(crops, buyerProfiles);
  const surplusRescue = analyzeSurplusRescue(crops, buyerProfiles);
  const buyerMatches = matchBuyersForCrops(crops, buyerProfiles, farmerProfile || {});
  const harvestClock = analyzeHarvestClock(crops);
  const profitLeaks = detectProfitLeaks({
    crops,
    buyerProfiles,
    holdingCostPerDay: options.holdingCostPerDay || 0,
    holdingDaysAssumed: options.holdingDaysAssumed || 3,
  });
  const impactMeter = calculateImpactMeter({
    crops,
    enquiries,
    surplusItems: surplusRescue.items,
  });
  const sellingPlan = buildSellingPlan({
    crops,
    buyerProfiles,
    farmerLocation: farmerProfile?.farmLocation || '',
    useSnapshotOffers: false,
  });

  return {
    farmerProfile,
    crops,
    buyerProfiles,
    enquiries,
    demandRadar,
    surplusRescue,
    buyerMatches,
    harvestClock,
    profitLeaks,
    impactMeter,
    sellingPlan,
  };
}

async function resolveOwnedCrop(cropId, farmerUserId) {
  if (!cropId) return null;
  if (!mongoose.Types.ObjectId.isValid(cropId)) {
    throw Object.assign(new Error('Invalid cropId provided.'), { statusCode: 400 });
  }
  const crop = await Crop.findById(cropId).lean();
  if (!crop) {
    throw Object.assign(new Error('Crop record not found.'), { statusCode: 404 });
  }
  if (crop.farmerId.toString() !== farmerUserId.toString()) {
    throw Object.assign(new Error('Forbidden: you can analyse only your own crop records.'), {
      statusCode: 403,
    });
  }
  return crop;
}

export async function getIntelligenceOverview(req, res, next) {
  try {
    const bundle = await loadFarmerIntelligenceBundle(req.user);
    const recentLogs = await AnalysisLog.find({ farmerId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(12)
      .lean();

    return res.status(200).json({
      success: true,
      message: 'BachatAI farmer intelligence overview retrieved',
      data: {
        demandRadar: bundle.demandRadar,
        surplusRescue: bundle.surplusRescue,
        buyerMatches: bundle.buyerMatches,
        harvestClock: bundle.harvestClock,
        profitLeaks: bundle.profitLeaks,
        impactMeter: bundle.impactMeter,
        sellingPlan: bundle.sellingPlan,
        benchmarks: DEMO_HISTORICAL_BENCHMARKS,
        recentLogs,
        copilotStatus: {
          externalLlmConfigured: Boolean(process.env.AI_API_KEY?.trim()),
          mode: process.env.AI_API_KEY?.trim() ? 'external_llm' : 'deterministic_engine',
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getDemandRadar(req, res, next) {
  try {
    const bundle = await loadFarmerIntelligenceBundle(req.user);
    return res.status(200).json({
      success: true,
      message: 'AI Demand Radar analysis completed',
      data: bundle.demandRadar,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getSurplusRescue(req, res, next) {
  try {
    const bundle = await loadFarmerIntelligenceBundle(req.user);
    return res.status(200).json({
      success: true,
      message: 'Surplus Rescue analysis completed',
      data: bundle.surplusRescue,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getHarvestClock(req, res, next) {
  try {
    const crops = await Crop.find({ farmerId: req.user._id }).sort({ harvestDate: 1 }).lean();
    const data = analyzeHarvestClock(crops);
    return res.status(200).json({
      success: true,
      message: 'Harvest Survival Clock priorities calculated',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getBuyerMatches(req, res, next) {
  try {
    const bundle = await loadFarmerIntelligenceBundle(req.user);
    return res.status(200).json({
      success: true,
      message: 'Buyer matching recommendations retrieved',
      data: bundle.buyerMatches,
    });
  } catch (err) {
    return next(err);
  }
}

export async function postPriceSimulator(req, res, next) {
  try {
    const {
      cropId,
      availableQtyKg,
      askingPricePerKg,
      proposedPricePerKg,
      wait3DayPricePerKg,
      wait5DayPricePerKg,
      discountPercent,
      discountPricePerKg,
      productionCost,
      transportCost,
      additionalHoldingCost,
      estimatedUnsoldKg,
      wait3UnsoldKg,
      wait5UnsoldKg,
      discountUnsoldKg,
      saveLog = false,
    } = req.body;

    let ownedCrop = null;
    if (cropId) {
      ownedCrop = await resolveOwnedCrop(cropId, req.user._id);
    }

    const norm = ownedCrop ? normalizeCropRecord(ownedCrop) : null;
    const resolvedQty =
      availableQtyKg !== undefined && availableQtyKg !== ''
        ? Number(availableQtyKg)
        : norm?.effectiveAvailableKg ?? 0;
    const resolvedPrice =
      askingPricePerKg !== undefined && askingPricePerKg !== ''
        ? Number(askingPricePerKg)
        : norm?.unitPricePerKg ?? 0;

    if (
      Number.isNaN(resolvedQty) ||
      resolvedQty < 0 ||
      Number.isNaN(resolvedPrice) ||
      resolvedPrice < 0 ||
      Number(productionCost) < 0 ||
      Number(transportCost) < 0 ||
      Number(additionalHoldingCost) < 0 ||
      Number(estimatedUnsoldKg) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Quantities, prices, and costs cannot be negative or invalid.',
      });
    }

    const result = simulateSellingScenarios({
      cropName: ownedCrop?.cropName || req.body.cropName || 'Selected Crop',
      availableQtyKg: resolvedQty,
      askingPricePerKg: resolvedPrice,
      proposedPricePerKg,
      wait3DayPricePerKg,
      wait5DayPricePerKg,
      discountPercent,
      discountPricePerKg,
      productionCost:
        productionCost !== undefined && productionCost !== ''
          ? Number(productionCost)
          : norm?.estimatedProductionCost ?? 0,
      transportCost,
      additionalHoldingCost,
      estimatedUnsoldKg,
      wait3UnsoldKg,
      wait5UnsoldKg,
      discountUnsoldKg,
    });

    if (saveLog) {
      const best = result.scenarios.find((s) => s.id === result.bestScenarioId);
      await AnalysisLog.create({
        farmerId: req.user._id,
        module: 'price-simulator',
        cropId: ownedCrop?._id || null,
        cropName: result.cropName,
        summary: `Compared 4 selling scenarios for ${resolvedQty} kg of ${result.cropName}.`,
        estimatedImpact: best
          ? `${best.name}: ~₹${best.estimatedNetRevenue} est. net`
          : 'Simulation complete',
        mode: 'deterministic',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Smart Price Simulator scenarios calculated',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function postWhatIfLab(req, res, next) {
  try {
    const {
      cropId,
      availableQtyKg,
      currentPricePerKg,
      baselineSellSharePercent,
      priceChangePercent,
      sellSharePercent,
      bulkDiscountPercent,
      splitLotsCount,
      additionalBuyersContacted,
      productionCost,
      transportCost,
    } = req.body;

    const ownedCrop = cropId ? await resolveOwnedCrop(cropId, req.user._id) : null;
    const norm = ownedCrop ? normalizeCropRecord(ownedCrop) : null;

    const qty =
      availableQtyKg !== undefined && availableQtyKg !== ''
        ? Number(availableQtyKg)
        : norm?.effectiveAvailableKg ?? 0;
    const price =
      currentPricePerKg !== undefined && currentPricePerKg !== ''
        ? Number(currentPricePerKg)
        : norm?.unitPricePerKg ?? 0;

    if (Number.isNaN(qty) || qty < 0 || Number.isNaN(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity and price must be non-negative numbers.',
      });
    }

    const result = runWhatIfLab({
      cropName: ownedCrop?.cropName || req.body.cropName || 'Selected Crop',
      availableQtyKg: qty,
      currentPricePerKg: price,
      baselineSellSharePercent,
      priceChangePercent,
      sellSharePercent,
      bulkDiscountPercent,
      splitLotsCount,
      additionalBuyersContacted,
      productionCost:
        productionCost !== undefined && productionCost !== ''
          ? Number(productionCost)
          : norm?.estimatedProductionCost ?? 0,
      transportCost,
    });

    return res.status(200).json({
      success: true,
      message: 'What-If Selling Lab comparison calculated',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function postNegotiationCoach(req, res, next) {
  try {
    const { cropId, recordedProductionCost = null, recordedSellingCost = 0 } = req.body;
    if (!cropId) {
      return res.status(400).json({
        success: false,
        message: 'cropId is required for Negotiation Coach.',
      });
    }
    if (
      (recordedProductionCost !== null &&
        recordedProductionCost !== '' &&
        Number(recordedProductionCost) < 0) ||
      Number(recordedSellingCost) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Recorded costs cannot be negative.',
      });
    }

    const crop = await resolveOwnedCrop(cropId, req.user._id);
    const buyerProfiles = await BuyerProfile.find({})
      .select('_id businessName businessType businessLocation interestedCrops requiredQuantity')
      .lean();

    const matchingBuyers = buyerProfiles.filter(
      (b) =>
        Array.isArray(b.interestedCrops) &&
        b.interestedCrops.some(
          (ic) => String(ic).trim().toLowerCase() === crop.cropName.toLowerCase()
        )
    );

    const data = adviseNegotiation({
      crop,
      matchingBuyers,
      recordedProductionCost,
      recordedSellingCost,
    });

    return res.status(200).json({
      success: true,
      message: 'Negotiation guidance generated',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getOrPostProfitLeaks(req, res, next) {
  try {
    const holdingCostPerDay =
      req.body?.holdingCostPerDay ?? req.query?.holdingCostPerDay ?? 0;
    const holdingDaysAssumed =
      req.body?.holdingDaysAssumed ?? req.query?.holdingDaysAssumed ?? 3;

    if (Number(holdingCostPerDay) < 0 || Number(holdingDaysAssumed) < 0) {
      return res.status(400).json({
        success: false,
        message: 'Holding cost assumptions cannot be negative.',
      });
    }

    const bundle = await loadFarmerIntelligenceBundle(req.user, {
      holdingCostPerDay: Number(holdingCostPerDay) || 0,
      holdingDaysAssumed: Number(holdingDaysAssumed) || 3,
    });

    return res.status(200).json({
      success: true,
      message: 'Profit Leak audit completed',
      data: bundle.profitLeaks,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getImpactMeter(req, res, next) {
  try {
    const bundle = await loadFarmerIntelligenceBundle(req.user);
    return res.status(200).json({
      success: true,
      message: 'BachatAI Impact Meter computed',
      data: bundle.impactMeter,
    });
  } catch (err) {
    return next(err);
  }
}

export async function postCopilot(req, res, next) {
  try {
    const { question, language = req.user.preferredLanguage || 'en', cropId } = req.body;
    if (!question || !String(question).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a question for BachatAI Copilot.',
      });
    }

    if (cropId) {
      await resolveOwnedCrop(cropId, req.user._id);
    }

    const bundle = await loadFarmerIntelligenceBundle(req.user);
    const reply = await askBachatCopilot({
      question: String(question).trim().slice(0, 600),
      language: ['en', 'mr', 'hi'].includes(language) ? language : 'en',
      farmerContext: {
        farmerName: req.user.name,
        farmLocation: bundle.farmerProfile?.farmLocation || 'India',
        crops: bundle.crops,
        demandRadar: bundle.demandRadar,
        surplusRescue: bundle.surplusRescue,
        harvestClock: bundle.harvestClock,
        buyerMatches: bundle.buyerMatches,
        impactMeter: bundle.impactMeter,
        profitLeaks: bundle.profitLeaks,
      },
    });

    await AnalysisLog.create({
      farmerId: req.user._id,
      module: 'copilot',
      cropId: cropId || null,
      cropName: cropId
        ? bundle.crops.find((c) => c._id.toString() === cropId)?.cropName || ''
        : '',
      summary: `Copilot query: "${String(question).trim().slice(0, 120)}"`,
      estimatedImpact: reply.mode === 'external_llm' ? 'External LLM Reply' : 'Deterministic Engine',
      mode: reply.mode === 'external_llm' ? 'external_llm' : 'deterministic',
    });

    return res.status(200).json({
      success: true,
      message: 'BachatAI Copilot response generated',
      data: reply,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAnalysisHistory(req, res, next) {
  try {
    const logs = await AnalysisLog.find({ farmerId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();
    return res.status(200).json({
      success: true,
      message: 'Analysis history retrieved',
      data: logs,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createAnalysisLog(req, res, next) {
  try {
    const { module, cropId = null, cropName = '', summary, estimatedImpact = '' } = req.body;
    if (!module || !summary) {
      return res.status(400).json({
        success: false,
        message: 'module and summary are required.',
      });
    }
    if (cropId) {
      await resolveOwnedCrop(cropId, req.user._id);
    }

    const log = await AnalysisLog.create({
      farmerId: req.user._id,
      module,
      cropId,
      cropName,
      summary: String(summary).slice(0, 500),
      estimatedImpact: String(estimatedImpact).slice(0, 300),
      mode: 'deterministic',
    });

    return res.status(201).json({
      success: true,
      message: 'Analysis logged successfully',
      data: log,
    });
  } catch (err) {
    return next(err);
  }
}

import { findCropBenchmark } from './cropNormalization.js';

/**
 * Feature E: BachatAI Copilot
 * Uses secure backend LLM integration when AI_API_KEY is configured, and falls back
 * transparently to a deterministic, authenticated farmer-context decision engine.
 */

function buildDeterministicResponse({ question, language = 'en', farmerContext }) {
  const q = String(question || '').trim().toLowerCase();
  const {
    farmerName = 'Farmer',
    farmLocation = 'your region',
    crops = [],
    surplusRescue,
    harvestClock,
    buyerMatches,
    impactMeter,
    profitLeaks,
    demandRadar,
  } = farmerContext;

  const topClock = harvestClock?.topPriorityCrop;
  const topSurplus = surplusRescue?.items?.find((i) => i.availableQtyKg > 0) || surplusRescue?.items?.[0];
  const activeCrops = crops.filter((c) => Number(c.availableQuantity) > 0);

  // Detect out-of-scope questions honestly
  const outOfScopeKeywords = ['weather', 'rain', 'monsoon', 'pm-kisan', 'subsidy', 'loan', 'fertilizer dosage', 'pesticide spray', 'cricket', 'movie'];
  if (outOfScopeKeywords.some((kw) => q.includes(kw))) {
    const unsupportedReply =
      language === 'mr'
        ? 'माफ करा, माझ्याकडे थेट हवामान अंदाज, सरकारी अनुदान योजना किंवा पीक-रोग फवारणीची माहिती नाही. मी फक्त तुमच्या "माझे शेत" पीक नोंदी, अतिरिक्त साठा जोखीम, खरेदीदार जुळवणी आणि किंमत सिम्युलेटरवर आधारित सल्ला देऊ शकतो.'
        : language === 'hi'
        ? 'क्षमा करें, मेरे पास लाइव मौसम पूर्वानुमान, सरकारी सब्सिडी योजनाओं या कीटनाशक छिड़काव की जानकारी नहीं है। मैं केवल आपके "मेरा खेत" फसल रिकॉर्ड, अधिशेष जोखिम, खरीदार मिलान और मूल्य सिम्युलेटर के आधार पर मार्गदर्शन दे सकता हूँ।'
        : 'I cannot provide weather forecasts, pesticide/agronomy prescriptions, or live government scheme eligibility. My scope covers your registered My Farm crop records, surplus detection, harvest selling priority, buyer matches, and pricing simulations.';

    return {
      mode: 'deterministic_engine',
      modelLabel: 'Deterministic BachatAI Decision Engine (No external LLM key configured)',
      answer: unsupportedReply,
      calculationsUsed: [],
      estimatesUsed: [],
      suggestions: [
        'Which crop should I sell first?',
        'Which buyers match my available produce?',
      ],
    };
  }

  if (activeCrops.length === 0) {
    const emptyReply =
      language === 'mr'
        ? 'तुमच्या "माझे शेत" मध्ये सध्या उपलब्ध विक्रीसाठी पीक नोंद नाही. प्रथम पीक जोडा, त्यानंतर मी खरेदीदार जुळवणी आणि विक्री प्राधान्य विश्लेषण देऊ शकेन.'
        : language === 'hi'
        ? 'आपके "मेरा खेत" में अभी कोई सक्रिय उपलब्ध फसल रिकॉर्ड नहीं है। कृपया पहले अपनी फसल जोड़ें ताकि मैं अधिशेष और खरीदार मिलान का विश्लेषण कर सकूँ।'
        : `Hello ${farmerName}, you currently have no active uncommitted crop stock in My Farm. Add a harvest lot in My Farm to unlock surplus detection, buyer matches, and revenue simulations.`;

    return {
      mode: 'deterministic_engine',
      modelLabel: 'Deterministic BachatAI Decision Engine',
      answer: emptyReply,
      calculationsUsed: ['Checked active crops in My Farm: 0 kg remaining'],
      estimatesUsed: [],
      suggestions: ['Add a crop in My Farm first'],
    };
  }

  // Detect mentioned crop if any
  const mentionedCrop =
    surplusRescue?.items?.find((item) => q.includes(item.cropName.toLowerCase())) ||
    topSurplus ||
    surplusRescue?.items?.[0];

  // Intent 1: Which crop to sell first / immediate attention
  if (
    q.includes('first') ||
    q.includes('priority') ||
    q.includes('urgent') ||
    q.includes('attention') ||
    q.includes('प्रथम') ||
    q.includes('पहले')
  ) {
    const priorityCrop = topClock || topSurplus;
    const answer =
      language === 'mr'
        ? `गणना केलेला सल्ला: प्रथम **${priorityCrop.cropName}** विक्रीस प्राधान्य द्या (अंदाजित प्राधान्य पातळी: ${priorityCrop.priorityLevel || priorityCrop.riskLevel}, उपलब्ध साठा: ${priorityCrop.availableQtyKg} किलो). कारण: ${(priorityCrop.factors || priorityCrop.reasons || []).slice(0, 2).join(' ')}`
        : language === 'hi'
        ? `गणना आधारित सलाह: सबसे पहले **${priorityCrop.cropName}** की बिक्री को प्राथमिकता दें (अनुमानित प्राथमिकता: ${priorityCrop.priorityLevel || priorityCrop.riskLevel}, उपलब्ध स्टॉक: ${priorityCrop.availableQtyKg} किग्रा). कारण: ${(priorityCrop.factors || priorityCrop.reasons || []).slice(0, 2).join(' ')}`
        : `Calculated priority for ${farmerName}: Focus first on **${priorityCrop.cropName}** (${priorityCrop.availableQtyKg} kg available). Estimated selling priority is **${priorityCrop.priorityLevel || priorityCrop.riskLevel}** (score ${priorityCrop.priorityScore ?? 'N/A'}/100). Factors: ${(priorityCrop.factors || priorityCrop.reasons || []).join(' ')}`;

    return {
      mode: 'deterministic_engine',
      modelLabel: 'Deterministic BachatAI Decision Engine',
      answer,
      calculationsUsed: [
        `${priorityCrop.cropName} uncommitted stock: ${priorityCrop.availableQtyKg} kg`,
        `Harvest age: ${priorityCrop.daysSinceHarvest ?? priorityCrop.harvestAgeDays ?? 0} day(s)`,
      ],
      estimatesUsed: [`Estimated selling priority: ${priorityCrop.priorityLevel || priorityCrop.riskLevel}`],
      suggestions: [
        priorityCrop.recommendedNextAction || 'Open Buyer Matching to contact top matched buyers',
      ],
    };
  }

  // Intent 2: Why is surplus risk high?
  if (q.includes('surplus') || q.includes('risk') || q.includes('अतिरिक्त') || q.includes('अधिशेष')) {
    const target = mentionedCrop;
    const reasonsText = (target?.reasons || []).join(' ');
    const answer =
      language === 'mr'
        ? `${target.cropName} साठी अतिरिक्त साठा जोखीम **${target.riskLevel}** आहे. उपलब्ध: ${target.availableQtyKg} किलो, अंदाजित न विकला जाऊ शकणारा साठा: ${target.potentialUnsoldKg} किलो (अंदाजित जोखीम मूल्य: ₹${target.estimatedValueAtRisk}). कारणे: ${reasonsText}`
        : language === 'hi'
        ? `${target.cropName} के लिए अधिशेष जोखिम **${target.riskLevel}** है। उपलब्ध: ${target.availableQtyKg} किग्रा, संभावित न बिकने वाला स्टॉक: ${target.potentialUnsoldKg} किग्रा (अनुमानित जोखिम मूल्य: ₹${target.estimatedValueAtRisk})। कारण: ${reasonsText}`
        : `**${target.cropName}** currently holds a **${target.riskLevel}** surplus classification. From ${target.availableQtyKg} kg uncommitted stock, ~${target.potentialUnsoldKg} kg exceeds estimated short-term demand (${target.expectedDemandKg} kg), representing ~₹${target.estimatedValueAtRisk} estimated value at risk. Why: ${reasonsText}`;

    return {
      mode: 'deterministic_engine',
      modelLabel: 'Deterministic BachatAI Decision Engine',
      answer,
      calculationsUsed: [
        `Harvested ${target.harvestedQtyKg} kg − Committed ${target.committedQtyKg} kg → ${target.availableQtyKg} kg available`,
        `Potential unsold estimate: ${target.potentialUnsoldKg} kg`,
      ],
      estimatesUsed: [`Estimated value at risk (not guaranteed loss): ₹${target.estimatedValueAtRisk}`],
      suggestions: target.recommendedActions || [],
    };
  }

  // Intent 3: Buyer matching
  if (q.includes('buyer') || q.includes('shop') || q.includes('खरेदीदार') || q.includes('खरीदार')) {
    const targetName = mentionedCrop?.cropName;
    const relevantMatches = (buyerMatches?.matches || []).filter(
      (m) => !targetName || m.cropName.toLowerCase() === targetName.toLowerCase()
    );
    const topMatches = (relevantMatches.length > 0 ? relevantMatches : buyerMatches?.matches || []).slice(0, 3);

    if (topMatches.length === 0) {
      return {
        mode: 'deterministic_engine',
        modelLabel: 'Deterministic BachatAI Decision Engine',
        answer: `No registered platform buyers currently match ${targetName || 'your active crops'} in ${farmLocation}. Consider dividing large lots into smaller retail quantities or checking nearby district buyers.`,
        calculationsUsed: [`Checked ${buyerMatches?.matches?.length || 0} platform buyer matches`],
        estimatesUsed: [],
        suggestions: ['Split large lots into smaller grocery-sized batches'],
      };
    }

    const matchLines = topMatches
      .map(
        (m) =>
          `• ${m.businessName} (${m.businessType}, ${m.businessLocation}) — ${m.matchPercentage}% match for ${m.cropName} (seeks ${m.requiredQuantityKg} kg; ${m.quantityCompatibility})`
      )
      .join('\n');

    return {
      mode: 'deterministic_engine',
      modelLabel: 'Deterministic BachatAI Decision Engine',
      answer: `Top registered buyer matches from platform profiles:\n${matchLines}`,
      calculationsUsed: [`Matched against persisted BuyerProfile records for ${targetName || 'your farm'}`],
      estimatesUsed: ['Match percentages reflect crop, quantity fit, and location proximity'],
      suggestions: ['Send a direct enquiry from the Buyer Matching tab (no order is placed automatically).'],
    };
  }

  // Intent 4: Price reduction / What happens if I reduce price / Discount
  if (
    q.includes('reduce') ||
    q.includes('discount') ||
    q.includes('price') ||
    q.includes('किंमत') ||
    q.includes('दाम')
  ) {
    const target = mentionedCrop;
    const rawTarget = crops.find((c) => String(c._id || c.id) === target.cropId) || crops[0];
    const currentPrice = Number(rawTarget?.expectedSellingPrice) || 25;
    const discountedPrice = Number((currentPrice * 0.9).toFixed(2));
    const currentGross = Math.round(target.availableQtyKg * currentPrice);
    const discountedGross = Math.round(target.availableQtyKg * discountedPrice);
    const benchmark = findCropBenchmark(target.cropName);

    return {
      mode: 'deterministic_engine',
      modelLabel: 'Deterministic BachatAI Decision Engine',
      answer: `For **${target.cropName}** (${target.availableQtyKg} kg at ₹${currentPrice}/kg): full sell-through yields ₹${currentGross} gross revenue. A 10% discount (₹${discountedPrice}/kg) yields ₹${discountedGross} if all ${target.availableQtyKg} kg sells (a ₹${currentGross - discountedGross} gross difference), which can reduce unsold risk when buyer demand is weak.${
        benchmark
          ? ` Labelled demo benchmark range is ₹${benchmark.suggestedRange[0]}–₹${benchmark.suggestedRange[1]}/kg.`
          : ''
      }`,
      calculationsUsed: [
        `Current asking gross (if 100% sold): ₹${currentGross}`,
        `10% discounted gross (if 100% sold): ₹${discountedGross}`,
      ],
      estimatesUsed: [
        'Use Smart Price Simulator to include your actual production & transport costs before discounting.',
      ],
      suggestions: ['Test Scenario D (Offer a Discount) inside Smart Price Simulator'],
    };
  }

  // Intent 5: Revenue / Impact / Summary
  if (q.includes('revenue') || q.includes('earn') || q.includes('leak') || q.includes('किती') || q.includes('कमाई')) {
    const actualRev = impactMeter?.actualMetrics?.actualRevenue || 0;
    const estOpp = impactMeter?.estimatedOpportunityMetrics?.estimatedRevenueOpportunity || 0;
    const remainingKg = impactMeter?.estimatedOpportunityMetrics?.produceRemainingKg || 0;
    const leaksCount = profitLeaks?.leaks?.length || 0;

    return {
      mode: 'deterministic_engine',
      modelLabel: 'Deterministic BachatAI Decision Engine',
      answer: `Revenue breakdown from your actual records:\n• **Recorded Actual Revenue (completed enquiries):** ₹${actualRev}\n• **Estimated Opportunity on Remaining Stock (${remainingKg} kg):** ~₹${estOpp} (uncommitted inventory × asking price, not realised income)\n• **Profit Leak Flags:** ${leaksCount} item(s) identified for review.`,
      calculationsUsed: [
        `Actual sold kg recorded: ${impactMeter?.actualMetrics?.produceSoldKg || 0} kg`,
        `Remaining available kg: ${remainingKg} kg`,
      ],
      estimatesUsed: [`Estimated opportunity value: ~₹${estOpp}`],
      suggestions: ['Review Profit Leak Detector & Impact Meter for full details'],
    };
  }

  // Default comprehensive farmer portfolio briefing
  const topRadar = demandRadar?.items?.[0];
  return {
    mode: 'deterministic_engine',
    modelLabel: 'Deterministic BachatAI Decision Engine',
    answer: `Portfolio overview for ${farmerName} (${farmLocation}): You have ${activeCrops.length} active crop lot(s) totalling ${impactMeter?.estimatedOpportunityMetrics?.produceRemainingKg || 0} kg available (~₹${impactMeter?.estimatedOpportunityMetrics?.estimatedRevenueOpportunity || 0} estimated gross opportunity). Top priority lot is **${topClock?.cropName || topSurplus?.cropName}** (${topClock?.priorityLevel || topSurplus?.riskLevel}), with **${buyerMatches?.matches?.length || 0}** platform buyer match(es) and **${profitLeaks?.leaks?.length || 0}** profit leak flag(s).${
      topRadar ? ` Demand Radar shows **${topRadar.trend}** demand for ${topRadar.cropName}.` : ''
    }`,
    calculationsUsed: [
      `Active lots: ${activeCrops.length}`,
      `Buyer matches found: ${buyerMatches?.matches?.length || 0}`,
    ],
    estimatesUsed: [
      `Estimated opportunity value: ~₹${impactMeter?.estimatedOpportunityMetrics?.estimatedRevenueOpportunity || 0}`,
    ],
    suggestions: [
      'Which crop should I sell first?',
      `Why is my ${topSurplus?.cropName || 'crop'} surplus risk ${topSurplus?.riskLevel || 'flagged'}?`,
      'Which buyers may need my stock?',
    ],
  };
}

async function tryExternalLlm({ question, language, farmerContext }) {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) return null;

  const provider = (process.env.AI_PROVIDER || 'openai').trim().toLowerCase();
  const langName = language === 'mr' ? 'Marathi' : language === 'hi' ? 'Hindi' : 'English';

  const systemPrompt = [
    'You are BachatAI Copilot inside KhetSaarthi AI, a farmer-first agricultural decision assistant.',
    'STRICT GROUNDING RULES:',
    '1. Answer ONLY from the authenticated farmer context JSON supplied below.',
    '2. Clearly distinguish ACTUAL recorded facts, CALCULATED figures, and ESTIMATES.',
    '3. NEVER invent market prices, buyer names, production costs, weather, or government schemes.',
    '4. If data is missing or a topic is outside farm inventory/buyer discovery/pricing simulation, state that honestly.',
    `5. Respond concisely in ${langName}.`,
  ].join('\n');

  const safeContext = {
    farmLocation: farmerContext.farmLocation,
    surplusItems: (farmerContext.surplusRescue?.items || []).slice(0, 6),
    harvestPriorityTop: farmerContext.harvestClock?.topPriorityCrop || null,
    demandItems: (farmerContext.demandRadar?.items || []).slice(0, 6),
    topBuyerMatches: (farmerContext.buyerMatches?.matches || []).slice(0, 5),
    impactMeter: farmerContext.impactMeter,
    profitLeaksCount: farmerContext.profitLeaks?.leaks?.length || 0,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    if (provider === 'gemini') {
      const model = process.env.AI_MODEL || 'gemini-2.0-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${systemPrompt}\n\nFARMER_CONTEXT_JSON:\n${JSON.stringify(
                    safeContext
                  )}\n\nFARMER_QUESTION: ${question}`,
                },
              ],
            },
          ],
        }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return null;
      return {
        mode: 'external_llm',
        modelLabel: `External LLM (${model}) grounded in My Farm context`,
        answer: text.trim(),
        calculationsUsed: ['Grounded in live authenticated farmer MongoDB context'],
        estimatesUsed: ['AI-synthesised recommendation — verify numbers in Studio tabs'],
        suggestions: ['Verify pricing in Smart Price Simulator'],
      };
    }

    // Default: OpenAI-compatible chat completions endpoint
    const endpointUrl =
      process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions';
    const model = process.env.AI_MODEL || 'gpt-4o-mini';
    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `FARMER_CONTEXT_JSON:\n${JSON.stringify(safeContext)}\n\nFARMER_QUESTION: ${question}`,
          },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content;
    if (!text) return null;
    return {
      mode: 'external_llm',
      modelLabel: `External LLM (${model}) grounded in My Farm context`,
      answer: text.trim(),
      calculationsUsed: ['Grounded in live authenticated farmer MongoDB context'],
      estimatesUsed: ['AI-synthesised recommendation — verify numbers in Studio tabs'],
      suggestions: ['Verify pricing in Smart Price Simulator'],
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function askBachatCopilot({ question, language = 'en', farmerContext }) {
  if (!question || !String(question).trim()) {
    throw Object.assign(new Error('Question is required for BachatAI Copilot.'), {
      statusCode: 400,
    });
  }

  const externalResult = await tryExternalLlm({ question, language, farmerContext });
  if (externalResult) return externalResult;

  return buildDeterministicResponse({ question, language, farmerContext });
}

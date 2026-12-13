import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  Calculator,
  Scale,
  Sprout,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { DEMO_MARKET_PRICES } from '../../data/demoMarketPrices';
import {
  calculateDemandEstimate,
  calculateSellingScenario,
  calculateSurplusAnalysis,
} from '../../utils/calculations';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';
import StatusBadge from '../../components/common/StatusBadge';
import DemoBanner from '../../components/common/DemoBanner';

export default function FeaturesPage() {
  const { t } = useTranslation();
  const { farmerCrops, buyers, enquiries, profitRecords } = useAppData();
  useDocumentTitle(t('nav.features'));

  const demoCropOptions = farmerCrops.slice(0, 3);
  const [selectedCropId, setSelectedCropId] = useState(demoCropOptions[0]?.id || 'crop-1');
  const [activeTool, setActiveTool] = useState('surplus');

  const selectedCrop =
    demoCropOptions.find((c) => c.id === selectedCropId) || demoCropOptions[0];

  const marketMatch = useMemo(() => {
    return (
      DEMO_MARKET_PRICES.find((m) => m.crop === selectedCrop?.cropName) || DEMO_MARKET_PRICES[0]
    );
  }, [selectedCrop]);

  const sampleSurplus = useMemo(() => {
    if (!selectedCrop) return null;
    const expected7dDemand = Math.round(marketMatch.baselineDailyDemandKg * 6);
    return calculateSurplusAnalysis({
      harvestedQty: selectedCrop.harvestedQtyKg,
      availableQty: selectedCrop.availableQtyKg,
      committedQty: selectedCrop.committedQtyKg || 0,
      expectedDemand: expected7dDemand,
      estimatedPricePerKg: selectedCrop.sellingPricePerKg,
    });
  }, [selectedCrop, marketMatch]);

  const sampleDemand = useMemo(() => {
    if (!selectedCrop) return null;
    return calculateDemandEstimate({
      availableQty: selectedCrop.availableQtyKg,
      baselineDailyDemand: marketMatch.baselineDailyDemandKg,
      periodDays: 7,
      seasonalFactor: 1,
    });
  }, [selectedCrop, marketMatch]);

  const sampleSim = useMemo(() => {
    if (!selectedCrop) return null;
    const sellNow = calculateSellingScenario({
      quantityToSell: selectedCrop.availableQtyKg,
      sellingPrice: selectedCrop.sellingPricePerKg,
      productionCost: selectedCrop.estimatedProductionCost || 0,
      transportCost: 1500,
      otherSellingCost: 600,
    });
    const altOffer = calculateSellingScenario({
      quantityToSell: Math.round(selectedCrop.availableQtyKg * 0.65),
      sellingPrice: selectedCrop.sellingPricePerKg + 3,
      productionCost: Math.round((selectedCrop.estimatedProductionCost || 0) * 0.65),
      transportCost: 1100,
      otherSellingCost: 450,
    });
    return { sellNow, altOffer };
  }, [selectedCrop]);

  const matchedBuyers = useMemo(() => {
    if (!selectedCrop) return buyers.slice(0, 2);
    return buyers.filter((b) => b.requiredCrops.includes(selectedCrop.cropName));
  }, [buyers, selectedCrop]);

  const studioTools = [
    { id: 'prices', label: t('bachatAI.tabs.prices'), icon: TrendingUp },
    { id: 'surplus', label: t('bachatAI.tabs.surplus'), icon: AlertTriangle },
    { id: 'demand', label: t('bachatAI.tabs.demand'), icon: BarChart3 },
    { id: 'simulator', label: t('bachatAI.tabs.simulator'), icon: Calculator },
    { id: 'insights', label: t('bachatAI.tabs.insights'), icon: Scale },
    { id: 'chat', label: t('bachatAI.tabs.chat'), icon: Bot },
  ];

  const totalDemoRevenue = profitRecords.reduce((s, r) => s + r.estimatedRevenue, 0);
  const totalDemoProfit = profitRecords.reduce((s, r) => s + r.estimatedProfit, 0);

  return (
    <div className="bg-[#F3EDE2] text-[#2D4838] pb-20">
      {/* Header Band */}
      <section className="border-b border-[#2D4838]/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-6">
          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center rounded-full bg-[#D9E7DC] px-3 py-1 text-xs font-semibold text-[#2D4838]">
              KhetSaarthi AI • {t('brand.poweredBy')}
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#2D4838] leading-[1.12]">
              {t('featuresPage.heading')}
            </h1>
            <p className="text-base text-[#5E6B5F] leading-relaxed">
              {t('featuresPage.subheading')}
            </p>
          </div>

          {/* Interactive 30-Second Demo Crop Selector */}
          <div className="rounded-2xl border border-[#E27D60]/40 bg-[#F3EDE2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A9522F]">
                {t('featuresPage.demoPickerTitle')}
              </p>
              <p className="text-xs text-[#5E6B5F] mt-0.5">{t('featuresPage.demoPickerNote')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {demoCropOptions.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCropId(c.id)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold border transition-colors ${
                    selectedCrop?.id === c.id
                      ? 'border-[#2D4838] bg-[#2D4838] text-white'
                      : 'border-[#2D4838]/15 bg-white text-[#2D4838] hover:bg-white/80'
                  }`}
                >
                  {c.cropName} ({c.availableQtyKg} kg)
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8 space-y-12">
        <DemoBanner />

        {/* 1. My Farm Visual Preview */}
        {selectedCrop && (
          <section className="rounded-2xl border border-[#2D4838]/10 bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2D4838]/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D9E7DC] text-[#2D4838]">
                  <Sprout className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#2D4838]">{t('featuresPage.myFarmTitle')}</h2>
                  <p className="text-xs text-[#5E6B5F]">
                    Single source of harvest truth feeding BachatAI & Buyer Opportunities
                  </p>
                </div>
              </div>
              <Link to="/farmer/harvest" className="btn-secondary text-xs">
                Open My Farm <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 text-xs">
              <div className="rounded-xl bg-[#F3EDE2] p-4">
                <p className="text-[#5E6B5F]">{t('ui.selectedCrop')}</p>
                <p className="mt-1 text-base font-bold text-[#2D4838]">{selectedCrop.cropName}</p>
                <p className="text-[#5E6B5F]">{selectedCrop.category}</p>
              </div>
              <div className="rounded-xl bg-[#F3EDE2] p-4">
                <p className="text-[#5E6B5F]">{t('ui.harvestDate')}</p>
                <p className="mt-1 text-base font-bold text-[#2D4838]">
                  {formatDate(selectedCrop.harvestDate)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F3EDE2] p-4">
                <p className="text-[#5E6B5F]">{t('ui.committedSold')}</p>
                <p className="mt-1 text-base font-bold text-[#2D4838]">
                  {formatQuantity(selectedCrop.committedQtyKg || 0)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F3EDE2] p-4">
                <p className="text-[#5E6B5F]">{t('ui.availableUncommitted')}</p>
                <p className="mt-1 text-base font-bold text-[#2D4838]">
                  {formatQuantity(selectedCrop.availableQtyKg)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F3EDE2] p-4 flex flex-col justify-between">
                <p className="text-[#5E6B5F]">{t('ui.targetPriceStatus')}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-base font-bold text-[#2D4838]">
                    {formatCurrency(selectedCrop.sellingPricePerKg)}/kg
                  </span>
                  <StatusBadge status={selectedCrop.status} />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 2. BachatAI Studio — Most Prominent Interactive Feature Section */}
        <section className="rounded-2xl border border-[#E27D60]/40 bg-white overflow-hidden shadow-[0_8px_28px_rgba(15,31,24,0.06)]">
          <div className="bg-[#2D4838] text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#D9E7DC]">
                {t('brand.poweredBy')} • Interactive Sample Walkthrough
              </span>
              <h2 className="mt-1 text-2xl font-bold text-white">{t('featuresPage.studioTitle')}</h2>
              <p className="mt-1 text-xs sm:text-sm text-[#D9E7DC]/80">
                Click any of the six tools below to preview its live calculation using{' '}
                <strong>{selectedCrop?.cropName}</strong>.
              </p>
            </div>
            <Link to={`/farmer/bachat-ai?tab=${activeTool}`} className="btn-champagne text-xs">
              Launch Full Tool in Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="p-6 sm:p-8 grid gap-6 lg:grid-cols-12">
            {/* Tool Switcher */}
            <div className="lg:col-span-4 space-y-2">
              {studioTools.map((tool) => {
                const Icon = tool.icon;
                const active = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveTool(tool.id)}
                    className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left text-xs sm:text-sm font-semibold border transition-colors ${
                      active
                        ? 'border-[#2D4838] bg-[#2D4838] text-white'
                        : 'border-[#2D4838]/10 bg-[#F3EDE2]/70 text-[#2D4838] hover:bg-[#F3EDE2]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{tool.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Tool Preview Result */}
            <div className="lg:col-span-8 rounded-2xl border border-[#2D4838]/10 bg-[#F3EDE2]/65 p-6 flex flex-col justify-between space-y-4">
              {activeTool === 'prices' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#2D4838]">
                      Market Price Comparison — {marketMatch.crop}
                    </h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#5E6B5F]">
                      Demo Benchmark
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-white p-4 border border-[#2D4838]/10">
                      <p className="text-[#5E6B5F]">{marketMatch.market}</p>
                      <p className="mt-1 text-xl font-bold text-[#2D4838]">
                        {formatCurrency(marketMatch.indicativePricePerKg)} / kg
                      </p>
                      <p className="mt-1 text-[#5E6B5F]">
                        Suggested Range: ₹{marketMatch.suggestedRange[0]}–₹{marketMatch.suggestedRange[1]}/kg
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#2D4838]/10">
                      <p className="text-[#5E6B5F]">{t('ui.topDemoBuyerOffer')}</p>
                      <p className="mt-1 text-xl font-bold text-[#2D4838]">
                        {formatCurrency(marketMatch.buyerOffers[0]?.offeredPrice || marketMatch.indicativePricePerKg)} / kg
                      </p>
                      <p className="mt-1 text-[#5E6B5F]">
                        {marketMatch.buyerOffers[0]?.buyerName}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTool === 'surplus' && sampleSurplus && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#2D4838]">
                      Surplus & Loss Detection — {selectedCrop?.cropName}
                    </h3>
                    <StatusBadge status={sampleSurplus.riskLevel} />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl bg-white p-4 border border-[#2D4838]/10">
                      <p className="text-[#5E6B5F]">{t('ui.uncommittedStock')}</p>
                      <p className="mt-1 text-lg font-bold text-[#2D4838]">
                        {formatQuantity(sampleSurplus.effectiveAvailable)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FBF8F1] p-4 border border-[#E27D60]/60">
                      <p className="text-[#8F4223]">{t('ui.potentialSurplus')}</p>
                      <p className="mt-1 text-lg font-bold text-[#8F4223]">
                        {formatQuantity(sampleSurplus.potentialSurplus)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#2D4838]/10">
                      <p className="text-[#5E6B5F]">{t('ui.estValueAtRisk')}</p>
                      <p className="mt-1 text-lg font-bold text-[#2D4838]">
                        {formatCurrency(sampleSurplus.valueAtRisk)}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[#5E6B5F]">
                    Formula: max(0, {sampleSurplus.effectiveAvailable} kg available −{' '}
                    {sampleSurplus.expectedDemand} kg sample demand) = {sampleSurplus.potentialSurplus} kg.
                  </p>
                </div>
              )}

              {activeTool === 'demand' && sampleDemand && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#2D4838]">
                      7-Day Demand Estimation — {selectedCrop?.cropName}
                    </h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#5E6B5F]">
                      Demo Heuristic (Not Live ML)
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl bg-white p-4 border border-[#2D4838]/10">
                      <p className="text-[#5E6B5F]">{t('ui.estRegionalDemand')}</p>
                      <p className="mt-1 text-lg font-bold text-[#2D4838]">
                        {formatQuantity(sampleDemand.estimatedDemand)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#2D4838]/10">
                      <p className="text-[#5E6B5F]">{t('ui.recommendedToSell')}</p>
                      <p className="mt-1 text-lg font-bold text-[#2D4838]">
                        {formatQuantity(sampleDemand.recommendedSellQty)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#2D4838]/10">
                      <p className="text-[#5E6B5F]">{t('ui.potentialOversupply')}</p>
                      <p className="mt-1 text-lg font-bold text-[#8F4223]">
                        {formatQuantity(sampleDemand.potentialOversupply)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTool === 'simulator' && sampleSim && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#2D4838]">
                    Smart Selling Simulator — {selectedCrop?.cropName}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-white p-4 border border-[#2D4838]/10 space-y-1">
                      <p className="font-semibold text-[#2D4838]">{t('ui.scenarioSellAllNow')}</p>
                      <p className="text-[#5E6B5F]">Gross: {formatCurrency(sampleSim.sellNow.grossRevenue)}</p>
                      <p className="text-base font-bold text-[#2D4838]">
                        Est. Net: {formatCurrency(sampleSim.sellNow.netProfit)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#E27D60]/60 space-y-1">
                      <p className="font-semibold text-[#2D4838]">Scenario B: Sell 65% @ +₹3/kg</p>
                      <p className="text-[#5E6B5F]">Gross: {formatCurrency(sampleSim.altOffer.grossRevenue)}</p>
                      <p className="text-base font-bold text-[#A9522F]">
                        Est. Net: {formatCurrency(sampleSim.altOffer.netProfit)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTool === 'insights' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#2D4838]">{t('ui.profitSavingsInsightsDemo')}</h3>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-white p-4 border border-[#2D4838]/10">
                      <p className="text-[#5E6B5F]">{t('ui.totalRecordedRevenueDemo')}</p>
                      <p className="mt-1 text-xl font-bold text-[#2D4838]">
                        {formatCurrency(totalDemoRevenue)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#2D4838]/10">
                      <p className="text-[#5E6B5F]">{t('ui.estNetProfitDemo')}</p>
                      <p className="mt-1 text-xl font-bold text-[#2D4838]">
                        {formatCurrency(totalDemoProfit)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTool === 'chat' && (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#2D4838]">{t('ui.guidanceAssistant')}</h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs text-[#5E6B5F]">
                      Deterministic Demo Preview
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#2D4838] text-white p-3.5 max-w-md">
                    &ldquo;How should I sell my surplus {selectedCrop?.cropName.toLowerCase()}?&rdquo;
                  </div>
                  <div className="rounded-xl bg-white border border-[#2D4838]/10 p-3.5 text-[#2D4838]/85">
                    You have {formatQuantity(selectedCrop?.availableQtyKg)} available.{' '}
                    {matchedBuyers.length} regional demo buyers are looking for {selectedCrop?.cropName}
                    — review direct enquiries in Find Buyers or test split-sales in the Simulator.
                  </div>
                </div>
              )}

              <p className="text-xs text-[#5E6B5F] border-t border-[#2D4838]/10 pt-3">
                {t('common.estimateDisclaimer')}
              </p>
            </div>
          </div>
        </section>

        {/* 3. Find Buyers Visual Preview */}
        <section className="rounded-2xl border border-[#2D4838]/10 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2D4838]/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3EDE2] text-[#A9522F]">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#2D4838]">{t('featuresPage.buyersTitle')}</h2>
                <p className="text-xs text-[#5E6B5F]">
                  Filter grocery shops and wholesale buyers by crop, location, and quantity — then track enquiries.
                </p>
              </div>
            </div>
            <Link to="/farmer/buyers" className="btn-primary text-xs">
              Explore Find Buyers <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {(matchedBuyers.length > 0 ? matchedBuyers : buyers).slice(0, 2).map((b) => (
              <div key={b.id} className="rounded-xl bg-[#F3EDE2] p-5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[#2D4838]">{b.businessName}</p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-[#2D4838]">
                    {b.businessType}
                  </span>
                </div>
                <p className="text-[#5E6B5F]">{b.location} • {b.distanceHint}</p>
                <p className="font-semibold text-[#2D4838]">
                  Needs {formatQuantity(b.requiredQuantityKg)} • {b.indicativeOfferRange}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#2D4838]/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-[#2D4838]">
              Direct Enquiry Lifecycle ({enquiries.length} demo records):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status="Pending" />
              <span className="text-[#5E6B5F]">→</span>
              <StatusBadge status="Accepted" />
              <span className="text-[#5E6B5F]">/</span>
              <StatusBadge status="Rejected" />
              <span className="text-[#5E6B5F]">→</span>
              <StatusBadge status="Completed" />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

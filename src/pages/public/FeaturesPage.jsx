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
    <div className="bg-[#F6F8F5] text-[#0F1F18] pb-20">
      {/* Header Band */}
      <section className="border-b border-[#0F1F18]/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-6">
          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center rounded-full bg-[#D1FAE5] px-3 py-1 text-xs font-semibold text-[#173F2A]">
              KhetSaarthi AI • {t('brand.poweredBy')}
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0F1F18] leading-[1.12]">
              {t('featuresPage.heading')}
            </h1>
            <p className="text-base text-[#94A3B8] leading-relaxed">
              {t('featuresPage.subheading')}
            </p>
          </div>

          {/* Interactive 30-Second Demo Crop Selector */}
          <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#F6F8F5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                {t('featuresPage.demoPickerTitle')}
              </p>
              <p className="text-xs text-[#94A3B8] mt-0.5">{t('featuresPage.demoPickerNote')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {demoCropOptions.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCropId(c.id)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold border transition-colors ${
                    selectedCrop?.id === c.id
                      ? 'border-[#173F2A] bg-[#173F2A] text-white'
                      : 'border-[#0F1F18]/15 bg-white text-[#0F1F18] hover:bg-white/80'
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
          <section className="rounded-2xl border border-[#0F1F18]/10 bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0F1F18]/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D1FAE5] text-[#173F2A]">
                  <Sprout className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#0F1F18]">{t('featuresPage.myFarmTitle')}</h2>
                  <p className="text-xs text-[#94A3B8]">
                    Single source of harvest truth feeding BachatAI & Buyer Opportunities
                  </p>
                </div>
              </div>
              <Link to="/farmer/my-farm" className="btn-secondary text-xs">
                Open My Farm <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 text-xs">
              <div className="rounded-xl bg-[#F6F8F5] p-4">
                <p className="text-[#94A3B8]">{t('ui.selectedCrop')}</p>
                <p className="mt-1 text-base font-bold text-[#0F1F18]">{selectedCrop.cropName}</p>
                <p className="text-[#94A3B8]">{selectedCrop.category}</p>
              </div>
              <div className="rounded-xl bg-[#F6F8F5] p-4">
                <p className="text-[#94A3B8]">{t('ui.harvestDate')}</p>
                <p className="mt-1 text-base font-bold text-[#0F1F18]">
                  {formatDate(selectedCrop.harvestDate)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F6F8F5] p-4">
                <p className="text-[#94A3B8]">{t('ui.committedSold')}</p>
                <p className="mt-1 text-base font-bold text-[#0F1F18]">
                  {formatQuantity(selectedCrop.committedQtyKg || 0)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F6F8F5] p-4">
                <p className="text-[#94A3B8]">{t('ui.availableUncommitted')}</p>
                <p className="mt-1 text-base font-bold text-[#173F2A]">
                  {formatQuantity(selectedCrop.availableQtyKg)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F6F8F5] p-4 flex flex-col justify-between">
                <p className="text-[#94A3B8]">{t('ui.targetPriceStatus')}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-base font-bold text-[#0F1F18]">
                    {formatCurrency(selectedCrop.sellingPricePerKg)}/kg
                  </span>
                  <StatusBadge status={selectedCrop.status} />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 2. BachatAI Studio — Most Prominent Interactive Feature Section */}
        <section className="rounded-2xl border border-[#F59E0B]/40 bg-white overflow-hidden shadow-[0_8px_28px_rgba(15,31,24,0.06)]">
          <div className="bg-[#0F1F18] text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
                {t('brand.poweredBy')} • Interactive Sample Walkthrough
              </span>
              <h2 className="mt-1 text-2xl font-bold text-white">{t('featuresPage.studioTitle')}</h2>
              <p className="mt-1 text-xs sm:text-sm text-[#D1FAE5]/80">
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
                        ? 'border-[#173F2A] bg-[#173F2A] text-white'
                        : 'border-[#0F1F18]/10 bg-[#F6F8F5]/70 text-[#0F1F18] hover:bg-[#F6F8F5]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{tool.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Tool Preview Result */}
            <div className="lg:col-span-8 rounded-2xl border border-[#0F1F18]/10 bg-[#F6F8F5]/65 p-6 flex flex-col justify-between space-y-4">
              {activeTool === 'prices' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#0F1F18]">
                      Market Price Comparison — {marketMatch.crop}
                    </h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                      Demo Benchmark
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-white p-4 border border-[#0F1F18]/10">
                      <p className="text-[#94A3B8]">{marketMatch.market}</p>
                      <p className="mt-1 text-xl font-bold text-[#0F1F18]">
                        {formatCurrency(marketMatch.indicativePricePerKg)} / kg
                      </p>
                      <p className="mt-1 text-[#94A3B8]">
                        Suggested Range: ₹{marketMatch.suggestedRange[0]}–₹{marketMatch.suggestedRange[1]}/kg
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#0F1F18]/10">
                      <p className="text-[#94A3B8]">{t('ui.topDemoBuyerOffer')}</p>
                      <p className="mt-1 text-xl font-bold text-[#173F2A]">
                        {formatCurrency(marketMatch.buyerOffers[0]?.offeredPrice || marketMatch.indicativePricePerKg)} / kg
                      </p>
                      <p className="mt-1 text-[#94A3B8]">
                        {marketMatch.buyerOffers[0]?.buyerName}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTool === 'surplus' && sampleSurplus && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#0F1F18]">
                      Surplus & Loss Detection — {selectedCrop?.cropName}
                    </h3>
                    <StatusBadge status={sampleSurplus.riskLevel} />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl bg-white p-4 border border-[#0F1F18]/10">
                      <p className="text-[#94A3B8]">{t('ui.uncommittedStock')}</p>
                      <p className="mt-1 text-lg font-bold text-[#0F1F18]">
                        {formatQuantity(sampleSurplus.effectiveAvailable)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FBF4E2] p-4 border border-[#F59E0B]/60">
                      <p className="text-[#8A5A00]">{t('ui.potentialSurplus')}</p>
                      <p className="mt-1 text-lg font-bold text-[#8A5A00]">
                        {formatQuantity(sampleSurplus.potentialSurplus)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#0F1F18]/10">
                      <p className="text-[#94A3B8]">{t('ui.estValueAtRisk')}</p>
                      <p className="mt-1 text-lg font-bold text-[#173F2A]">
                        {formatCurrency(sampleSurplus.valueAtRisk)}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[#94A3B8]">
                    Formula: max(0, {sampleSurplus.effectiveAvailable} kg available −{' '}
                    {sampleSurplus.expectedDemand} kg sample demand) = {sampleSurplus.potentialSurplus} kg.
                  </p>
                </div>
              )}

              {activeTool === 'demand' && sampleDemand && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#0F1F18]">
                      7-Day Demand Estimation — {selectedCrop?.cropName}
                    </h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                      Demo Heuristic (Not Live ML)
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl bg-white p-4 border border-[#0F1F18]/10">
                      <p className="text-[#94A3B8]">{t('ui.estRegionalDemand')}</p>
                      <p className="mt-1 text-lg font-bold text-[#0F1F18]">
                        {formatQuantity(sampleDemand.estimatedDemand)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#0F1F18]/10">
                      <p className="text-[#94A3B8]">{t('ui.recommendedToSell')}</p>
                      <p className="mt-1 text-lg font-bold text-[#173F2A]">
                        {formatQuantity(sampleDemand.recommendedSellQty)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#0F1F18]/10">
                      <p className="text-[#94A3B8]">{t('ui.potentialOversupply')}</p>
                      <p className="mt-1 text-lg font-bold text-[#8A5A00]">
                        {formatQuantity(sampleDemand.potentialOversupply)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTool === 'simulator' && sampleSim && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#0F1F18]">
                    Smart Selling Simulator — {selectedCrop?.cropName}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-white p-4 border border-[#0F1F18]/10 space-y-1">
                      <p className="font-semibold text-[#0F1F18]">{t('ui.scenarioSellAllNow')}</p>
                      <p className="text-[#94A3B8]">Gross: {formatCurrency(sampleSim.sellNow.grossRevenue)}</p>
                      <p className="text-base font-bold text-[#173F2A]">
                        Est. Net: {formatCurrency(sampleSim.sellNow.netProfit)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#F59E0B]/60 space-y-1">
                      <p className="font-semibold text-[#0F1F18]">Scenario B: Sell 65% @ +₹3/kg</p>
                      <p className="text-[#94A3B8]">Gross: {formatCurrency(sampleSim.altOffer.grossRevenue)}</p>
                      <p className="text-base font-bold text-[#F59E0B]">
                        Est. Net: {formatCurrency(sampleSim.altOffer.netProfit)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTool === 'insights' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-[#0F1F18]">{t('ui.profitSavingsInsightsDemo')}</h3>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-white p-4 border border-[#0F1F18]/10">
                      <p className="text-[#94A3B8]">{t('ui.totalRecordedRevenueDemo')}</p>
                      <p className="mt-1 text-xl font-bold text-[#0F1F18]">
                        {formatCurrency(totalDemoRevenue)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-4 border border-[#0F1F18]/10">
                      <p className="text-[#94A3B8]">{t('ui.estNetProfitDemo')}</p>
                      <p className="mt-1 text-xl font-bold text-[#173F2A]">
                        {formatCurrency(totalDemoProfit)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTool === 'chat' && (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#0F1F18]">{t('ui.guidanceAssistant')}</h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] text-[#94A3B8]">
                      Deterministic Demo Preview
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#0F1F18] text-white p-3.5 max-w-md">
                    &ldquo;How should I sell my surplus {selectedCrop?.cropName.toLowerCase()}?&rdquo;
                  </div>
                  <div className="rounded-xl bg-white border border-[#0F1F18]/10 p-3.5 text-[#0F1F18]/85">
                    You have {formatQuantity(selectedCrop?.availableQtyKg)} available.{' '}
                    {matchedBuyers.length} regional demo buyers are looking for {selectedCrop?.cropName}
                    — review direct enquiries in Find Buyers or test split-sales in the Simulator.
                  </div>
                </div>
              )}

              <p className="text-[11px] text-[#94A3B8] border-t border-[#0F1F18]/10 pt-3">
                {t('common.estimateDisclaimer')}
              </p>
            </div>
          </div>
        </section>

        {/* 3. Find Buyers Visual Preview */}
        <section className="rounded-2xl border border-[#0F1F18]/10 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0F1F18]/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F6F8F5] text-[#F59E0B]">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#0F1F18]">{t('featuresPage.buyersTitle')}</h2>
                <p className="text-xs text-[#94A3B8]">
                  Filter grocery shops and wholesale buyers by crop, location, and quantity — then track enquiries.
                </p>
              </div>
            </div>
            <Link to="/farmer/find-buyers" className="btn-primary text-xs">
              Explore Find Buyers <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {(matchedBuyers.length > 0 ? matchedBuyers : buyers).slice(0, 2).map((b) => (
              <div key={b.id} className="rounded-xl bg-[#F6F8F5] p-5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[#0F1F18]">{b.businessName}</p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-[#173F2A]">
                    {b.businessType}
                  </span>
                </div>
                <p className="text-[#94A3B8]">{b.location} • {b.distanceHint}</p>
                <p className="font-semibold text-[#0F1F18]">
                  Needs {formatQuantity(b.requiredQuantityKg)} • {b.indicativeOfferRange}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#0F1F18]/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-[#0F1F18]">
              Direct Enquiry Lifecycle ({enquiries.length} demo records):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status="Pending" />
              <span className="text-[#94A3B8]">→</span>
              <StatusBadge status="Accepted" />
              <span className="text-[#94A3B8]">/</span>
              <StatusBadge status="Rejected" />
              <span className="text-[#94A3B8]">→</span>
              <StatusBadge status="Completed" />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

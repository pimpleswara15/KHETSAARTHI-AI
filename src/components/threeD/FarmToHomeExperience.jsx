import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Sparkles, Sprout, Store, Truck, Home as HomeIcon, Package } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { DEMO_MARKET_PRICES } from '../../data/demoMarketPrices';
import { computeFarmPortfolioSummary } from '../../utils/calculations';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTranslation } from '../../hooks/useTranslation';
import WebGLCanvasBoundary from './WebGLCanvasBoundary';

const FarmToHomeCanvas = lazy(() => import('./FarmToHomeCanvas'));

export default function FarmToHomeExperience() {
  const { t } = useTranslation();
  const { farmerCrops, buyers, enquiries } = useAppData();
  const reducedMotion = useReducedMotion();
  const trackRef = useRef(null);
  const stageRefs = useRef([]);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [liteMode, setLiteMode] = useState(false);

  const portfolio = computeFarmPortfolioSummary(farmerCrops, DEMO_MARKET_PRICES);
  const totalHarvestedKg = farmerCrops.reduce((s, c) => s + (Number(c.harvestedQtyKg) || 0), 0);
  const primaryCrop = farmerCrops[0];
  const nashikBench = DEMO_MARKET_PRICES[0];
  const puneBench = DEMO_MARKET_PRICES[1];
  const activeEnqCount = enquiries.filter(
    (e) => e.status === 'Pending' || e.status === 'Accepted'
  ).length;

  useEffect(() => {
    const handleScroll = () => {
      if (!trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      const totalScrollable = Math.max(1, rect.height - window.innerHeight);
      const scrolled = Math.min(Math.max(-rect.top, 0), totalScrollable);
      const progress = scrolled / totalScrollable;
      setScrollProgress(progress);

      const idx = Math.min(4, Math.floor(progress * 4.99));
      setActiveStageIndex(idx);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToStage = (idx) => {
    const target = stageRefs.current[idx];
    if (target) {
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    }
  };

  const stages = [
    {
      id: 'stage-1',
      num: '01',
      label: 'The Farmer & Harvest',
      icon: Sprout,
      headline: "Every harvest begins with a farmer's hard work.",
      body: 'Across Indian agricultural valleys, growers cultivate fresh vegetables with care—yet post-harvest decisions often begin without clear market visibility.',
      bachatTitle: 'BachatAI Harvest Record (Demo)',
      bachatMetric: primaryCrop
        ? `${primaryCrop.cropName}: ${formatQuantity(totalHarvestedKg)} harvested across ${farmerCrops.length} lots`
        : `${farmerCrops.length} farm lots tracked`,
      bachatSub: `Available stock: ${formatQuantity(portfolio.totalAvailableKg)}`,
      actionLabel: 'Manage in My Farm',
      actionTo: '/farmer/my-farm',
    },
    {
      id: 'stage-2',
      num: '02',
      label: 'Fresh Produce & Packing',
      icon: Package,
      headline: 'Every crop deserves the right opportunity.',
      body: 'As freshly picked produce is sorted into crates, identifying uncommitted surplus early prevents spoilage and protects farm earnings.',
      bachatTitle: 'BachatAI Surplus Detection (Demo)',
      bachatMetric:
        portfolio.totalPotentialSurplusKg > 0
          ? `${formatQuantity(portfolio.totalPotentialSurplusKg)} potential surplus detected`
          : 'Uncommitted stock balanced',
      bachatSub: `Est. value at risk: ${formatCurrency(portfolio.totalValueAtRisk)}`,
      actionLabel: 'Open Surplus Detection',
      actionTo: '/farmer/bachat-ai?tab=surplus',
    },
    {
      id: 'stage-3',
      num: '03',
      label: 'The Journey',
      icon: Truck,
      headline: 'Connecting farmers with better selling opportunities.',
      body: 'Before produce hits the road, comparing regional market benchmarks helps farmers weigh transport costs against net selling value.',
      bachatTitle: 'BachatAI Market Insights (Demo)',
      bachatMetric: `${nashikBench.crop}: ₹${nashikBench.indicativePricePerKg}/kg (Nashik) vs ₹${puneBench.indicativePricePerKg}/kg (Pune)`,
      bachatSub: 'Simulated split-sale comparison available in Selling Simulator',
      actionLabel: 'Compare Market Prices',
      actionTo: '/farmer/bachat-ai?tab=prices',
    },
    {
      id: 'stage-4',
      num: '04',
      label: 'The Buyer',
      icon: Store,
      headline: 'Better connections. Better opportunities.',
      body: 'Crates arrive at regional grocery shops and wholesale buyers discovered directly through KhetSaarthi AI—no forced checkout or middleman lock-in.',
      bachatTitle: 'BachatAI Buyer Matching (Demo)',
      bachatMetric: `${buyers.length} regional grocery & wholesale buyers matched`,
      bachatSub: `${activeEnqCount} active direct enquiries in progress`,
      actionLabel: 'Explore Find Buyers',
      actionTo: '/farmer/find-buyers',
    },
    {
      id: 'stage-5',
      num: '05',
      label: 'The Customer',
      icon: HomeIcon,
      headline: "From the farmer's field to the customer's table.",
      body: 'When farmers make informed selling decisions and reach the right buyers on time, fresher produce reaches families with less waste.',
      bachatTitle: 'KhetSaarthi AI • Powered by BachatAI',
      bachatMetric: 'Every Harvest Deserves Its Best Value.',
      bachatSub: 'Explore the farmer workspace, BachatAI Studio, or register your farm.',
      actionLabel: 'Enter BachatAI Studio',
      actionTo: '/farmer/bachat-ai',
      isFinal: true,
    },
  ];

  const activeStage = stages[activeStageIndex] || stages[0];

  const fallbackBackdrop = (
    <div className="h-full w-full bg-gradient-to-br from-[#D1FAE5] via-[#F6F8F5] to-[#E6DCCB] flex items-center justify-center p-6">
      <div className="ivory-glass-panel p-6 max-w-md text-center space-y-2">
        <Sprout className="h-8 w-8 mx-auto text-[#286B45]" />
        <p className="text-sm font-semibold text-[#0F1F18]">
          Farm-to-Home Visual Story (Lite / Non-WebGL View)
        </p>
        <p className="text-xs text-[#94A3B8]">
          Scroll down through the five agricultural stages from harvest to table.
        </p>
      </div>
    </div>
  );

  return (
    <div ref={trackRef} className="relative w-full">
      {/* Sticky 3D Viewport (sits cleanly below sticky public Header) */}
      <div className="sticky top-[61px] h-[calc(100vh-61px)] min-h-[540px] w-full overflow-hidden bg-[#E9D8B4]">
        {!liteMode && !reducedMotion ? (
          <WebGLCanvasBoundary
            fallbackTitle="3D Journey Fallback"
            fallbackDescription="Showing lightweight story cards while keeping all KhetSaarthi AI tools active."
          >
            <Suspense fallback={fallbackBackdrop}>
              <FarmToHomeCanvas scrollProgress={scrollProgress} />
            </Suspense>
          </WebGLCanvasBoundary>
        ) : (
          fallbackBackdrop
        )}

        {/* Subtle Top/Bottom Gradient for crisp legibility */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F1F18]/45 via-transparent to-[#0F1F18]/25"
          aria-hidden="true"
        />

        {/* Compact Top Brand Lockup + Stage Progress + Lite Toggle */}
        <div className="pointer-events-none absolute top-4 inset-x-0 z-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
          <div className="pointer-events-auto ivory-glass-panel px-4 py-2 flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
            <div className="text-xs">
              <span className="font-bold text-[#0F1F18]">KhetSaarthi AI</span>
              <span className="mx-1.5 text-[#94A3B8]">•</span>
              <span className="font-medium text-[#286B45]">Powered by BachatAI</span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {/* Stage Quick Navigation */}
            <div className="hidden md:flex items-center gap-1 rounded-full bg-[#F6F8F5]/90 backdrop-blur-md border border-[#F59E0B]/30 p-1">
              {stages.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => scrollToStage(idx)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    activeStageIndex === idx
                      ? 'bg-[#0F1F18] text-[#F6F8F5]'
                      : 'text-[#0F1F18]/70 hover:text-[#0F1F18]'
                  }`}
                >
                  {st.num}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setLiteMode((v) => !v)}
              className="rounded-full bg-white/90 backdrop-blur border border-[#0F1F18]/15 px-3 py-1.5 text-[11px] font-medium text-[#0F1F18] hover:bg-white"
            >
              {liteMode ? 'Enable 3D Scene' : 'Lite View'}
            </button>
          </div>
        </div>

        {/* Active Stage HUD Panel (Bottom-Left Ivory Glass) + BachatAI Card (Bottom-Right White Glass) */}
        <div className="pointer-events-none absolute bottom-6 inset-x-0 z-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-4 lg:grid-cols-12 items-end">
            {/* Narrative Stage Panel */}
            <div className="lg:col-span-7 pointer-events-auto">
              <div className="ivory-glass-panel p-5 sm:p-6 space-y-3 max-w-2xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#0F1F18]">
                    <activeStage.icon className="h-3.5 w-3.5 text-[#286B45]" />
                    Stage {activeStage.num} — {activeStage.label}
                  </span>
                  <span className="text-[11px] font-medium text-[#94A3B8]">
                    {Math.round(scrollProgress * 100)}% Journey
                  </span>
                </div>

                <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-[#0F1F18] leading-tight">
                  {activeStage.headline}
                </h1>

                <p className="text-xs sm:text-sm text-[#0F1F18]/80 leading-relaxed">
                  {activeStage.body}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link to="/register" className="btn-primary py-2 px-4 text-xs sm:text-sm">
                    Start Your Farm Journey
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link to="/farmer/bachat-ai" className="btn-champagne py-2 px-4 text-xs sm:text-sm">
                    Explore BachatAI
                  </Link>
                  {activeStageIndex === 0 && (
                    <button
                      type="button"
                      onClick={() => scrollToStage(1)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#0F1F18]/15 bg-white/80 px-3 py-1.5 text-[11px] font-medium text-[#0F1F18] hover:bg-white"
                    >
                      <span>{t('ui.scroll')}</span>
                      <ChevronDown className="h-3.5 w-3.5 animate-bounce" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Restrained BachatAI Data Panel */}
            <div className="lg:col-span-5 lg:justify-self-end w-full max-w-md pointer-events-auto">
              <div className="white-glass-panel p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {activeStage.bachatTitle}
                  </span>
                </div>
                <p className="text-sm sm:text-base font-bold text-[#0F1F18]">
                  {activeStage.bachatMetric}
                </p>
                <p className="text-xs text-[#94A3B8]">{activeStage.bachatSub}</p>
                <div className="pt-1 flex items-center justify-between border-t border-[#0F1F18]/10">
                  <Link
                    to={activeStage.actionTo}
                    className="text-xs font-semibold text-[#286B45] hover:underline"
                  >
                    {activeStage.actionLabel} →
                  </Link>
                  {activeStageIndex < 4 && (
                    <button
                      type="button"
                      onClick={() => scrollToStage(activeStageIndex + 1)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F1F18]/70 hover:text-[#0F1F18]"
                    >
                      <span>{t('ui.nextStage')}</span>
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll-Driven Invisible Chapter Anchors (Zero scroll hijacking) */}
      <div className="relative z-10 pointer-events-none -mt-[40vh]">
        {stages.map((st, idx) => (
          <div
            key={st.id}
            ref={(el) => {
              stageRefs.current[idx] = el;
            }}
            className="h-[72vh] w-full"
            aria-hidden="true"
          />
        ))}
      </div>
    </div>
  );
}

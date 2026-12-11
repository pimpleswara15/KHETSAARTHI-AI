import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MapPin, Sparkles, Sprout, Store, Zap } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { DEMO_MARKET_PRICES } from '../../data/demoMarketPrices';
import { computeFarmPortfolioSummary } from '../../utils/calculations';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import FarmToHomeExperience from '../../components/threeD/FarmToHomeExperience';
import CropShowcase3D from '../../components/threeD/CropShowcase3D';
import StatusBadge from '../../components/common/StatusBadge';

export default function LandingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { enterOfflineDemo } = useAuth();
  const { farmerCrops, buyers, enquiries, profitRecords } = useAppData();
  useDocumentTitle('Every Harvest Deserves Its Best Value');
  const [selectedExp, setSelectedExp] = useState('bachat');

  const startDemo = () => {
    enterOfflineDemo('farmer');
    navigate('/farmer/dashboard');
  };

  const portfolio = computeFarmPortfolioSummary(farmerCrops, DEMO_MARKET_PRICES);
  const demoSavedKg = profitRecords.reduce((s, r) => s + r.produceSavedKg, 0);
  const demoValueSold = profitRecords.reduce((s, r) => s + r.estimatedRevenue, 0);
  const completedEnquiries = enquiries.filter((e) => e.status === 'Completed').length;

  const workflowSteps = t('landing.workflowSteps');

  return (
    <div className="bg-[#F6F8F5] text-[#0F1F18] pb-20">
      {/* Connected 5-Stage 3D Farm-to-Home Experience */}
      <FarmToHomeExperience />

      {/* Judge demo entry point — one tap into a working cockpit */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#f59e0b]/45 bg-[#fffbeb] p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f59e0b] text-[#0f1f18]">
              <Zap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#7c2d12]">{t('demo.judgeMode')}</p>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#7c2d12]/80">
                {t('demo.subtitle')}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#b45309]">{t('demo.noSignup')}</p>
            </div>
          </div>
          <button type="button" onClick={startDemo} className="btn-champagne w-full sm:w-auto min-h-[48px] px-5">
            {t('demo.start')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* The Problem */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#0F1F18]/10 bg-white p-8 sm:p-10 grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              {t('landing.problemHeading')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F18]">
              {t('landing.problemTitle')}
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-4">
            <p className="text-base text-[#0F1F18]/85 leading-relaxed">
              {t('landing.problemLead')}
            </p>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl bg-[#F6F8F5] p-3.5 border border-[#0F1F18]/10">
                <p className="font-semibold text-[#0F1F18]">{t('landing.problems.p1Title')}</p>
                <p className="mt-1 text-[#94A3B8]">{t('landing.problems.p1Desc')}</p>
              </div>
              <div className="rounded-xl bg-[#F6F8F5] p-3.5 border border-[#0F1F18]/10">
                <p className="font-semibold text-[#0F1F18]">{t('landing.problems.p2Title')}</p>
                <p className="mt-1 text-[#94A3B8]">{t('landing.problems.p2Desc')}</p>
              </div>
              <div className="rounded-xl bg-[#F6F8F5] p-3.5 border border-[#0F1F18]/10">
                <p className="font-semibold text-[#0F1F18]">{t('landing.problems.p3Title')}</p>
                <p className="mt-1 text-[#94A3B8]">{t('landing.problems.p3Desc')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The KhetSaarthi Solution — 3 Distinct Interactive Experiences */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              {t('landing.solutionHeading')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F18]">
              {t('landing.solutionLead')}
            </h2>
          </div>
          <Link to="/features" className="text-sm font-semibold text-[#173F2A] hover:underline">
            Explore full interactive demo →
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-stretch">
          {/* Experience Switcher */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            {[
              {
                id: 'farm',
                title: 'My Farm',
                subtitle: 'Manage crops, harvests, and availability.',
                icon: Sprout,
              },
              {
                id: 'bachat',
                title: 'BachatAI Studio',
                subtitle: 'Understand prices, surplus, demand, and selling scenarios.',
                icon: Sparkles,
              },
              {
                id: 'buyers',
                title: 'Find Buyers',
                subtitle: 'Discover potential grocery and wholesale buyers.',
                icon: Store,
              },
            ].map((exp) => {
              const Icon = exp.icon;
              const active = selectedExp === exp.id;
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => setSelectedExp(exp.id)}
                  className={`flex-1 rounded-2xl border p-5 text-left transition-all flex items-start gap-3.5 ${
                    active
                      ? 'border-[#F59E0B] bg-white shadow-[0_6px_20px_rgba(15,31,24,0.06)]'
                      : 'border-[#0F1F18]/10 bg-white/70 hover:bg-white'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${
                      active ? 'bg-[#173F2A] text-white' : 'bg-[#D1FAE5] text-[#173F2A]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0F1F18]">{exp.title}</h3>
                    <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">{exp.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive Live Preview Panel */}
          <div className="lg:col-span-8 rounded-2xl border border-[#0F1F18]/10 bg-white p-6 sm:p-8 flex flex-col justify-between">
            {selectedExp === 'farm' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0F1F18]/10 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
                      My Farm Workspace Preview (Demo Data)
                    </span>
                    <h3 className="text-xl font-bold text-[#0F1F18]">{t('ui.registeredHarvestLots')}</h3>
                  </div>
                  <Link to="/farmer/my-farm" className="btn-primary py-2 px-4 text-xs">
                    Open My Farm
                  </Link>
                </div>

                <div className="space-y-3">
                  {farmerCrops.slice(0, 3).map((crop) => (
                    <div
                      key={crop.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F6F8F5] px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#0F1F18]">{crop.cropName}</p>
                        <p className="text-[#94A3B8]">
                          Harvested {formatQuantity(crop.harvestedQtyKg)} • Available{' '}
                          {formatQuantity(crop.availableQtyKg)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-[#0F1F18]">
                          {formatCurrency(crop.sellingPricePerKg)} / kg
                        </span>
                        <StatusBadge status={crop.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedExp === 'bachat' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0F1F18]/10 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
                      BachatAI Studio Preview (Sample Estimates)
                    </span>
                    <h3 className="text-xl font-bold text-[#0F1F18]">
                      Prices, Surplus Detection & Selling Simulator
                    </h3>
                  </div>
                  <Link to="/farmer/bachat-ai" className="btn-champagne py-2 px-4 text-xs">
                    Open BachatAI Studio
                  </Link>
                </div>

                <div className="grid gap-4 sm:grid-cols-3 text-xs">
                  <div className="rounded-xl bg-[#F6F8F5] p-4 space-y-1">
                    <p className="text-[#94A3B8]">{t('ui.regionalBenchmarkSpread')}</p>
                    <p className="text-lg font-bold text-[#0F1F18]">₹23 → ₹27 / kg</p>
                    <p className="text-[11px] text-[#94A3B8]">{t('ui.tomatoNashikPuneDemo')}</p>
                  </div>
                  <div className="rounded-xl bg-[#FBF4E2] border border-[#F59E0B]/50 p-4 space-y-1">
                    <p className="text-[#8A5A00]">{t('ui.potential7dSurplus')}</p>
                    <p className="text-lg font-bold text-[#8A5A00]">
                      {formatQuantity(portfolio.totalPotentialSurplusKg)}
                    </p>
                    <p className="text-[11px] text-[#8A5A00]">
                      Est. {formatCurrency(portfolio.totalValueAtRisk)} at risk
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#D1FAE5]/50 p-4 space-y-1">
                    <p className="text-[#0F1F18]/75">{t('ui.connectedTools')}</p>
                    <p className="text-lg font-bold text-[#173F2A]">6 Modules</p>
                    <p className="text-[11px] text-[#0F1F18]/70">{t('ui.readsFromMyFarm')}</p>
                  </div>
                </div>
              </div>
            )}

            {selectedExp === 'buyers' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0F1F18]/10 pb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
                      Direct Buyer Discovery (Fictional Demo Buyers)
                    </span>
                    <h3 className="text-xl font-bold text-[#0F1F18]">
                      Grocery Shops & Wholesale Buyers
                    </h3>
                  </div>
                  <Link to="/farmer/find-buyers" className="btn-primary py-2 px-4 text-xs">
                    Open Find Buyers
                  </Link>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {buyers.slice(0, 2).map((b) => (
                    <div key={b.id} className="rounded-xl bg-[#F6F8F5] p-4 space-y-1.5 text-xs">
                      <p className="font-bold text-[#0F1F18]">{b.businessName}</p>
                      <p className="text-[#94A3B8] flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-[#173F2A]" />
                        {b.location}
                      </p>
                      <p className="text-[#173F2A] font-semibold">
                        Needs {formatQuantity(b.requiredQuantityKg)} • {b.indicativeOfferRange}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-5 text-[11px] text-[#94A3B8] border-t border-[#0F1F18]/10 pt-3">
              Demo figures shown above update dynamically from your My Farm inventory in this browser session.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works — 5-step connected workflow */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 space-y-6">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F18]">
          {t('landing.workflowTitle')}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.isArray(workflowSteps) &&
            workflowSteps.map((step, idx) => (
              <div key={idx} className="rounded-xl border border-[#0F1F18]/10 bg-white p-4 space-y-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F6F8F5] text-xs font-bold text-[#F59E0B]">
                  {idx + 1}
                </span>
                <p className="text-sm font-semibold text-[#0F1F18]">{step}</p>
              </div>
            ))}
        </div>
      </section>

      {/* Interactive 3D Crop Showcase */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <CropShowcase3D />
      </section>

      {/* Recorded Demo Impact + Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 space-y-8">
        <div className="rounded-2xl border border-[#F59E0B]/40 bg-white p-6 sm:p-8 grid gap-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-[#94A3B8]">{t('ui.produceRescuedDemo')}</p>
            <p className="mt-1 text-2xl font-bold text-[#173F2A]">{formatQuantity(demoSavedKg)}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#94A3B8]">{t('ui.buyerConnectionsDemo')}</p>
            <p className="mt-1 text-2xl font-bold text-[#0F1F18]">
              {buyers.length} Buyers • {completedEnquiries} Completed
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#94A3B8]">{t('ui.estValueSoldDemo')}</p>
            <p className="mt-1 text-2xl font-bold text-[#F59E0B]">{formatCurrency(demoValueSold)}</p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0F1F18] text-[#F6F8F5] p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              KhetSaarthi AI • {t('brand.poweredBy')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Every Harvest Deserves Its Best Value.
            </h2>
            <p className="text-sm text-[#D1FAE5]/85 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#F59E0B] shrink-0" />
              <span>{t('ui.footerPitchLine')}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/register" className="btn-champagne px-5 py-3 text-sm">
              {t('landing.heroPrimaryCta')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/farmer/dashboard" className="btn-secondary px-5 py-3 text-sm">
              Farmer Dashboard
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

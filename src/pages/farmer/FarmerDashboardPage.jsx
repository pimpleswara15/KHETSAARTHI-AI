import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { AlertTriangle, ArrowRight, CheckCircle2, Sparkles, Sprout, Users } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { DEMO_MARKET_PRICES } from '../../data/demoMarketPrices';
import { computeFarmPortfolioSummary } from '../../utils/calculations';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import DemoBanner from '../../components/common/DemoBanner';
import StatusBadge from '../../components/common/StatusBadge';
import ChartContainer from '../../components/common/ChartContainer';
import WebGLCanvasBoundary from '../../components/threeD/WebGLCanvasBoundary';

const DashboardMiniFarmCanvas = lazy(() =>
  import('../../components/threeD/DashboardMiniFarmCanvas')
);

export default function FarmerDashboardPage() {
  const { t } = useTranslation();
  const { farmerProfile, farmerCrops, enquiries, profitRecords } = useAppData();
  useDocumentTitle(t('nav.overview'));

  const portfolio = computeFarmPortfolioSummary(farmerCrops, DEMO_MARKET_PRICES);
  const farmerEnquiries = enquiries.filter((e) => e.farmerId === farmerProfile.id);
  const pendingEnquiries = farmerEnquiries.filter((e) => e.status === 'Pending');
  const totalDemoRevenue = profitRecords.reduce((sum, r) => sum + r.estimatedRevenue, 0);

  const demandVsAvailabilityData = farmerCrops.map((crop) => {
    const mkt = DEMO_MARKET_PRICES.find((m) => m.crop === crop.cropName);
    const est7dDemand = (mkt ? mkt.baselineDailyDemandKg : 90) * 7;
    return {
      name: crop.cropName,
      AvailableKg: Number(crop.availableQtyKg) || 0,
      Est7dDemandKg: est7dDemand,
    };
  });

  const nashikTomato = DEMO_MARKET_PRICES[0];
  const puneTomato = DEMO_MARKET_PRICES[1];
  const marketTrendData = nashikTomato.weeklyHistory.map((pt, idx) => ({
    day: pt.day,
    Nashik: pt.price,
    Pune: puneTomato.weeklyHistory[idx]?.price ?? pt.price,
  }));

  const recommendedNextAction = portfolio.flaggedCrop
    ? {
        title: `Review ${portfolio.flaggedCrop.cropName} Surplus & Buyer Offers`,
        detail: `Calculated from My Farm + 7d demo baseline: ~${formatQuantity(
          portfolio.flaggedCrop.surplusKg
        )} (${formatCurrency(portfolio.flaggedCrop.valueAtRisk)} est.) may exceed local demand.`,
        primaryTo: '/farmer/bachat-ai?tab=surplus',
        primaryLabel: 'Open Surplus Calculator',
        secondaryTo: '/farmer/find-buyers',
        secondaryLabel: `View ${pendingEnquiries.length} Pending Enquiries`,
      }
    : {
        title: 'All Registered Crop Lots Within Demand Baseline',
        detail:
          'Compare regional markets in BachatAI Studio or review incoming enquiries from grocery buyers.',
        primaryTo: '/farmer/bachat-ai?tab=prices',
        primaryLabel: 'Check Market Prices',
        secondaryTo: '/farmer/find-buyers',
        secondaryLabel: 'Find Buyers',
      };

  return (
    <div className="space-y-6">
      {/* Subtle Farm Visual Welcome Header */}
      <div className="relative overflow-hidden rounded-2xl border border-[#0F1F18]/15 bg-[#0B291E] min-h-[190px]">
        <div className="absolute inset-0 z-0 opacity-75">
          <WebGLCanvasBoundary fallbackTitle="Digital Farm Header">
            <Suspense fallback={null}>
              <DashboardMiniFarmCanvas crops={farmerCrops} />
            </Suspense>
          </WebGLCanvasBoundary>
        </div>
        <div
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#0F1F18]/95 via-[#0F1F18]/78 to-transparent"
          aria-hidden="true"
        />
        <div className="relative z-20 p-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/40 bg-white/10 px-3 py-0.5 text-[11px] font-medium text-[#F6F8F5]">
              <span>{farmerProfile.farmName}</span>
              <span>•</span>
              <span>{farmerProfile.location}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {t('farmerDashboard.welcome')}, {farmerProfile.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-[#D1FAE5]/85">
              {t('farmerDashboard.subtitle')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/farmer/my-farm" className="btn-secondary py-2 px-3.5 text-xs">
              {t('nav.myFarm')}
            </Link>
            <Link to="/farmer/bachat-ai" className="btn-champagne py-2 px-4 text-xs">
              {t('nav.bachatAI')}
            </Link>
          </div>
        </div>
      </div>

      <DemoBanner />

      {/* Three Core Questions Answered Immediately */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Q1: What produce do I currently have? */}
        <div className="rounded-2xl border border-[#0F1F18]/10 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              1. Current Produce (Actual Record)
            </span>
            <Sprout className="h-4 w-4 text-[#173F2A]" />
          </div>
          <p className="text-2xl font-bold text-[#0F1F18]">
            {formatQuantity(portfolio.totalAvailableKg)}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {farmerCrops.map((c) => (
              <span
                key={c.id}
                className="rounded-md bg-[#F6F8F5] px-2.5 py-1 text-[11px] font-medium text-[#0F1F18]"
              >
                {c.cropName}: {formatQuantity(c.availableQtyKg)}
              </span>
            ))}
          </div>
        </div>

        {/* Q2: Is any produce at risk of becoming surplus? */}
        <div
          className={`rounded-2xl border p-5 space-y-3 ${
            portfolio.totalPotentialSurplusKg > 0
              ? 'border-[#F59E0B] bg-[#FBF4E2]'
              : 'border-[#0F1F18]/10 bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A5A00]">
              2. Surplus Risk (Calculated Estimate)
            </span>
            {portfolio.totalPotentialSurplusKg > 0 ? (
              <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[#173F2A]" />
            )}
          </div>
          <p className="text-2xl font-bold text-[#0F1F18]">
            {portfolio.totalPotentialSurplusKg > 0
              ? formatQuantity(portfolio.totalPotentialSurplusKg)
              : 'No Surplus Risk'}
          </p>
          <p className="text-xs text-[#0F1F18]/80">
            {portfolio.totalPotentialSurplusKg > 0
              ? `Est. ${formatCurrency(portfolio.totalValueAtRisk)} value at risk against 7-day demo demand baseline.`
              : 'Uncommitted quantities align with 7-day demo demand baseline.'}
          </p>
        </div>

        {/* Q3: What should I do next? */}
        <div className="rounded-2xl border border-[#F59E0B]/50 bg-white p-5 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
                3. Recommended Next Action (Demo)
              </span>
              <Sparkles className="h-4 w-4 text-[#F59E0B]" />
            </div>
            <h2 className="text-sm font-bold text-[#0F1F18]">{recommendedNextAction.title}</h2>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              {recommendedNextAction.detail}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link to={recommendedNextAction.primaryTo} className="btn-primary py-1.5 px-3 text-xs">
              {recommendedNextAction.primaryLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to={recommendedNextAction.secondaryTo} className="btn-secondary py-1.5 px-3 text-xs">
              {recommendedNextAction.secondaryLabel}
            </Link>
          </div>
        </div>
      </div>

      {/* Focused Analytical Charts (2 high-signal charts, clear units) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartContainer
          title="Crop Availability vs 7-Day Demo Demand (kg)"
          subtitle="Available stock (Actual Record) compared with 7d regional baseline (Demo Estimate)"
          badge="kg"
          heightClass="h-60"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={demandVsAvailabilityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#222B2718" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#0F1F18' }} />
              <YAxis tick={{ fontSize: 11, fill: '#0F1F18' }} unit=" kg" />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="AvailableKg" name="Available Stock (kg)" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Est7dDemandKg" name="Est. 7d Demand (kg)" fill="#173F2A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          title="Indicative Tomato Market Trend (₹/kg)"
          subtitle="Nashik vs Pune regional wholesale yards"
          badge="Demo Data"
          heightClass="h-60"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={marketTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#222B2718" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#0F1F18' }} />
              <YAxis tick={{ fontSize: 11, fill: '#0F1F18' }} domain={[20, 30]} unit=" ₹" />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="Nashik" name="Nashik (₹/kg)" stroke="#0F1F18" strokeWidth={2} />
              <Line type="monotone" dataKey="Pune" name="Pune (₹/kg)" stroke="#173F2A" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Recent Enquiries & Recorded Demo Revenue Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-[#0F1F18]/10 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F1F18] flex items-center gap-2">
              <Users className="h-4 w-4 text-[#173F2A]" />
              <span>{t('farmerDashboard.recentEnquiries')}</span>
            </h2>
            <Link to="/farmer/find-buyers" className="text-xs font-semibold text-[#173F2A] hover:underline">
              {t('farmerDashboard.viewAll')}
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {farmerEnquiries.slice(0, 3).map((enq) => (
              <div
                key={enq.id}
                className="rounded-xl border border-[#0F1F18]/10 bg-[#F6F8F5]/60 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#0F1F18] truncate">{enq.buyerName}</p>
                  <StatusBadge status={enq.status} />
                </div>
                <p className="text-xs text-[#94A3B8]">
                  {enq.cropName} • {formatQuantity(enq.requestedQtyKg)}
                </p>
                {enq.proposedPricePerKg && (
                  <p className="text-xs font-semibold text-[#173F2A]">
                    {formatCurrency(enq.proposedPricePerKg)} / kg
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-[#0F1F18]/10 bg-white p-5 flex flex-col justify-between space-y-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Recorded Selling History (Demo Data)
            </span>
            <p className="mt-2 text-2xl font-bold text-[#0F1F18]">
              {formatCurrency(totalDemoRevenue)}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Total estimated revenue across {profitRecords.length} demo harvest records.
            </p>
          </div>
          <div className="flex items-center justify-between border-t border-[#0F1F18]/10 pt-3 text-xs">
            <span className="text-[#94A3B8]">{t('ui.optionalVerification')}:</span>
            <StatusBadge status={farmerProfile.verificationStatus} />
          </div>
        </div>
      </div>
    </div>
  );
}

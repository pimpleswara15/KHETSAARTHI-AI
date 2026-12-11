import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Sprout,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import DemoBanner from '../../components/common/DemoBanner';
import StatusBadge from '../../components/common/StatusBadge';
import QualityPassport from '../../components/farmer/QualityPassport';

const PATH_LABEL_KEYS = {
  mandi: 'farmerDashboard.pathMandi',
  direct: 'farmerDashboard.pathDirect',
  split: 'farmerDashboard.pathSplit',
};

function pathLabel(t, id) {
  return t(PATH_LABEL_KEYS[id] || 'farmerDashboard.pathMandi');
}

export default function FarmerDashboardPage() {
  const { t } = useTranslation();
  const { farmerProfile, farmerCrops, enquiries, intelligenceOverview } = useAppData();
  useDocumentTitle(t('nav.overview'));

  const [passportCrop, setPassportCrop] = useState(null);

  const sellingPlan = intelligenceOverview?.sellingPlan;
  const harvestClock = intelligenceOverview?.harvestClock;
  const surplusRescue = intelligenceOverview?.surplusRescue;
  const demandRadar = intelligenceOverview?.demandRadar;
  const buyerMatches = intelligenceOverview?.buyerMatches;

  const farmerEnquiries = enquiries.filter((e) => e.farmerId === farmerProfile.id);
  const pendingEnquiries = farmerEnquiries.filter((e) => e.status === 'Pending');

  const plans = useMemo(
    () => (sellingPlan?.items || []).filter((item) => item.availableKg > 0),
    [sellingPlan]
  );

  const topPlan = useMemo(() => {
    if (plans.length === 0) return null;
    return [...plans].sort(
      (a, b) => b.savingsVsMandi - a.savingsVsMandi || b.bestNetRevenue - a.bestNetRevenue
    )[0];
  }, [plans]);

  const individualCrop = topPlan
    ? farmerCrops.find((crop) => String(crop.id) === String(topPlan.cropId))
    : null;

  const demandItem = topPlan
    ? (demandRadar?.items || []).find((item) => String(item.cropId) === String(topPlan.cropId))
    : null;

  const matchedBuyerNames = topPlan?.matchingBuyerNames || [];
  const savings = Math.max(0, Math.round(topPlan?.savingsVsMandi || 0));
  const hasSavings = savings > 0;
  const bestPathId = topPlan?.bestPathId || 'mandi';

  const nextActions = [];
  if (harvestClock?.topPriorityCrop) {
    nextActions.push({
      key: 'priority',
      icon: Clock3,
      title: t('farmerDashboard.contactBuyers'),
      detail: `${harvestClock.topPriorityCrop.cropName} · ${harvestClock.topPriorityCrop.daysSinceHarvest} ${t('qualityPassport.days')}`,
      to: '/farmer/find-buyers',
    });
  }
  const surplusItem = (surplusRescue?.items || []).find((item) => item.potentialUnsoldKg > 0);
  if (surplusItem) {
    nextActions.push({
      key: 'surplus',
      icon: AlertTriangle,
      title: t('bachatAI.tabs.surplus'),
      detail: `${surplusItem.cropName} · ~${formatQuantity(surplusItem.potentialUnsoldKg)} · ${formatCurrency(surplusItem.estimatedValueAtRisk)}`,
      to: '/farmer/bachat-ai?tab=surplus',
    });
  }
  if (topPlan?.reference) {
    nextActions.push({
      key: 'benchmark',
      icon: TrendingUp,
      title: t('bachatAI.tabs.prices'),
      detail: `${topPlan.reference.pricePerKg != null ? `₹${topPlan.reference.pricePerKg}/kg` : ''} · ${topPlan.reference.asOf || ''}`,
      to: '/farmer/bachat-ai?tab=prices',
    });
  }

  const statCards = [
    {
      key: 'produce',
      label: t('farmerDashboard.statProduce'),
      value: formatQuantity(sellingPlan?.summary?.totalAvailableKg || 0),
      icon: Sprout,
      tone: 'default',
    },
    {
      key: 'risk',
      label: t('farmerDashboard.statAtRisk'),
      value: formatCurrency(surplusRescue?.summary?.totalEstimatedValueAtRisk || 0),
      icon: AlertTriangle,
      tone: (surplusRescue?.summary?.totalEstimatedValueAtRisk || 0) > 0 ? 'warn' : 'ok',
    },
    {
      key: 'enquiries',
      label: t('farmerDashboard.statEnquiries'),
      value: pendingEnquiries.length,
      icon: Users,
      tone: 'default',
    },
  ];

  return (
    <div className="space-y-6">
      <DemoBanner />

      {!topPlan && farmerCrops.length > 0 ? (
        <section className="rounded-2xl border border-[#0F1F18]/10 bg-white p-8 text-center text-sm text-[#64748B]">
          {t('farmerDashboard.analysing')}
        </section>
      ) : !topPlan ? (
        <section className="rounded-2xl border border-[#0F1F18]/10 bg-white p-8 text-center space-y-3">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D1FAE5] text-[#173F2A]">
            <Sprout className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-bold text-[#0F1F18]">{t('farmerDashboard.noCropsTitle')}</h1>
          <p className="mx-auto max-w-md text-sm text-[#64748B]">{t('farmerDashboard.noCropsBody')}</p>
          <Link to="/farmer/my-farm" className="btn-primary inline-flex">
            {t('farmerDashboard.addFirstCrop')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <>
          {/* Decision hero: one dominant recommendation, honest basis, one tap to act */}
          <section className="overflow-hidden rounded-2xl border border-[#0F1F18]/15 bg-[#0B291E] text-white">
            <div className="p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#34D399]">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('farmerDashboard.decisionEyebrow')}
                  </p>
                  <h1 className="text-xl font-bold leading-tight sm:text-2xl">
                    {topPlan.cropName}
                    <span className="text-white/60"> · </span>
                    {pathLabel(t, bestPathId)}
                  </h1>
                </div>
                <span className="rounded-full border border-[#34D399]/40 bg-[#173F2A] px-3 py-1 text-xs font-medium text-[#34D399]">
                  {t('farmerDashboard.today')}
                </span>
              </div>

              <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
                <p className="text-3xl font-bold tracking-tight text-[#34D399] sm:text-4xl">
                  {hasSavings
                    ? `+${formatCurrency(savings)}`
                    : formatCurrency(topPlan.bestNetRevenue)}
                </p>
                <p className="pb-1 text-sm text-white/80">
                  {hasSavings
                    ? t('farmerDashboard.decisionAmountLabel')
                    : t('farmerDashboard.noSavings')}
                </p>
              </div>

              <p className="max-w-2xl text-xs leading-relaxed text-white/65">
                {t('farmerDashboard.decisionBasis')}{' '}
                <span className="text-white/50">{t('farmerDashboard.decisionNotLive')}</span>
              </p>

              <div className="flex flex-wrap gap-2.5">
                {individualCrop && (
                  <button
                    type="button"
                    onClick={() => setPassportCrop(individualCrop)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#34D399] px-4 py-2 text-sm font-semibold text-[#0B291E] hover:bg-[#6EE7B7]"
                  >
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    {t('farmerDashboard.openPassport')}
                  </button>
                )}
                <a
                  href="#selling-plan"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/25 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
                >
                  {t('farmerDashboard.viewPlan')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  to="/farmer/find-buyers"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/25 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  {t('farmerDashboard.contactBuyers')}
                </Link>
              </div>
            </div>

            {/* Compact three-path comparison, always labelled with the demo basis */}
            <div
              id="selling-plan"
              className="grid scroll-mt-24 gap-px bg-white/10 sm:grid-cols-3"
            >
              {['mandi', 'direct', 'split'].map((pathId) => {
                const path = topPlan.paths?.[pathId];
                const isBest = pathId === bestPathId;
                return (
                  <div key={pathId} className="bg-[#0B291E] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-white/70">{pathLabel(t, pathId)}</p>
                      {isBest && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/15 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-[#34D399]">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          {t('farmerDashboard.bestPath')}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-lg font-bold text-white">
                      {path?.available ? formatCurrency(path.netRevenue) : '—'}
                    </p>
                    <p className="text-xs text-white/55">{t('farmerDashboard.netAfterCosts')}</p>
                    {!path?.available && (
                      <p className="mt-1 text-xs text-white/45">
                        {path?.reasonCode === 'no_buyer_offer'
                          ? t('copilot.qBuyers')
                          : path?.reasonCode === 'fewer_than_two_offers'
                          ? t('farmerDashboard.contactBuyers')
                          : ''}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Three honest facts */}
          <div className="grid gap-3 sm:grid-cols-3">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.key}
                  className={`rounded-2xl border bg-white p-4 ${
                    card.tone === 'warn' ? 'border-[#F59E0B]/50 bg-[#FBF4E2]' : 'border-[#0F1F18]/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      {card.label}
                    </p>
                    <Icon
                      className={`h-4 w-4 ${card.tone === 'warn' ? 'text-[#B45309]' : 'text-[#173F2A]'}`}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2 text-xl font-bold text-[#0F1F18]">{card.value}</p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Do these next */}
            <section className="rounded-2xl border border-[#0F1F18]/10 bg-white p-5 lg:col-span-7">
              <h2 className="text-sm font-bold text-[#0F1F18]">{t('farmerDashboard.nextActions')}</h2>
              <div className="mt-3 divide-y divide-[#0F1F18]/10">
                {nextActions.length === 0 && (
                  <p className="py-3 text-sm text-[#64748B]">{t('farmerDashboard.noSavings')}</p>
                )}
                {nextActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <Link
                      key={action.key}
                      to={action.to}
                      className="flex min-h-[52px] items-center gap-3 py-3 text-sm hover:text-[#173F2A]"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDF2EE] text-[#173F2A]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-[#0F1F18]">{action.title}</span>
                        <span className="block truncate text-xs text-[#64748B]">{action.detail}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Why this recommendation */}
            <section className="rounded-2xl border border-[#0F1F18]/10 bg-white p-5 lg:col-span-5">
              <h2 className="text-sm font-bold text-[#0F1F18]">{t('farmerDashboard.whyTitle')}</h2>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[#64748B]">{t('farmerDashboard.ageDays')}</dt>
                  <dd className="font-semibold text-[#0F1F18]">{topPlan.ageDays}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[#64748B]">{t('farmerDashboard.spoilageLoss')}</dt>
                  <dd className="font-semibold text-[#0F1F18]">{topPlan.spoilage.lossPercent}%</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[#64748B]">{t('farmerDashboard.matchedDemand')}</dt>
                  <dd className="font-semibold text-[#0F1F18]">
                    {formatQuantity(demandItem?.platformBuyerDemandKg || 0)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[#64748B]">{t('farmerDashboard.benchmarkNote')}</dt>
                  <dd className="text-right font-semibold text-[#0F1F18]">
                    {topPlan.reference?.pricePerKg != null
                      ? `₹${topPlan.reference.pricePerKg}/kg`
                      : '—'}
                    {topPlan.reference?.asOf && (
                      <span className="block text-xs font-normal text-[#64748B]">
                        {topPlan.reference.asOf}
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
              {matchedBuyerNames.length > 0 && (
                <p className="mt-3 border-t border-[#0F1F18]/10 pt-3 text-xs text-[#64748B]">
                  <span className="font-semibold text-[#0F1F18]">
                    {t('farmerDashboard.matchedBuyers')}:
                  </span>{' '}
                  {matchedBuyerNames.join(', ')}
                </p>
              )}
            </section>
          </div>
        </>
      )}

      {/* Recent enquiries */}
      <section className="rounded-2xl border border-[#0F1F18]/10 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F1F18]">
            <Users className="h-4 w-4 text-[#173F2A]" aria-hidden="true" />
            {t('farmerDashboard.recentEnquiries')}
          </h2>
          <Link to="/farmer/find-buyers" className="text-xs font-semibold text-[#173F2A] hover:underline">
            {t('farmerDashboard.viewAll')}
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {farmerEnquiries.slice(0, 3).map((enq) => (
            <div
              key={enq.id}
              className="rounded-xl border border-[#0F1F18]/10 bg-[#F6F8F5]/60 p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-bold text-[#0F1F18]">{enq.buyerName}</p>
                <StatusBadge status={enq.status} />
              </div>
              <p className="text-xs text-[#64748B]">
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
      </section>

      <QualityPassport crop={passportCrop} onClose={() => setPassportCrop(null)} />
    </div>
  );
}

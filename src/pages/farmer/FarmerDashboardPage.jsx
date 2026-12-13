import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Handshake, Info, Sprout } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import Modal from '../../components/common/Modal';
import HarvestSimulator from '../../components/farmer/HarvestSimulator';
import Demand72HourChart from '../../components/farmer/Demand72HourChart';
import QualityPassport from '../../components/farmer/QualityPassport';
import HarvestQuickAdd from '../../components/farmer/HarvestQuickAdd';
import BachatAIChatAssistant from '../../components/bachatAI/BachatAIChatAssistant';

export default function FarmerDashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { farmerProfile, farmerCrops, enquiries, intelligenceOverview } = useAppData();
  useDocumentTitle(t('decide.title'));

  const [passportCrop, setPassportCrop] = useState(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddPrefill, setQuickAddPrefill] = useState(null);
  const [lockedPlan, setLockedPlan] = useState(null);

  const sellingPlan = intelligenceOverview?.sellingPlan;
  const harvestClock = intelligenceOverview?.harvestClock;
  const surplusRescue = intelligenceOverview?.surplusRescue;
  const demandRadar = intelligenceOverview?.demandRadar;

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

  const priorityCropId = harvestClock?.topPriorityCrop?.cropId || topPlan?.cropId;
  const chartCrop =
    farmerCrops.find((crop) => String(crop.id) === String(priorityCropId)) ||
    farmerCrops.find((crop) => Number(crop.availableQtyKg) > 0) ||
    farmerCrops[0] ||
    null;
  const chartDemandItem = (demandRadar?.items || []).find(
    (item) => String(item.cropId) === String(chartCrop?.id)
  );

  const handleLockDeal = (crop, plan) => {
    setLockedPlan({ crop, plan });
  };

  const handleSaveHarvest = (crop) => {
    setQuickAddPrefill({
      cropName: crop.cropName,
      availableQtyKg: crop.availableQtyKg,
      harvestDate: crop.harvestDate,
      sellingPricePerKg: crop.sellingPricePerKg,
      estimatedProductionCost: crop.estimatedProductionCost,
    });
    setQuickAddOpen(true);
  };

  const statItems = [
    {
      key: 'produce',
      label: t('decide.totalAvailable'),
      value: formatQuantity(sellingPlan?.summary?.totalAvailableKg || 0),
    },
    {
      key: 'risk',
      label: t('decide.atRisk'),
      value: formatCurrency(surplusRescue?.summary?.totalEstimatedValueAtRisk || 0),
    },
    {
      key: 'deals',
      label: t('decide.pendingEnquiries'),
      value: pendingEnquiries.length,
    },
  ];

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#2D4838]">
          {t('decide.title')} · {farmerProfile.farmName || farmerProfile.location}
        </p>
        <h1 className="text-2xl font-bold leading-tight text-[#2D4838] sm:text-3xl">
          {t('decide.heading')}
        </h1>
        <p className="max-w-2xl text-sm text-[#5E6B5F]">{t('decide.subtitle')}</p>
      </header>

      {/* Dominant element: harvest input plus the rupee difference between paths. */}
      <HarvestSimulator
        savedCrops={farmerCrops}
        farmerLocation={farmerProfile.location}
        onLockDeal={handleLockDeal}
        onPassport={(crop) => setPassportCrop(crop)}
        onSaveHarvest={handleSaveHarvest}
      />

      {pendingEnquiries.length > 0 && (
        <Link
          to="/farmer/deals"
          className="flex min-h-[52px] items-center gap-3 rounded-xl border border-[#E27D60]/45 bg-[#FBF8F1] px-4 py-3 text-sm text-[#7A4230] hover:bg-[#FBF8F1]"
        >
          <Handshake className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="flex-1 font-medium">
            {t('decide.pendingDeals').replace('{count}', String(pendingEnquiries.length))}
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      )}

      {/* Supporting facts, deliberately quieter than the hero number. */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {statItems.map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between gap-3 rounded-xl border border-[#2D4838]/10 bg-white px-4 py-3"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-[#5E6B5F]">
              {item.label}
            </p>
            <p className="text-base font-bold text-[#2D4838]">{item.value}</p>
          </div>
        ))}
      </div>

      {/* One compact 72-hour chart only: no duplicate secondary chart on mobile. */}
      {chartCrop && (
        <Demand72HourChart crop={chartCrop} demandItem={chartDemandItem} />
      )}

      {!topPlan && farmerCrops.length === 0 && (
        <section className="rounded-xl border border-[#2D4838]/10 bg-white px-5 py-4 text-sm text-[#5E6B5F]">
          <p className="flex items-start gap-2">
            <Sprout className="mt-0.5 h-4 w-4 shrink-0 text-[#2D4838]" aria-hidden="true" />
            <span>
              {t('decide.noCropsBody')}{' '}
              <button
                type="button"
                onClick={() => {
                  setQuickAddPrefill(null);
                  setQuickAddOpen(true);
                }}
                className="font-semibold text-[#2D4838] underline"
              >
                {t('decide.addFirstCrop')}
              </button>
            </span>
          </p>
        </section>
      )}

      {/* Copilot sits on the decision screen, with the hero microphone. */}
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#2D4838]">{t('decide.copilotTitle')}</h2>
        <BachatAIChatAssistant />
      </section>

      <QualityPassport crop={passportCrop} onClose={() => setPassportCrop(null)} />

      <HarvestQuickAdd
        isOpen={quickAddOpen}
        prefill={quickAddPrefill}
        onClose={() => setQuickAddOpen(false)}
      />

      <Modal
        isOpen={Boolean(lockedPlan)}
        onClose={() => setLockedPlan(null)}
        title={t('decide.lockTitle')}
        subtitle={t('decide.lockSubtitle')}
        maxWidth="max-w-md"
      >
        {lockedPlan && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#8FBF9E]/50 bg-[#E9F1EA] px-4 py-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#2D4838]">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t(`decide.${lockedPlan.plan.bestPathId || 'mandi'}`)}
              </p>
              <p className="mt-1 text-2xl font-bold text-[#2D4838]">
                {formatCurrency(lockedPlan.plan.bestNetRevenue)}
              </p>
              <p className="text-xs text-[#5E6B5F]">{t('common.netEarnings')}</p>
              <p className="mt-2 text-xs text-[#566356]">
                {lockedPlan.crop.cropName} · {formatQuantity(lockedPlan.crop.availableQtyKg)}
              </p>
            </div>
            <p className="flex items-start gap-2 text-xs leading-relaxed text-[#5E6B5F]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2D4838]" aria-hidden="true" />
              <span>{t('decide.lockBody')}</span>
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setLockedPlan(null)}
                className="btn-secondary order-2 sm:order-1"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => navigate('/farmer/buyers')}
                className="btn-primary order-1 sm:order-2"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                {t('decide.lockSend')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate('/farmer/deals')}
              className="w-full text-center text-xs font-semibold text-[#2D4838] underline"
            >
              {t('decide.lockViewDeals')}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

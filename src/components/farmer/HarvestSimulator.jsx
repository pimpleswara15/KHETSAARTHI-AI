import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';
import {
  CROP_CATALOG,
  evaluateSellingPaths,
  findCropCatalogEntry,
  fromClientCrop,
  getReferencePrice,
  getSnapshotOffers,
} from '../../engine/index.js';

const PATH_ORDER = ['mandi', 'direct', 'split'];

function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function daysAgoIso(days) {
  const now = new Date();
  now.setDate(now.getDate() - days);
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function fill(template, vars) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
}

export default function HarvestSimulator({
  savedCrops = [],
  defaultCropId,
  farmerLocation = '',
  onLockDeal,
  onPassport,
  onSaveHarvest,
}) {
  const { t } = useTranslation();

  const demoPresets = useMemo(
    () => [
      { id: 'demo-tomato', cropName: 'Tomato', qtyKg: 1400, harvestDate: daysAgoIso(6) },
      { id: 'demo-onion', cropName: 'Onion', qtyKg: 2200, harvestDate: daysAgoIso(14) },
      { id: 'demo-pomegranate', cropName: 'Pomegranate', qtyKg: 900, harvestDate: daysAgoIso(3) },
    ],
    []
  );

  const defaultCrop =
    savedCrops.find((crop) => String(crop.id) === String(defaultCropId)) ||
    savedCrops.find((crop) => Number(crop.availableQtyKg) > 0) ||
    savedCrops[0] ||
    null;

  const [draft, setDraft] = useState(() => ({
    cropName: defaultCrop?.cropName || 'Tomato',
    qtyKg: String(defaultCrop?.availableQtyKg ?? 1000),
    harvestDate: defaultCrop?.harvestDate || daysAgoIso(3),
    pricePerKg: String(defaultCrop?.sellingPricePerKg ?? ''),
    productionCost: String(defaultCrop?.estimatedProductionCost ?? ''),
  }));
  const [showMore, setShowMore] = useState(false);
  const [activeDemo, setActiveDemo] = useState(null);
  const [activeLotId, setActiveLotId] = useState(defaultCrop ? String(defaultCrop.id) : null);

  const plan = useMemo(() => {
    const qty = Math.max(0, Number(draft.qtyKg) || 0);
    const category = findCropCatalogEntry(draft.cropName)?.category || 'Vegetables';
    const price =
      Number(draft.pricePerKg) || getReferencePrice(draft.cropName, farmerLocation)?.pricePerKg || 0;
    const crop = fromClientCrop({
      id: 'harvest-sim',
      cropName: draft.cropName.trim() || 'Tomato',
      category,
      harvestDate: draft.harvestDate,
      harvestedQtyKg: qty,
      committedQtyKg: 0,
      availableQtyKg: qty,
      sellingPricePerKg: price,
      estimatedProductionCost:
        draft.productionCost === '' ? null : Number(draft.productionCost) || 0,
      location: farmerLocation,
    });
    return evaluateSellingPaths({
      crop,
      buyerOffers: getSnapshotOffers(crop.cropName, farmerLocation),
      farmerLocation,
      location: farmerLocation,
    });
  }, [draft, farmerLocation]);

  const bestPath = plan.paths?.[plan.bestPathId] || plan.paths?.mandi;
  const savings = Math.max(0, Math.round(plan.savingsVsMandi || 0));
  const hasSavings = savings > 0;
  const bestPathKey = `decide.${plan.bestPathId || 'mandi'}`;
  const asOf = plan.reference?.asOf;
  const mandiAvailable = Boolean(plan.paths?.mandi?.available);

  const updateDraft = (patch) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setActiveDemo(null);
  };

  const selectLot = (crop) => {
    setDraft({
      cropName: crop.cropName,
      qtyKg: String(crop.availableQtyKg ?? ''),
      harvestDate: crop.harvestDate || todayIso(),
      pricePerKg: String(crop.sellingPricePerKg ?? ''),
      productionCost:
        crop.estimatedProductionCost !== null && crop.estimatedProductionCost !== undefined
          ? String(crop.estimatedProductionCost)
          : '',
    });
    setActiveLotId(String(crop.id));
    setActiveDemo(null);
  };

  const selectDemo = (preset) => {
    setDraft({
      cropName: preset.cropName,
      qtyKg: String(preset.qtyKg),
      harvestDate: preset.harvestDate,
      pricePerKg: '',
      productionCost: '',
    });
    setActiveLotId(null);
    setActiveDemo(preset.id);
  };

  const simulatedCrop = {
    id: 'harvest-sim',
    cropName: plan.cropName || draft.cropName,
    category: findCropCatalogEntry(draft.cropName)?.category || 'Vegetables',
    harvestDate: draft.harvestDate,
    harvestedQtyKg: Number(draft.qtyKg) || 0,
    committedQtyKg: 0,
    availableQtyKg: Number(draft.qtyKg) || 0,
    sellingPricePerKg:
      Number(draft.pricePerKg) || plan.reference?.pricePerKg || 0,
    estimatedProductionCost: draft.productionCost === '' ? null : Number(draft.productionCost) || 0,
    location: farmerLocation,
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-[#0F1F18]/12 bg-white">
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-[#0F1F18] sm:text-xl">
              {t('decide.inputTitle')}
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">{t('decide.inputHint')}</p>
          </div>
          <span className="rounded-full border border-[#0F1F18]/10 bg-[#F6F8F5] px-3 py-1 text-xs font-medium text-[#475569]">
            <TrendingUp className="mr-1 inline h-3.5 w-3.5 text-[#173F2A]" aria-hidden="true" />
            {asOf
              ? fill(t('decide.sourceChip'), { date: formatDate(asOf) })
              : t('decide.sourceFallback')}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-sm font-medium text-[#0F1F18]">
            {t('decide.cropLabel')}
            <input
              type="text"
              list="harvest-sim-crops"
              value={draft.cropName}
              onChange={(e) => updateDraft({ cropName: e.target.value })}
              className="input-base mt-1.5 w-full"
              autoComplete="off"
            />
            <datalist id="harvest-sim-crops">
              {CROP_CATALOG.map((entry) => (
                <option key={entry.crop} value={entry.crop} />
              ))}
            </datalist>
          </label>
          <label className="block text-sm font-medium text-[#0F1F18]">
            {t('decide.quantityLabel')}
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={draft.qtyKg}
              onChange={(e) => updateDraft({ qtyKg: e.target.value })}
              className="input-base mt-1.5 w-full"
            />
          </label>
          <label className="block text-sm font-medium text-[#0F1F18]">
            {t('decide.dateLabel')}
            <input
              type="date"
              value={draft.harvestDate}
              max={todayIso()}
              onChange={(e) => updateDraft({ harvestDate: e.target.value })}
              className="input-base mt-1.5 w-full"
            />
          </label>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowMore((value) => !value)}
            aria-expanded={showMore}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#173F2A] hover:underline"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${showMore ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
            {showMore ? t('decide.hideInputs') : t('decide.moreInputs')}
          </button>
          {showMore && (
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-[#0F1F18]">
                {t('decide.askingLabel')}
                <input
                  type="number"
                  min="0"
                  inputMode="decimal"
                  value={draft.pricePerKg}
                  onChange={(e) => updateDraft({ pricePerKg: e.target.value })}
                  placeholder={plan.reference?.pricePerKg ? String(plan.reference.pricePerKg) : ''}
                  className="input-base mt-1.5 w-full"
                />
              </label>
              <label className="block text-sm font-medium text-[#0F1F18]">
                {t('decide.productionLabel')}
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={draft.productionCost}
                  onChange={(e) => updateDraft({ productionCost: e.target.value })}
                  className="input-base mt-1.5 w-full"
                />
              </label>
            </div>
          )}
        </div>

        <div className="space-y-2 border-t border-[#0F1F18]/10 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
            {t('decide.demoChips')}
          </p>
          <div className="flex flex-wrap gap-2">
            {demoPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectDemo(preset)}
                className={`inline-flex min-h-[36px] items-center rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeDemo === preset.id
                    ? 'border-[#286B45] bg-[#E7F6EF] text-[#173F2A]'
                    : 'border-[#173F2A]/15 bg-white text-[#173F2A] hover:bg-[#EDF2EE]'
                }`}
              >
                <FlaskConical className="mr-1.5 h-3.5 w-3.5 text-[#286B45]" aria-hidden="true" />
                {preset.cropName} · {formatQuantity(preset.qtyKg)}
              </button>
            ))}
          </div>
          <p className="text-xs text-[#64748B]">{t('decide.demoChipNote')}</p>
        </div>

        {savedCrops.length > 0 && (
          <div className="space-y-2 border-t border-[#0F1F18]/10 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {t('decide.yourLots')}
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {savedCrops.slice(0, 8).map((crop) => (
                <button
                  key={crop.id}
                  type="button"
                  onClick={() => selectLot(crop)}
                  className={`min-h-[40px] shrink-0 rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                    activeLotId === String(crop.id)
                      ? 'border-[#286B45] bg-[#E7F6EF] text-[#173F2A]'
                      : 'border-[#0F1F18]/12 bg-white text-[#0F1F18] hover:bg-[#F6F8F5]'
                  }`}
                >
                  {crop.cropName}
                  <span className="block text-xs font-normal text-[#64748B]">
                    {formatQuantity(crop.availableQtyKg)}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-xs text-[#64748B]">{t('decide.yourLotsHint')}</p>
          </div>
        )}
      </div>

      {/* Dominant comparison panel: one number, three paths */}
      <div className="border-t border-[#0F1F18]/10 bg-[#0B291E] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#34D399]">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {t('decide.pathsTitle')}
          </p>
          {!mandiAvailable && (
            <span className="text-xs text-[#FCD34D]">{t('decide.noBenchmark')}</span>
          )}
        </div>

        <p className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#34D399] sm:text-4xl">
          {hasSavings ? `+${formatCurrency(savings)}` : formatCurrency(bestPath?.netRevenue || 0)}
        </p>
        <p className="mt-1 max-w-2xl text-sm text-white/85">
          {hasSavings
            ? fill(t('decide.diffLine'), {
                path: t(bestPathKey),
                amount: formatCurrency(savings),
              })
            : t('decide.diffNone')}
        </p>
        <p className="mt-1 text-xs uppercase tracking-wide text-white/50">
          {hasSavings ? t('decide.diffLabel') : t('decide.netEarnings')}
        </p>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {PATH_ORDER.map((pathId) => {
            const path = plan.paths?.[pathId];
            const isBest = pathId === plan.bestPathId && path?.available;
            return (
              <div
                key={pathId}
                className={`rounded-xl border p-3.5 ${
                  isBest
                    ? 'border-[#34D399]/60 bg-[#173F2A]'
                    : 'border-white/15 bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-white/70">
                    {t(`decide.${pathId}`)}
                  </p>
                  {isBest && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/20 px-2 py-0.5 text-xs font-bold text-[#34D399]">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {t('decide.best')}
                    </span>
                  )}
                </div>
                {path?.available ? (
                  <dl className="mt-2.5 space-y-1 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-white/55">{t('common.grossRevenue')}</dt>
                      <dd className="font-medium text-white/85">
                        {formatCurrency(path.grossRevenue)}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-white/55">{t('common.sellingCosts')}</dt>
                      <dd className="font-medium text-white/85">
                        {formatCurrency(path.deductions)}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 border-t border-white/10 pt-1.5">
                      <dt className="text-white/65">{t('common.netEarnings')}</dt>
                      <dd className="text-sm font-bold text-[#34D399]">
                        {formatCurrency(path.netRevenue)}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-2.5 text-xs leading-relaxed text-white/55">
                    {path?.reasonCode === 'fewer_than_two_offers'
                      ? t('decide.noOfferSplit')
                      : t('decide.noOfferDirect')}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-4 max-w-3xl text-xs leading-relaxed text-white/55">
          {t('decide.basis')} <span className="text-white/40">{t('decide.notLive')}</span>
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onLockDeal?.(simulatedCrop, plan)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#34D399] px-4 py-2 text-sm font-semibold text-[#0B291E] hover:bg-[#6EE7B7]"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            {t('decide.ctaLock')}
          </button>
          <button
            type="button"
            onClick={() => onPassport?.(simulatedCrop)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/25 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
          >
            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            {t('decide.ctaPassport')}
          </button>
          <button
            type="button"
            onClick={() => onSaveHarvest?.(simulatedCrop)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/25 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
          >
            <Sprout className="h-4 w-4" aria-hidden="true" />
            {t('decide.ctaSave')}
          </button>
        </div>
      </div>
    </section>
  );
}

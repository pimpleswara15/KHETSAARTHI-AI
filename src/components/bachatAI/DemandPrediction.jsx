import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Info } from 'lucide-react';
import { DEMO_MARKET_PRICES } from '../../data/demoMarketPrices';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { calculateDemandEstimate } from '../../utils/calculations';
import { formatQuantity } from '../../utils/formatters';
import FormField from '../common/FormField';
import ChartContainer from '../common/ChartContainer';

const PERIOD_OPTIONS = [
  { value: 3, label: 'Next 3 Days', factor: 1.08 },
  { value: 7, label: 'Next 7 Days', factor: 1.0 },
  { value: 14, label: 'Next 14 Days', factor: 0.94 },
  { value: 30, label: 'Next 30 Days', factor: 0.88 },
];

export default function DemandPrediction({ onStateChange }) {
  const { t } = useTranslation();
  const { farmerCrops, recordAnalysis } = useAppData();

  const defaultCrop = farmerCrops[0] || {
    cropName: 'Tomato',
    location: 'Nashik, Maharashtra',
    availableQtyKg: 1050,
  };

  const [cropName, setCropName] = useState(defaultCrop.cropName);
  const [location, setLocation] = useState(defaultCrop.location);
  const [periodDays, setPeriodDays] = useState(7);
  const [availableQty, setAvailableQty] = useState(String(defaultCrop.availableQtyKg));
  const [saved, setSaved] = useState(false);

  const marketBaseline = useMemo(() => {
    return (
      DEMO_MARKET_PRICES.find((m) => m.crop === cropName) || {
        baselineDailyDemandKg: 110,
      }
    );
  }, [cropName]);

  const periodObj = PERIOD_OPTIONS.find((p) => p.value === Number(periodDays)) || PERIOD_OPTIONS[1];

  const estimate = useMemo(
    () =>
      calculateDemandEstimate({
        availableQty,
        baselineDailyDemand: marketBaseline.baselineDailyDemandKg,
        periodDays: periodObj.value,
        seasonalFactor: periodObj.factor,
      }),
    [availableQty, marketBaseline, periodObj]
  );

  const chartData = [
    { label: 'Available Stock', kg: Math.max(0, Number(availableQty) || 0) },
    { label: 'Est. Regional Demand', kg: estimate.estimatedDemand },
    { label: 'Recommended Sell', kg: estimate.recommendedSellQty },
    { label: 'Potential Oversupply', kg: estimate.potentialOversupply },
  ];

  const handleCropSelect = (name) => {
    setCropName(name);
    const match = farmerCrops.find((c) => c.cropName === name);
    if (match) {
      setAvailableQty(String(match.availableQtyKg));
      setLocation(match.location);
    }
  };

  const handleLogEstimate = () => {
    if (onStateChange) onStateChange('processing');
    setTimeout(() => {
      recordAnalysis({
        tool: 'AI Demand Prediction',
        crop: cropName,
        summary: `${periodObj.label} regional demo estimate in ${location}: ${formatQuantity(estimate.estimatedDemand)} demand.`,
        estimatedImpact:
          estimate.potentialOversupply > 0
            ? `${formatQuantity(estimate.potentialOversupply)} oversupply risk flagged`
            : 'Stock aligns with demo demand range',
      });
      if (onStateChange) onStateChange('completed');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }, 250);
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-5 grid gap-4 sm:grid-cols-4">
        <FormField label={t('bachatAI.prices.selectCrop')} htmlFor="dem-crop">
          <select
            id="dem-crop"
            value={cropName}
            onChange={(e) => handleCropSelect(e.target.value)}
            className="input-base"
          >
            {Array.from(
              new Set([
                ...farmerCrops.map((c) => c.cropName),
                'Tomato',
                'Onion',
                'Spinach',
                'Pomegranate',
                'Okra',
              ])
            ).map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label={t('common.location')} htmlFor="dem-loc">
          <input
            id="dem-loc"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="input-base"
          />
        </FormField>

        <FormField label={t('bachatAI.demand.sellingPeriod')} htmlFor="dem-period">
          <select
            id="dem-period"
            value={periodDays}
            onChange={(e) => setPeriodDays(Number(e.target.value))}
            className="input-base"
          >
            {PERIOD_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label={t('bachatAI.demand.availableQty')} htmlFor="dem-qty">
          <input
            id="dem-qty"
            type="number"
            min="0"
            value={availableQty}
            onChange={(e) => setAvailableQty(e.target.value)}
            className="input-base"
          />
        </FormField>
      </div>

      {/* Results + Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4">
          <div className="surface-card p-5 space-y-1.5">
            <span className="inline-block rounded-full bg-[#EDF2EE] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
              {t('bachatAI.demand.demoEstimateTag')}
            </span>
            <p className="text-xs text-[#64748B] pt-1">{t('bachatAI.demand.estimatedDemand')}</p>
            <p className="text-2xl font-bold text-[#173F2A]">
              {formatQuantity(estimate.estimatedDemand)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="surface-card p-4 space-y-1">
              <p className="text-xs text-[#64748B]">{t('bachatAI.demand.oversupply')}</p>
              <p className="text-xl font-bold text-[#B91C1C]">
                {formatQuantity(estimate.potentialOversupply)}
              </p>
            </div>
            <div className="surface-card p-4 space-y-1">
              <p className="text-xs text-[#64748B]">{t('bachatAI.demand.recommendedQty')}</p>
              <p className="text-xl font-bold text-[#286B45]">
                {formatQuantity(estimate.recommendedSellQty)}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <ChartContainer
            title="Demand vs Availability Comparison (kg)"
            subtitle={`${cropName} • ${periodObj.label}`}
            badge="Demo Estimate"
            heightClass="h-60"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#173F2A18" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#173F2A' }} />
                <YAxis tick={{ fontSize: 11, fill: '#173F2A' }} />
                <Tooltip />
                <Bar dataKey="kg" name="Quantity (kg)" fill="#286B45" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>

      {/* Assumptions & Limitations */}
      <div className="surface-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[#173F2A] flex items-center gap-2">
            <Info className="h-4 w-4 text-[#286B45]" />
            {t('bachatAI.demand.assumptionsTitle')}
          </h4>
          <div className="flex items-center gap-2">
            {saved && <span className="text-xs font-medium text-[#286B45]">{t('ui.savedToInsights')}</span>}
            <button type="button" onClick={handleLogEstimate} className="btn-secondary py-1.5 px-3 text-xs">
              Save Snapshot to Insights
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-lg bg-[#EDF2EE] p-3">
            <p className="font-semibold text-[#173F2A]">{t('bachatAI.demand.historicalTag')}</p>
            <p className="mt-1 text-[#64748B]">
              Demo regional daily absorption baseline for {cropName}: ~
              {formatQuantity(marketBaseline.baselineDailyDemandKg)}/day.
            </p>
          </div>
          <div className="rounded-lg bg-[#EDF2EE] p-3">
            <p className="font-semibold text-[#173F2A]">{t('bachatAI.demand.demoEstimateTag')}</p>
            <p className="mt-1 text-[#64748B]">
              Deterministic formula: baseline × {periodObj.value} days × factor ({periodObj.factor}).
              Covers ~{estimate.coveragePercent}% of your available stock.
            </p>
          </div>
          <div className="rounded-lg bg-[#F1F7F3] border border-[#34D399]/40 p-3">
            <p className="font-semibold text-[#173F2A]">{t('bachatAI.demand.aiPlaceholderTag')}</p>
            <p className="mt-1 text-[#64748B]">
              Confidence is illustrative only — no trained ML model is connected yet. Treat outputs as
              planning benchmarks.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

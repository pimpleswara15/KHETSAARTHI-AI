import { lazy, Suspense, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { calculateSurplusAnalysis } from '../../utils/calculations';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import FormField from '../common/FormField';
import StatusBadge from '../common/StatusBadge';
import ChartContainer from '../common/ChartContainer';
import EmptyState from '../common/EmptyState';
import WebGLCanvasBoundary from '../threeD/WebGLCanvasBoundary';
import LoadingState from '../common/LoadingState';

const SurplusFieldCanvas = lazy(() => import('../threeD/SurplusFieldCanvas'));

export default function SurplusLossDetection({ onStateChange }) {
  const { t } = useTranslation();
  const { farmerCrops, recordAnalysis } = useAppData();

  const initialCrop = farmerCrops[0] || {
    id: 'custom',
    cropName: 'Tomato',
    harvestedQtyKg: 1400,
    committedQtyKg: 350,
    availableQtyKg: 1050,
    sellingPricePerKg: 24,
  };

  const [selectedCropId, setSelectedCropId] = useState(initialCrop.id);
  const [form, setForm] = useState({
    cropName: initialCrop.cropName,
    harvestedQty: String(initialCrop.harvestedQtyKg),
    availableQty: String(initialCrop.availableQtyKg),
    committedQty: String(initialCrop.committedQtyKg || 0),
    expectedDemand: '720',
    estimatedPrice: String(initialCrop.sellingPricePerKg),
  });
  const [savedFeedback, setSavedFeedback] = useState(false);

  const handleLoadFarmCrop = (cropId) => {
    setSelectedCropId(cropId);
    const match = farmerCrops.find((c) => c.id === cropId);
    if (!match) return;
    setForm({
      cropName: match.cropName,
      harvestedQty: String(match.harvestedQtyKg),
      availableQty: String(match.availableQtyKg),
      committedQty: String(match.committedQtyKg || 0),
      expectedDemand: String(Math.round(match.availableQtyKg * 0.68)),
      estimatedPrice: String(match.sellingPricePerKg),
    });
  };

  const result = useMemo(
    () =>
      calculateSurplusAnalysis({
        harvestedQty: form.harvestedQty,
        availableQty: form.availableQty,
        committedQty: form.committedQty,
        expectedDemand: form.expectedDemand,
        estimatedPricePerKg: form.estimatedPrice,
      }),
    [form]
  );

  const hasCropQuantityData = result.effectiveAvailable > 0 || result.committed > 0;

  const breakdownChartData = [
    { name: 'Committed / Sold', qty: result.committed, color: '#8FBF9E' },
    {
      name: 'Covered by Demand',
      qty: Math.min(result.effectiveAvailable, result.expectedDemand),
      color: '#2D4838',
    },
    { name: 'Potential Surplus', qty: result.potentialSurplus, color: '#E27D60' },
  ];

  const handleRun = (e) => {
    e.preventDefault();
    if (!hasCropQuantityData) {
      if (onStateChange) onStateChange('error');
      return;
    }
    if (onStateChange) onStateChange('processing');
    setTimeout(() => {
      recordAnalysis({
        tool: 'Surplus & Loss Detection',
        crop: form.cropName || 'Custom Crop',
        summary: `Evaluated ${formatQuantity(result.effectiveAvailable)} uncommitted stock against ${formatQuantity(result.expectedDemand)} remaining demand.`,
        estimatedImpact:
          result.potentialSurplus > 0
            ? `${formatQuantity(result.potentialSurplus)} surplus (${formatCurrency(result.valueAtRisk)} est. at risk)`
            : 'No surplus flagged under current inputs',
      });
      if (onStateChange) onStateChange('completed');
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 3000);
    }, 300);
  };

  const suggestedAction =
    result.potentialSurplus > 0
      ? `Direct ~${formatQuantity(result.potentialSurplus)} toward matched regional grocery or wholesale buyers in Find Buyers, or evaluate a split-sale in the Smart Selling Simulator.`
      : 'Expected remaining demand covers your uncommitted stock. Monitor regional prices before committing.';

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={handleRun} className="lg:col-span-5 surface-card p-5 space-y-4">
        <h3 className="text-base font-semibold text-[#2D4838]">{t('bachatAI.surplus.title')}</h3>

        <FormField label={t('bachatAI.surplus.useFarmCrop')} htmlFor="sur-farm-crop">
          {farmerCrops.length > 0 ? (
            <select
              id="sur-farm-crop"
              value={selectedCropId}
              onChange={(e) => handleLoadFarmCrop(e.target.value)}
              className="input-base"
            >
              {farmerCrops.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.cropName} — Available {c.availableQtyKg} kg (Committed {c.committedQtyKg || 0} kg)
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-[#5E6B5F]">
              No crops in My Farm yet. Enter custom values below or add a crop in My Farm.
            </p>
          )}
        </FormField>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={t('myFarm.cropName')} htmlFor="sur-name">
            <input
              id="sur-name"
              type="text"
              value={form.cropName}
              onChange={(e) => setForm((p) => ({ ...p, cropName: e.target.value }))}
              className="input-base"
            />
          </FormField>

          <FormField label={t('bachatAI.surplus.estimatedPrice')} htmlFor="sur-price">
            <input
              id="sur-price"
              type="number"
              min="0"
              value={form.estimatedPrice}
              onChange={(e) => setForm((p) => ({ ...p, estimatedPrice: e.target.value }))}
              className="input-base"
            />
          </FormField>

          <FormField label={t('bachatAI.surplus.harvestedQty')} htmlFor="sur-harv">
            <input
              id="sur-harv"
              type="number"
              min="0"
              value={form.harvestedQty}
              onChange={(e) => setForm((p) => ({ ...p, harvestedQty: e.target.value }))}
              className="input-base"
            />
          </FormField>

          <FormField label={t('bachatAI.surplus.committedQty')} htmlFor="sur-comm">
            <input
              id="sur-comm"
              type="number"
              min="0"
              value={form.committedQty}
              onChange={(e) => setForm((p) => ({ ...p, committedQty: e.target.value }))}
              className="input-base"
            />
          </FormField>

          <FormField
            label={t('bachatAI.surplus.availableQty')}
            htmlFor="sur-avail"
            hint="Capped at harvested − committed"
          >
            <input
              id="sur-avail"
              type="number"
              min="0"
              value={form.availableQty}
              onChange={(e) => setForm((p) => ({ ...p, availableQty: e.target.value }))}
              className="input-base"
            />
          </FormField>

          <FormField
            label={t('bachatAI.surplus.expectedDemand')}
            htmlFor="sur-dem"
            hint="For uncommitted stock"
          >
            <input
              id="sur-dem"
              type="number"
              min="0"
              value={form.expectedDemand}
              onChange={(e) => setForm((p) => ({ ...p, expectedDemand: e.target.value }))}
              className="input-base"
            />
          </FormField>
        </div>

        <button type="submit" className="btn-primary w-full">
          {t('bachatAI.surplus.runAnalysis')}
        </button>

        {savedFeedback && (
          <p className="text-xs font-medium text-[#2D4838] text-center">
            Analysis logged to Insights history.
          </p>
        )}
      </form>

      <div className="lg:col-span-7 space-y-5">
        {!hasCropQuantityData ? (
          <EmptyState
            title="No crop quantity data entered"
            description="Enter harvested and available quantities (or select a crop from My Farm) to render the 3D Surplus Detection field."
          />
        ) : (
          <>
            {/* Real 3D Surplus Field Visualization */}
            <div className="surface-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#2D4838]">
                    3D Surplus Field Visualization ({form.cropName || 'Crop'})
                  </h3>
                  <p className="text-xs text-[#5E6B5F]">
                    Forest = covered by demand • Sage = committed • Coral = potential surplus
                  </p>
                </div>
                <StatusBadge status={result.riskLevel} />
              </div>

              <div className="h-[240px] rounded-xl overflow-hidden border border-[#2D4838]/10">
                <WebGLCanvasBoundary fallbackTitle="3D Surplus Field Fallback">
                  <Suspense fallback={<LoadingState message="Rendering 3D Surplus Field..." />}>
                    <SurplusFieldCanvas
                      effectiveAvailable={result.effectiveAvailable}
                      expectedDemand={result.expectedDemand}
                      potentialSurplus={result.potentialSurplus}
                      committed={result.committed}
                      riskLevel={result.riskLevel}
                    />
                  </Suspense>
                </WebGLCanvasBoundary>
              </div>
            </div>

            <div className="surface-card p-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#2D4838]/10 bg-[#EAE3D6]/70 p-4">
                  <p className="text-xs text-[#5E6B5F]">{t('bachatAI.surplus.effectiveAvailable')}</p>
                  <p className="mt-1 text-xl font-bold text-[#2D4838]">
                    {formatQuantity(result.effectiveAvailable)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E27D60]/60 bg-[#FBF8F1] p-4">
                  <p className="text-xs text-[#8F4223]">{t('bachatAI.surplus.potentialSurplus')}</p>
                  <p className="mt-1 text-xl font-bold text-[#8F4223]">
                    {formatQuantity(result.potentialSurplus)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#2D4838]/10 bg-[#EAE3D6]/70 p-4">
                  <p className="text-xs text-[#5E6B5F]">{t('bachatAI.surplus.valueAtRisk')}</p>
                  <p className="mt-1 text-xl font-bold text-[#2D4838]">
                    {formatCurrency(result.valueAtRisk)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-[#2D4838]/10 bg-[#EAE3D6] px-3.5 py-2.5 text-xs text-[#2D4838]/80">
                <span className="font-semibold">{t('ui.formula')}:</span> Potential surplus = max(0, available
                uncommitted stock − expected remaining demand) = max(0, {result.effectiveAvailable} −{' '}
                {result.expectedDemand}) ={' '}
                <span className="font-bold">{result.potentialSurplus} kg</span>.
              </div>

              <div className="rounded-xl border border-[#8FBF9E]/50 bg-[#E9F1EA] p-4 flex items-start gap-3">
                {result.potentialSurplus > 0 ? (
                  <AlertTriangle className="h-4 w-4 text-[#A9522F] mt-0.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-[#2D4838] mt-0.5 shrink-0" />
                )}
                <div className="text-xs text-[#2D4838]/85 space-y-1">
                  <p className="font-semibold">{t('bachatAI.surplus.nextAction')}</p>
                  <p>{suggestedAction}</p>
                </div>
              </div>
            </div>

            <ChartContainer
              title="Surplus Allocation Breakdown (kg)"
              subtitle="Committed vs Demand Covered vs Potential Surplus"
              heightClass="h-48"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdownChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2D483818" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#2D4838' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#2D4838' }} />
                  <Tooltip />
                  <Bar dataKey="qty" name="Quantity (kg)" radius={[4, 4, 0, 0]}>
                    {breakdownChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </>
        )}

        <p className="text-xs text-[#5E6B5F]">{t('common.estimateDisclaimer')}</p>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { calculateSellingScenario } from '../../utils/calculations';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import FormField from '../common/FormField';
import ChartContainer from '../common/ChartContainer';

export default function SmartSellingSimulator({ onStateChange }) {
  const { t } = useTranslation();
  const { farmerCrops, recordAnalysis } = useAppData();

  const initial = farmerCrops[0] || {
    id: 'sim-default',
    cropName: 'Tomato',
    availableQtyKg: 1050,
    sellingPricePerKg: 24,
    estimatedProductionCost: 11500,
  };

  const [mode, setMode] = useState('now_vs_wait');
  const [selectedCropId, setSelectedCropId] = useState(initial.id);
  const [availableQty, setAvailableQty] = useState(String(initial.availableQtyKg));
  const [qtyToSell, setQtyToSell] = useState(String(initial.availableQtyKg));
  const [sellingPrice, setSellingPrice] = useState(String(initial.sellingPricePerKg));
  const [prodCost, setProdCost] = useState(String(initial.estimatedProductionCost));
  const [transportCost, setTransportCost] = useState('1500');
  const [otherSellCost, setOtherSellCost] = useState('700');
  const [altPrice, setAltPrice] = useState(String(initial.sellingPricePerKg + 4));
  const [saved, setSaved] = useState(false);

  const handleLoadCrop = (cropId) => {
    setSelectedCropId(cropId);
    const found = farmerCrops.find((c) => c.id === cropId);
    if (!found) return;
    setAvailableQty(String(found.availableQtyKg));
    setQtyToSell(String(found.availableQtyKg));
    setSellingPrice(String(found.sellingPricePerKg));
    setProdCost(String(found.estimatedProductionCost || 0));
    setAltPrice(String(found.sellingPricePerKg + 4));
  };

  const scenarios = useMemo(() => {
    const avail = Math.max(0, Number(availableQty) || 0);
    const sellQty = Math.min(avail, Math.max(0, Number(qtyToSell) || 0));
    const priceA = Math.max(0, Number(sellingPrice) || 0);
    const priceB = Math.max(0, Number(altPrice) || 0);
    const pCost = Math.max(0, Number(prodCost) || 0);
    const tCost = Math.max(0, Number(transportCost) || 0);
    const oCost = Math.max(0, Number(otherSellCost) || 0);

    if (mode === 'now_vs_wait') {
      const now = calculateSellingScenario({
        quantityToSell: sellQty,
        sellingPrice: priceA,
        productionCost: pCost,
        transportCost: tCost,
        otherSellingCost: oCost,
      });
      const waitQty = Math.round(sellQty * 0.92);
      const wait = calculateSellingScenario({
        quantityToSell: waitQty,
        sellingPrice: priceB,
        productionCost: pCost,
        transportCost: Math.round(tCost * 1.15),
        otherSellingCost: Math.round(oCost * 1.15),
      });
      return {
        labelA: 'Sell Everything Now',
        labelB: 'Wait (est. 8% shrinkage)',
        a: now,
        b: wait,
      };
    }

    if (mode === 'all_vs_part') {
      const all = calculateSellingScenario({
        quantityToSell: avail,
        sellingPrice: priceA,
        productionCost: pCost,
        transportCost: tCost,
        otherSellingCost: oCost,
      });
      const partQty = Math.round(avail * 0.6);
      const part = calculateSellingScenario({
        quantityToSell: partQty,
        sellingPrice: priceB,
        productionCost: Math.round(pCost * 0.6),
        transportCost: Math.round(tCost * 0.65),
        otherSellingCost: Math.round(oCost * 0.65),
      });
      return {
        labelA: `Sell All (${avail} kg)`,
        labelB: `Sell 60% (${partQty} kg) & Retain Rest`,
        a: all,
        b: part,
      };
    }

    const base = calculateSellingScenario({
      quantityToSell: sellQty,
      sellingPrice: priceA,
      productionCost: pCost,
      transportCost: tCost,
      otherSellingCost: oCost,
    });
    const alt = calculateSellingScenario({
      quantityToSell: sellQty,
      sellingPrice: priceB,
      productionCost: pCost,
      transportCost: tCost,
      otherSellingCost: oCost,
    });
    return {
      labelA: `Price A (${formatCurrency(priceA)}/kg)`,
      labelB: `Price B (${formatCurrency(priceB)}/kg)`,
      a: base,
      b: alt,
    };
  }, [mode, availableQty, qtyToSell, sellingPrice, altPrice, prodCost, transportCost, otherSellCost]);

  const profitDiff = scenarios.b.netProfit - scenarios.a.netProfit;

  const chartData = [
    {
      name: scenarios.labelA,
      Revenue: scenarios.a.grossRevenue,
      TotalCost: scenarios.a.totalExpenses,
      NetProfit: scenarios.a.netProfit,
    },
    {
      name: scenarios.labelB,
      Revenue: scenarios.b.grossRevenue,
      TotalCost: scenarios.b.totalExpenses,
      NetProfit: scenarios.b.netProfit,
    },
  ];

  const activeCropName =
    farmerCrops.find((c) => c.id === selectedCropId)?.cropName || 'Selected Crop';

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 surface-card p-5 space-y-4">
          <h3 className="text-base font-semibold text-[#2D4838]">{t('bachatAI.simulator.title')}</h3>

          <FormField label={t('bachatAI.surplus.useFarmCrop')} htmlFor="sim-crop">
            <select
              id="sim-crop"
              value={selectedCropId}
              onChange={(e) => handleLoadCrop(e.target.value)}
              className="input-base"
            >
              {farmerCrops.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.cropName} ({c.availableQtyKg} kg @ ₹{c.sellingPricePerKg}/kg)
                </option>
              ))}
            </select>
          </FormField>

          <FormField label={t('bachatAI.simulator.scenarioMode')} htmlFor="sim-mode">
            <select
              id="sim-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="input-base"
            >
              <option value="now_vs_wait">{t('bachatAI.simulator.modeNowVsWait')}</option>
              <option value="all_vs_part">{t('bachatAI.simulator.modeAllVsPart')}</option>
              <option value="alt_price">{t('bachatAI.simulator.modeAltPrice')}</option>
            </select>
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Available Stock (kg)" htmlFor="sim-avail">
              <input
                id="sim-avail"
                type="number"
                min="0"
                value={availableQty}
                onChange={(e) => setAvailableQty(e.target.value)}
                className="input-base"
              />
            </FormField>

            <FormField label={t('bachatAI.simulator.qtyToSell')} htmlFor="sim-sellqty">
              <input
                id="sim-sellqty"
                type="number"
                min="0"
                value={qtyToSell}
                onChange={(e) => setQtyToSell(e.target.value)}
                className="input-base"
              />
            </FormField>

            <FormField label={t('bachatAI.simulator.sellingPrice')} htmlFor="sim-priceA">
              <input
                id="sim-priceA"
                type="number"
                min="0"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="input-base"
              />
            </FormField>

            <FormField label={t('bachatAI.simulator.altPrice')} htmlFor="sim-priceB">
              <input
                id="sim-priceB"
                type="number"
                min="0"
                value={altPrice}
                onChange={(e) => setAltPrice(e.target.value)}
                className="input-base"
              />
            </FormField>

            <FormField label={t('bachatAI.simulator.prodCost')} htmlFor="sim-pcost">
              <input
                id="sim-pcost"
                type="number"
                min="0"
                value={prodCost}
                onChange={(e) => setProdCost(e.target.value)}
                className="input-base"
              />
            </FormField>

            <FormField label={t('bachatAI.simulator.transportCost')} htmlFor="sim-tcost">
              <input
                id="sim-tcost"
                type="number"
                min="0"
                value={transportCost}
                onChange={(e) => setTransportCost(e.target.value)}
                className="input-base"
              />
            </FormField>

            <div className="sm:col-span-2">
              <FormField label={t('bachatAI.simulator.otherSellCost')} htmlFor="sim-ocost">
                <input
                  id="sim-ocost"
                  type="number"
                  min="0"
                  value={otherSellCost}
                  onChange={(e) => setOtherSellCost(e.target.value)}
                  className="input-base"
                />
              </FormField>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (onStateChange) onStateChange('processing');
              setTimeout(() => {
                recordAnalysis({
                  tool: 'Smart Selling Simulator',
                  crop: activeCropName,
                  summary: `Compared ${scenarios.labelA} (${formatCurrency(scenarios.a.netProfit)}) vs ${scenarios.labelB} (${formatCurrency(scenarios.b.netProfit)}).`,
                  estimatedImpact: `Diff: ${formatCurrency(profitDiff)} est. net margin`,
                });
                if (onStateChange) onStateChange('completed');
                setSaved(true);
                setTimeout(() => setSaved(false), 3000);
              }, 250);
            }}
            className="btn-secondary w-full text-xs"
          >
            {saved ? 'Saved to Insights History' : 'Save Comparison to Insights'}
          </button>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { title: scenarios.labelA, data: scenarios.a, accent: 'border-[#2D4838]/15' },
              {
                title: scenarios.labelB,
                data: scenarios.b,
                accent: 'border-[#2D4838]/40 bg-[#E9F1EA]/50',
              },
            ].map((card, i) => (
              <div key={i} className={`surface-card p-5 space-y-3 ${card.accent}`}>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#2D4838]">{card.title}</h4>
                  <span className="text-xs text-[#5E6B5F]">{formatQuantity(card.data.qty)}</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5E6B5F]">{t('bachatAI.simulator.grossRevenue')}</span>
                    <span className="font-semibold">{formatCurrency(card.data.grossRevenue)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5E6B5F]">{t('bachatAI.simulator.totalExpenses')}</span>
                    <span className="font-semibold">{formatCurrency(card.data.totalExpenses)}</span>
                  </div>
                  <div className="border-t border-[#2D4838]/10 pt-2 flex justify-between text-sm">
                    <span className="font-semibold text-[#2D4838]">{t('bachatAI.simulator.netProfit')}</span>
                    <span
                      className={`font-bold ${
                        card.data.netProfit >= 0 ? 'text-[#2D4838]' : 'text-[#A83324]'
                      }`}
                    >
                      {formatCurrency(card.data.netProfit)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#8FBF9E]/50 bg-[#E9F1EA] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#2D4838]">
            <span className="font-medium">Difference between scenarios (B − A):</span>
            <span className={`font-bold ${profitDiff >= 0 ? 'text-[#2D4838]' : 'text-[#A83324]'}`}>
              {profitDiff >= 0 ? '+' : ''}
              {formatCurrency(profitDiff)} estimated net margin
            </span>
          </div>

          <ChartContainer
            title={t('bachatAI.simulator.comparisonTitle')}
            badge="Estimate Only"
            heightClass="h-56"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2D483818" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#2D4838' }} />
                <YAxis tick={{ fontSize: 11, fill: '#2D4838' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Revenue" fill="#8FBF9E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="TotalCost" name="Total Cost" fill="#5E6B5F" radius={[4, 4, 0, 0]} />
                <Bar dataKey="NetProfit" name="Net Profit" fill="#2D4838" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>

      <p className="text-xs text-[#5E6B5F]">{t('common.estimateDisclaimer')}</p>
    </div>
  );
}

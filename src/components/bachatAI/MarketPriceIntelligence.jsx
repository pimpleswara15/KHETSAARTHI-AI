import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { DEMO_MARKET_PRICES } from '../../data/demoMarketPrices';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import FormField from '../common/FormField';
import ChartContainer from '../common/ChartContainer';
import { formatCurrency, formatDateTime, formatQuantity } from '../../utils/formatters';

export default function MarketPriceIntelligence() {
  const { t } = useTranslation();
  const { farmerCrops } = useAppData();

  const allCropNames = useMemo(() => {
    const names = new Set([
      ...farmerCrops.map((c) => c.cropName),
      ...DEMO_MARKET_PRICES.map((m) => m.crop),
    ]);
    return Array.from(names);
  }, [farmerCrops]);

  const [selectedCrop, setSelectedCrop] = useState(allCropNames[0] || 'Tomato');
  const cropMarkets = useMemo(
    () => DEMO_MARKET_PRICES.filter((m) => m.crop === selectedCrop),
    [selectedCrop]
  );

  const [selectedMarketId, setSelectedMarketId] = useState(DEMO_MARKET_PRICES[0].id);

  const activeMarket =
    cropMarkets.find((m) => m.id === selectedMarketId) || cropMarkets[0] || DEMO_MARKET_PRICES[0];

  const handleCropChange = (cropName) => {
    setSelectedCrop(cropName);
    const firstMatch = DEMO_MARKET_PRICES.find((m) => m.crop === cropName);
    if (firstMatch) setSelectedMarketId(firstMatch.id);
  };

  const TrendIcon =
    activeMarket.trend === 'up'
      ? ArrowUpRight
      : activeMarket.trend === 'down'
      ? ArrowDownRight
      : Minus;

  return (
    <div className="space-y-6">
      {/* Selection Controls */}
      <div className="surface-card p-5 grid gap-4 sm:grid-cols-3">
        <FormField label={t('bachatAI.prices.selectCrop')} htmlFor="mp-crop">
          <select
            id="mp-crop"
            value={selectedCrop}
            onChange={(e) => handleCropChange(e.target.value)}
            className="input-base"
          >
            {allCropNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label={t('bachatAI.prices.selectLocation')} htmlFor="mp-location">
          <input
            id="mp-location"
            type="text"
            readOnly
            value={activeMarket.location}
            className="input-base bg-[#EDF2EE]/70"
          />
        </FormField>

        <FormField label={t('bachatAI.prices.selectMarket')} htmlFor="mp-market">
          <select
            id="mp-market"
            value={activeMarket.id}
            onChange={(e) => setSelectedMarketId(e.target.value)}
            className="input-base"
          >
            {(cropMarkets.length > 0 ? cropMarkets : [activeMarket]).map((m) => (
              <option key={m.id} value={m.id}>
                {m.location} — {m.market}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      {/* Indicative Price Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="surface-card p-5">
          <p className="text-xs font-medium text-[#173F2A]/60 uppercase">
            {t('bachatAI.prices.indicativePrice')}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#173F2A]">
            {formatCurrency(activeMarket.indicativePricePerKg)} {t('common.perKg')}
          </p>
          <p className="mt-1.5 text-xs text-[#173F2A]/65">
            {t('bachatAI.prices.source')}: {activeMarket.source}
          </p>
        </div>

        <div className="surface-card p-5">
          <p className="text-xs font-medium text-[#173F2A]/60 uppercase">
            {t('bachatAI.prices.suggestedRange')}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#286B45]">
            {formatCurrency(activeMarket.suggestedRange[0])} – {formatCurrency(activeMarket.suggestedRange[1])}
          </p>
          <p className="mt-1.5 text-xs text-[#173F2A]/65">
            {t('bachatAI.prices.lastUpdated')}: {formatDateTime(activeMarket.lastUpdated)}
          </p>
        </div>

        <div className="surface-card p-5">
          <p className="text-xs font-medium text-[#173F2A]/60 uppercase">
            {t('bachatAI.prices.trend')}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <TrendIcon
              className={`h-5 w-5 ${
                activeMarket.trend === 'up'
                  ? 'text-[#286B45]'
                  : activeMarket.trend === 'down'
                  ? 'text-[#B91C1C]'
                  : 'text-[#173F2A]/70'
              }`}
            />
            <span className="text-2xl font-bold text-[#173F2A]">
              {activeMarket.trendPercent > 0 ? '+' : ''}
              {activeMarket.trendPercent}%
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#173F2A]/65">
            Demo benchmark trend (not live mandi feed)
          </p>
        </div>
      </div>

      {/* Price Chart + Market Comparison & Buyer Offers */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ChartContainer
            title={t('bachatAI.prices.chartTitle')}
            subtitle={`${activeMarket.crop} • ${activeMarket.market}`}
            badge="Demo Benchmark"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={activeMarket.weeklyHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#173F2A18" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#173F2A' }} />
                <YAxis tick={{ fontSize: 12, fill: '#173F2A' }} domain={['dataMin - 3', 'dataMax + 3']} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke="#286B45"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#173F2A' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="surface-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#173F2A]">
              {t('bachatAI.prices.buyerOffers')}
            </h3>
            <div className="space-y-2.5">
              {activeMarket.buyerOffers.map((offer, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-lg border border-[#173F2A]/10 bg-[#EDF2EE]/60 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#173F2A]">{offer.buyerName}</p>
                    <p className="text-[#173F2A]/65">Need: {formatQuantity(offer.requiredQtyKg)}</p>
                  </div>
                  <span className="text-sm font-bold text-[#286B45]">
                    {formatCurrency(offer.offeredPrice)} {t('common.perKg')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {cropMarkets.length > 1 && (
            <div className="surface-card p-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#173F2A]">Market Comparison ({selectedCrop})</h3>
              {cropMarkets.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between text-xs border-b border-[#173F2A]/10 pb-2 last:border-0 last:pb-0"
                >
                  <span className="text-[#173F2A]/80">{m.market}</span>
                  <span className="font-semibold text-[#173F2A]">
                    {formatCurrency(m.indicativePricePerKg)} {t('common.perKg')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-[#173F2A]/60">{t('common.estimateDisclaimer')}</p>
    </div>
  );
}

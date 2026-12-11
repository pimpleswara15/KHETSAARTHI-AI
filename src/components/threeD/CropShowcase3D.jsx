import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { DEMO_MARKET_PRICES } from '../../data/demoMarketPrices';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import WebGLCanvasBoundary from './WebGLCanvasBoundary';
import LoadingState from '../common/LoadingState';
import { useTranslation } from '../../hooks/useTranslation';

const CropShowcaseCanvas = lazy(() => import('./CropShowcaseCanvas'));

const CROP_CATALOG = [
  {
    name: 'Tomato',
    category: 'Vegetables',
    window: '4–6 days fresh handling window',
    note: 'High perishability — surplus detection helps route excess stock early.',
  },
  {
    name: 'Potato',
    category: 'Vegetables',
    window: '45–90 days cool/dry storage window',
    note: 'Compare wholesale vs cold-storage holding scenarios in Selling Simulator.',
  },
  {
    name: 'Onion',
    category: 'Vegetables',
    window: '30+ days cured storage window',
    note: 'Track regional mandi spreads before committing full cured lots.',
  },
  {
    name: 'Wheat',
    category: 'Grains',
    window: '6+ months dry grain storage',
    note: 'Evaluate bulk wholesale buyer requirements alongside moisture-safe storage.',
  },
  {
    name: 'Rice',
    category: 'Grains',
    window: '6+ months milled/paddy storage',
    note: 'Compare regional trader offers and transport costs across districts.',
  },
  {
    name: 'Brinjal',
    category: 'Vegetables',
    window: '3–5 days fresh handling window',
    note: 'Ideal for direct local grocery shop enquiries to minimize spoilage.',
  },
];

export default function CropShowcase3D({ onSelectCrop }) {
  const { t } = useTranslation();
  const { crops } = useAppData();
  const [selectedName, setSelectedName] = useState('Tomato');

  const activeInfo = CROP_CATALOG.find((c) => c.name === selectedName) || CROP_CATALOG[0];
  const matchedLot = crops.find((c) => c.cropName.toLowerCase() === selectedName.toLowerCase());
  const marketBench = DEMO_MARKET_PRICES.find(
    (m) => m.crop.toLowerCase() === selectedName.toLowerCase()
  );

  const handleSelect = (name) => {
    setSelectedName(name);
    if (onSelectCrop) onSelectCrop(name);
  };

  return (
    <div className="surface-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sprout className="h-4 w-4 text-[#286B45]" />
          <h3 className="text-sm font-semibold text-[#173F2A]">{t('ui.interactiveShowcase')}</h3>
        </div>
        <span className="text-[11px] font-medium text-[#64748B] bg-[#EDF2EE] px-2.5 py-0.5 rounded-full">
          6 Procedural 3D Models • Drag to rotate • Scroll to zoom
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-2 items-center">
        <div className="h-[270px] rounded-xl overflow-hidden border border-[#173F2A]/10">
          <WebGLCanvasBoundary fallbackTitle={`${selectedName} 3D Preview Fallback`}>
            <Suspense fallback={<LoadingState message={`Loading 3D ${selectedName} model...`} />}>
              <CropShowcaseCanvas cropName={selectedName} />
            </Suspense>
          </WebGLCanvasBoundary>
        </div>

        <div className="space-y-3.5">
          <div className="flex flex-wrap gap-1.5">
            {CROP_CATALOG.map((crop) => (
              <button
                key={crop.name}
                type="button"
                onClick={() => handleSelect(crop.name)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                  crop.name === selectedName
                    ? 'border-[#286B45] bg-[#286B45] text-white'
                    : 'border-[#173F2A]/15 bg-white text-[#173F2A] hover:bg-[#EDF2EE]'
                }`}
              >
                {crop.name}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#173F2A]/10 bg-[#EDF2EE]/60 p-4 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[#173F2A]">{activeInfo.name}</p>
              <span className="rounded-full bg-white border border-[#173F2A]/10 px-2 py-0.5 text-[11px] text-[#64748B]">
                {activeInfo.category}
              </span>
            </div>
            <p className="text-[#173F2A]/80">
              <span className="font-semibold">{t('ui.handlingWindow')}:</span> {activeInfo.window}
            </p>
            <p className="text-[#64748B] leading-relaxed">{activeInfo.note}</p>

            {matchedLot ? (
              <div className="border-t border-[#173F2A]/10 pt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#173F2A]">
                  In Demo Inventory:{' '}
                  <strong className="text-[#286B45]">
                    {formatQuantity(matchedLot.availableQtyKg)}
                  </strong>
                </span>
                <span className="font-semibold text-[#286B45]">
                  {formatCurrency(matchedLot.sellingPricePerKg)} / kg
                </span>
              </div>
            ) : marketBench ? (
              <p className="border-t border-[#173F2A]/10 pt-2 text-[#286B45] font-medium">
                Demo Market Benchmark: {formatCurrency(marketBench.indicativePricePerKg)} / kg
              </p>
            ) : (
              <p className="border-t border-[#173F2A]/10 pt-2 text-[#64748B]">
                Not currently listed in My Farm demo inventory.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to="/farmer/bachat-ai?tab=prices" className="btn-secondary py-1.5 px-3 text-xs">
              Compare Prices
            </Link>
            <Link to="/farmer/my-farm" className="btn-primary py-1.5 px-3 text-xs">
              Manage in My Farm
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}


import { useMemo } from 'react';
import { Clock3, Droplets, TrendingDown } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { formatQuantity } from '../../utils/formatters';
import {
  daysSinceHarvest,
  findCropCatalogEntry,
  projectSpoilage,
} from '../../engine/index.js';

const HORIZONS = [0, 1, 2, 3];

function fill(template, vars) {
  return String(template || '').replace(
    /\{(\w+)\}/g,
    (_, key) => vars[key] ?? ''
  );
}

export default function Demand72HourChart({ crop, demandItem }) {
  const { t } = useTranslation();

  const data = useMemo(() => {
    if (!crop) return null;

    const availableKg = Math.max(
      0,
      Number(crop.availableQtyKg) || 0
    );

    const category =
      findCropCatalogEntry(crop.cropName)?.category ||
      crop.category ||
      'Vegetables';

    const ageDays = daysSinceHarvest(crop.harvestDate);

    const weeklyDemand =
      Number(demandItem?.benchmarkWeeklyDemandKg) || 0;

    const platformDemand =
      Number(demandItem?.platformBuyerDemandKg) || 0;

    const dailyDemand =
      platformDemand > 0
        ? platformDemand / 7
        : weeklyDemand / 7;

    return HORIZONS.map((day) => {
      const spoilage = projectSpoilage({
        cropName: crop.cropName,
        category,
        ageDays,
        horizonDays: day,
      });

      const sellable = Math.max(
        0,
        availableKg * (1 - spoilage.lossFraction)
      );

      const demand = dailyDemand * day;

      return {
        day,
        sellable,
        demand,
        surplus: Math.max(0, sellable - demand),
        riskPercent: spoilage.lossPercent,
      };
    });
  }, [crop, demandItem]);

  if (!data) return null;

  const maxValue = Math.max(
    1,
    ...data.map((point) =>
      Math.max(point.sellable, point.demand)
    )
  );

  const last = data[data.length - 1];

  const hasDemand = data.some(
    (point) => point.demand > 0
  );

  const atRiskKg = Math.round(last.surplus);

  const summary = !hasDemand
    ? t('chart72.noDemand')
    : atRiskKg > 0
      ? fill(t('chart72.summary'), {
        kg: formatQuantity(atRiskKg),
        hours: 72,
      })
      : t('chart72.ok');

  const labels = [
    'chart72.now',
    'chart72.h24',
    'chart72.h48',
    'chart72.h72',
  ];

  return (
    <section
      className="rounded-2xl border border-[#2D4838]/10 bg-white p-4 sm:p-5"
      aria-labelledby="demand-72-hour-title"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="demand-72-hour-title"
            className="flex items-center gap-2 text-base font-bold text-[#2D4838]"
          >
            <Clock3
              className="h-4 w-4 shrink-0 text-[#2D4838]"
              aria-hidden="true"
            />
            {t('chart72.title')}
          </h2>

          <p className="mt-1 text-[12px] leading-relaxed text-[#5E6B5F]">
            {t('chart72.subtitle')}
          </p>
        </div>

        <span className="rounded-full border border-[#2D4838]/10 bg-[#F3EDE2] px-2.5 py-1 text-[12px] font-medium text-[#566356]">
          {t('chart72.source')}
        </span>
      </div>

      {/* Projection chart */}
      <div
        className="mt-5 grid grid-cols-4 items-end gap-2"
        role="img"
        aria-label={`${t('chart72.title')}. ${summary}`}
      >
        {data.map((point, index) => (
          <div
            key={point.day}
            className="flex h-40 min-w-0 flex-col justify-end gap-1.5"
          >
            {/* Bars */}
            <div className="flex h-28 items-end justify-center gap-1">
              <div
                className="w-1/2 max-w-[26px] rounded-t bg-[#8FBF9E]"
                style={{
                  height: `${Math.max(
                    2,
                    (point.sellable / maxValue) * 100
                  )}%`,
                }}
                title={`${t('chart72.stock')}: ${formatQuantity(
                  point.sellable
                )}`}
              />

              <div
                className="w-1/2 max-w-[26px] rounded-t bg-[#E27D60]"
                style={{
                  height: `${Math.max(
                    2,
                    (point.demand / maxValue) * 100
                  )}%`,
                }}
                title={`${t('chart72.demand')}: ${formatQuantity(
                  point.demand
                )}`}
              />
            </div>

            {/* Time label */}
            <p className="text-center text-[12px] font-semibold leading-tight text-[#2D4838]">
              {t(labels[index])}
            </p>

            {/* Estimated risk */}
            <p
              className="text-center text-[12px] leading-tight text-[#5E6B5F]"
              aria-label={`${t('chart72.risk')}: ${point.riskPercent}%`}
            >
              {point.riskPercent}%
            </p>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-[#566356]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm bg-[#8FBF9E]"
            aria-hidden="true"
          />
          {t('chart72.stock')}
        </span>

        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm bg-[#E27D60]"
            aria-hidden="true"
          />
          {t('chart72.demand')}
        </span>

        <span className="inline-flex items-center gap-1.5">
          <TrendingDown
            className="h-3.5 w-3.5 text-[#A9522F]"
            aria-hidden="true"
          />
          {t('chart72.risk')}
        </span>
      </div>

      {/* Summary */}
      <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#FBF8F1] px-3 py-3 text-[12px] leading-relaxed text-[#7A4230]">
        <Droplets
          className="mt-0.5 h-4 w-4 shrink-0"
          aria-hidden="true"
        />
        <p>{summary}</p>
      </div>

      {/* Honest data disclosure */}
      <p className="mt-3 text-[12px] leading-relaxed text-[#5E6B5F]">
        This is an estimated 72-hour projection based on available
        demand benchmarks and crop spoilage assumptions. It is not
        a live market forecast or a guarantee of sales.
      </p>
    </section>
  );
}

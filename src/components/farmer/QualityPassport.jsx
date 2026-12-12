import { useState } from 'react';
import { BadgeCheck, Copy, Printer, ShieldCheck } from 'lucide-react';
import Modal from '../common/Modal';
import { useTranslation } from '../../hooks/useTranslation';
import {
  daysSinceHarvest,
  fromClientCrop,
  getReferencePrice,
  getShelfLife,
  projectSpoilage,
} from '../../engine/index.js';

const TIER_KEY = {
  high: 'qualityPassport.tierHigh',
  medium: 'qualityPassport.tierMedium',
  low: 'qualityPassport.tierLow',
};

const HANDLING_KEY = {
  high: 'qualityPassport.handlingHigh',
  medium: 'qualityPassport.handlingMedium',
  low: 'qualityPassport.handlingLow',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export default function QualityPassport({ crop, onClose }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!crop) return null;

  const normalized = fromClientCrop(crop);
  const ageDays = daysSinceHarvest(normalized.harvestDate);
  const shelf = getShelfLife(normalized.cropName, normalized.category);
  const spoilage = projectSpoilage({
    cropName: normalized.cropName,
    category: normalized.category,
    ageDays,
  });
  const reference = getReferencePrice(normalized.cropName, normalized.location);

  let readiness = 'qualityPassport.readinessReady';
  if (ageDays > shelf.shelfLifeDays) readiness = 'qualityPassport.readinessInspect';
  else if (ageDays > shelf.optimumSellDays) readiness = 'qualityPassport.readinessSoon';

  const gradeKey =
    ageDays <= shelf.optimumSellDays
      ? 'qualityPassport.gradeA'
      : ageDays <= shelf.shelfLifeDays
      ? 'qualityPassport.gradeB'
      : 'qualityPassport.gradeC';
  const windowKey =
    ageDays <= shelf.optimumSellDays
      ? 'qualityPassport.withinWindow'
      : ageDays <= shelf.shelfLifeDays
      ? 'qualityPassport.outsideWindow'
      : 'qualityPassport.pastShelf';
  const isDemoLot = String(crop.id || '').startsWith('harvest-sim') || String(crop.id || '').startsWith('demo');

  const indicators = [
    {
      label: 'qualityPassport.indicatorFreshness',
      value: `${ageDays} / ${shelf.shelfLifeDays} ${t('qualityPassport.days')}`,
      note: t(windowKey),
    },
    {
      label: 'qualityPassport.indicatorSpoilage',
      value: `~${spoilage.lossPercent}%`,
      note: t('chart72.risk'),
    },
    {
      label: 'qualityPassport.indicatorQty',
      value: `${normalized.effectiveAvailableKg} kg`,
      note: t('chart72.stock'),
    },
  ];

  const rows = [
    { label: 'qualityPassport.crop', value: normalized.cropName },
    {
      label: 'qualityPassport.quantity',
      value: `${normalized.effectiveAvailableKg} kg`,
    },
    { label: 'qualityPassport.harvestDate', value: normalized.harvestDate || '—' },
    { label: 'qualityPassport.age', value: `${ageDays} ${t('qualityPassport.days')}` },
    {
      label: 'qualityPassport.perishability',
      value: t(TIER_KEY[shelf.tier] || 'qualityPassport.tierMedium'),
    },
    {
      label: 'qualityPassport.handlingWindow',
      value: `${shelf.optimumSellDays} ${t('qualityPassport.days')}`,
    },
    {
      label: 'qualityPassport.shelfLifeEstimate',
      value: `${shelf.shelfLifeDays} ${t('qualityPassport.days')}`,
    },
    {
      label: 'qualityPassport.askingPrice',
      value: `₹${normalized.unitPricePerKg}/kg`,
    },
    {
      label: 'qualityPassport.benchmarkRange',
      value: reference
        ? `₹${reference.range?.[0] ?? reference.pricePerKg}–₹${reference.range?.[1] ?? reference.pricePerKg}/kg`
        : '—',
    },
  ];

  const summaryText = [
    `${t('qualityPassport.title')} — ${normalized.cropName}`,
    ...rows.map((row) => `${t(row.label)}: ${row.value}`),
    `${t('qualityPassport.readiness')}: ${t(readiness)}`,
    `${t('qualityPassport.grade')}: ${t(gradeKey)}`,
    `${t('qualityPassport.spoilageEstimate')}: ~${spoilage.lossPercent}%`,
    `${t('qualityPassport.buyerReady')}: ${t('qualityPassport.buyerNote')}`,
    `${t('qualityPassport.gradingNote')} ${t('qualityPassport.certificateNote')}`,
    t('qualityPassport.honestNote'),
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=720,height=900');
    if (!win) return;
    const rowHtml = rows
      .map(
        (row) =>
          `<tr><th align="left">${escapeHtml(t(row.label))}</th><td>${escapeHtml(row.value)}</td></tr>`
      )
      .join('');
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(
      t('qualityPassport.title')
    )} — ${escapeHtml(normalized.cropName)}</title>
      <style>
        body{font-family:system-ui,-apple-system,sans-serif;color:#0F1F18;padding:32px;max-width:640px;margin:0 auto}
        h1{font-size:22px;margin:0 0 4px}p.sub{color:#64748B;margin:0 0 20px;font-size:13px}
        table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:8px 10px;border-bottom:1px solid #E2E8F0}
        th{color:#475569;font-weight:600;width:45%}
        .note{margin-top:20px;padding:12px;border:1px solid #F59E0B;background:#FBF4E2;border-radius:8px;font-size:12px}
        .honest{margin-top:10px;color:#64748B;font-size:12px}
      </style></head><body>
      <h1>${escapeHtml(t('qualityPassport.title'))} — ${escapeHtml(normalized.cropName)}</h1>
      <p class="sub">${escapeHtml(t('qualityPassport.subtitle'))}</p>
      <table>${rowHtml}
        <tr><th align="left">${escapeHtml(t('qualityPassport.readiness'))}</th><td>${escapeHtml(t(readiness))}</td></tr>
        <tr><th align="left">${escapeHtml(t('qualityPassport.grade'))}</th><td>${escapeHtml(t(gradeKey))}</td></tr>
        <tr><th align="left">${escapeHtml(t('qualityPassport.spoilageEstimate'))}</th><td>~${spoilage.lossPercent}%</td></tr>
      </table>
      <p class="note">${escapeHtml(t('qualityPassport.buyerNote'))}</p>
      <p class="honest">${escapeHtml(t('qualityPassport.gradingNote'))} ${escapeHtml(t('qualityPassport.certificateNote'))}</p>
      <p class="honest">${escapeHtml(t('qualityPassport.honestNote'))}</p>
      </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <Modal
      isOpen={Boolean(crop)}
      onClose={onClose}
      title={`${t('qualityPassport.title')} — ${normalized.cropName}`}
      subtitle={t('qualityPassport.subtitle')}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-[#34D399]/50 bg-[#F1F7F3] px-4 py-3 text-xs text-[#173F2A]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#286B45]" aria-hidden="true" />
          <span>{t('qualityPassport.honestNote')}</span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#0F1F18]/10 bg-[#F6F8F5] px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F1F18]">
            <BadgeCheck className="h-4 w-4 text-[#173F2A]" aria-hidden="true" />
            {t('qualityPassport.readiness')}
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              readiness === 'qualityPassport.readinessInspect'
                ? 'bg-[#FEF3C7] text-[#92400E]'
                : readiness === 'qualityPassport.readinessSoon'
                ? 'bg-[#FEF9C3] text-[#713F12]'
                : 'bg-[#D1FAE5] text-[#065F46]'
            }`}
          >
            {t(readiness)}
          </span>
        </div>

        {isDemoLot && (
          <span className="inline-flex rounded-full border border-[#F59E0B]/50 bg-[#FBF4E2] px-2.5 py-1 text-xs font-semibold text-[#713F12]">
            {t('qualityPassport.demoLot')}
          </span>
        )}

        <div className="rounded-xl border border-[#0F1F18]/10 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              {t('qualityPassport.gradingTitle')}
            </p>
            <span className="rounded-full bg-[#EDF2EE] px-2.5 py-1 text-xs font-bold text-[#173F2A]">
              {t(gradeKey)}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
            {t('qualityPassport.gradingNote')}
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {indicators.map((indicator) => (
              <div
                key={indicator.label}
                className="rounded-lg border border-[#0F1F18]/10 bg-[#F6F8F5]/70 px-3 py-2"
              >
                <p className="text-xs text-[#64748B]">{t(indicator.label)}</p>
                <p className="mt-0.5 text-sm font-semibold text-[#0F1F18]">{indicator.value}</p>
                <p className="text-xs text-[#64748B]">{indicator.note}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-[#64748B]">{t('qualityPassport.certificateNote')}</p>
        </div>

        <dl className="divide-y divide-[#0F1F18]/10 text-sm">
          {rows.map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-3 py-2">
              <dt className="text-[#64748B]">{t(row.label)}</dt>
              <dd className="text-right font-medium text-[#0F1F18]">{row.value}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-3 py-2">
            <dt className="text-[#64748B]">{t('qualityPassport.spoilageEstimate')}</dt>
            <dd className="text-right font-medium text-[#0F1F18]">~{spoilage.lossPercent}%</dd>
          </div>
        </dl>

        <div className="rounded-xl border border-[#0F1F18]/10 bg-white p-3.5">
          <p className="text-xs font-semibold text-[#0F1F18]">{t('qualityPassport.handlingTitle')}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
            {t(HANDLING_KEY[shelf.tier] || 'qualityPassport.handlingMedium')}
          </p>
        </div>

        <div className="rounded-xl border border-[#0F1F18]/10 bg-[#EDF2EE]/60 p-3.5">
          <p className="text-xs font-semibold text-[#0F1F18]">{t('qualityPassport.buyerReady')}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{t('qualityPassport.buyerNote')}</p>
          {reference?.sourceLabel && (
            <p className="mt-2 text-xs text-[#64748B]">
              {t('qualityPassport.sourceNote')}: {reference.sourceLabel}
            </p>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" onClick={handleCopy} className="btn-secondary text-xs">
            <Copy className="h-4 w-4" aria-hidden="true" />
            {copied ? t('qualityPassport.copied') : t('qualityPassport.copySummary')}
          </button>
          <button type="button" onClick={handlePrint} className="btn-primary text-xs">
            <Printer className="h-4 w-4" aria-hidden="true" />
            {t('qualityPassport.print')}
          </button>
          <button type="button" onClick={onClose} className="btn-secondary text-xs">
            {t('common.close')}
          </button>
        </div>
      </div>
    </Modal>
  );
}

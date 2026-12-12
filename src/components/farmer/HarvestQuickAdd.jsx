import { useEffect, useState } from 'react';
import { FlaskConical, Plus, Sprout } from 'lucide-react';
import Modal from '../common/Modal';
import FormField from '../common/FormField';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import {
  CROP_CATALOG,
  findCropCatalogEntry,
  getReferencePrice,
} from '../../engine/index.js';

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

const DEMO_PRESETS = [
  { id: 'quick-tomato', cropName: 'Tomato', qtyKg: 900, harvestDate: daysAgoIso(4) },
  { id: 'quick-onion', cropName: 'Onion', qtyKg: 1500, harvestDate: daysAgoIso(10) },
  { id: 'quick-spinach', cropName: 'Spinach', qtyKg: 200, harvestDate: daysAgoIso(1) },
];

function emptyForm() {
  return {
    cropName: '',
    qtyKg: '',
    harvestDate: todayIso(),
    pricePerKg: '',
    productionCost: '',
    notes: '',
  };
}

export default function HarvestQuickAdd({ isOpen, onClose, prefill = null, onSaved }) {
  const { t } = useTranslation();
  const { addCrop, farmerProfile } = useAppData();
  const [form, setForm] = useState(emptyForm);
  const [showDetails, setShowDetails] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (prefill) {
      setForm({
        cropName: prefill.cropName || '',
        qtyKg: String(prefill.availableQtyKg ?? prefill.harvestedQtyKg ?? ''),
        harvestDate: prefill.harvestDate || todayIso(),
        pricePerKg: String(prefill.sellingPricePerKg ?? ''),
        productionCost:
          prefill.estimatedProductionCost !== null &&
          prefill.estimatedProductionCost !== undefined
            ? String(prefill.estimatedProductionCost)
            : '',
        notes: prefill.description || '',
      });
      setShowDetails(false);
    } else {
      setForm(emptyForm());
      setShowDetails(false);
    }
    setError('');
    setSaving(false);
    setSaved(false);
  }, [isOpen, prefill]);

  const update = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setSaved(false);
  };

  const applyDemo = (preset) => {
    setForm({
      cropName: preset.cropName,
      qtyKg: String(preset.qtyKg),
      harvestDate: preset.harvestDate,
      pricePerKg: '',
      productionCost: '',
      notes: '',
    });
    setError('');
    setSaved(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const quantity = Number(form.qtyKg);
    if (!form.cropName.trim() || !quantity || !form.harvestDate) {
      setError(t('quickAdd.errorRequired'));
      return;
    }
    if (quantity <= 0) {
      setError(t('quickAdd.errorRequired'));
      return;
    }

    const category = findCropCatalogEntry(form.cropName)?.category || 'Vegetables';
    const reference = getReferencePrice(form.cropName, farmerProfile.location);
    const price = Number(form.pricePerKg) || reference?.pricePerKg || 0;

    if (price <= 0) {
      setError(t('quickAdd.defaultPriceNote'));
      setShowDetails(true);
      return;
    }

    setSaving(true);
    setError('');
    try {
      await addCrop({
        cropName: form.cropName.trim(),
        category,
        harvestDate: form.harvestDate,
        harvestedQtyKg: quantity,
        committedQtyKg: 0,
        availableQtyKg: quantity,
        unit: 'kg',
        sellingPricePerKg: price,
        estimatedProductionCost:
          form.productionCost === '' ? null : Math.max(0, Number(form.productionCost) || 0),
        status: 'Available',
        description: form.notes.trim(),
      });
      setSaved(true);
      onSaved?.();
      setTimeout(() => onClose?.(), 900);
    } catch (err) {
      setError(err?.message || t('quickAdd.errorSave'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('quickAdd.title')}
      subtitle={t('quickAdd.subtitle')}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}
        {saved && (
          <div className="rounded-lg border border-[#34D399]/60 bg-[#F1F7F3] px-3 py-2 text-xs font-medium text-[#173F2A]">
            {t('quickAdd.success')}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label={t('quickAdd.crop')} htmlFor="qa-crop" required>
            <input
              id="qa-crop"
              type="text"
              list="quick-add-crops"
              value={form.cropName}
              onChange={(event) => update({ cropName: event.target.value })}
              placeholder={t('quickAdd.cropPlaceholder')}
              className="input-base"
              autoComplete="off"
            />
            <datalist id="quick-add-crops">
              {CROP_CATALOG.map((entry) => (
                <option key={entry.crop} value={entry.crop} />
              ))}
            </datalist>
          </FormField>
          <FormField label={t('quickAdd.quantity')} htmlFor="qa-qty" required>
            <input
              id="qa-qty"
              type="number"
              min="1"
              inputMode="numeric"
              value={form.qtyKg}
              onChange={(event) => update({ qtyKg: event.target.value })}
              className="input-base"
            />
          </FormField>
        </div>

        <FormField label={t('quickAdd.harvestDate')} htmlFor="qa-date" required>
          <input
            id="qa-date"
            type="date"
            value={form.harvestDate}
            max={todayIso()}
            onChange={(event) => update({ harvestDate: event.target.value })}
            className="input-base"
          />
        </FormField>

        <div className="space-y-2 rounded-xl border border-[#0F1F18]/10 bg-[#F6F8F5] p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0F1F18]">
            <FlaskConical className="h-3.5 w-3.5 text-[#286B45]" aria-hidden="true" />
            {t('quickAdd.demoTitle')}
          </p>
          <div className="flex flex-wrap gap-2">
            {DEMO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyDemo(preset)}
                className="min-h-[36px] rounded-full border border-[#173F2A]/15 bg-white px-3 py-1.5 text-xs font-medium text-[#173F2A] hover:bg-[#EDF2EE]"
              >
                {preset.cropName} · {preset.qtyKg} kg
              </button>
            ))}
          </div>
          <p className="text-xs text-[#64748B]">{t('quickAdd.demoNote')}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowDetails((value) => !value)}
          aria-expanded={showDetails}
          className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#173F2A] hover:underline"
        >
          <Plus
            className={`h-3.5 w-3.5 transition-transform ${showDetails ? 'rotate-45' : ''}`}
            aria-hidden="true"
          />
          {showDetails ? t('quickAdd.hideDetails') : t('quickAdd.addDetails')}
        </button>

        {showDetails && (
          <div className="space-y-3 rounded-xl border border-[#0F1F18]/10 p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label={t('quickAdd.askingPrice')} htmlFor="qa-price">
                <input
                  id="qa-price"
                  type="number"
                  min="0"
                  inputMode="decimal"
                  value={form.pricePerKg}
                  onChange={(event) => update({ pricePerKg: event.target.value })}
                  placeholder={String(
                    getReferencePrice(form.cropName, farmerProfile.location)?.pricePerKg || ''
                  )}
                  className="input-base"
                />
              </FormField>
              <FormField label={t('quickAdd.productionCost')} htmlFor="qa-cost">
                <input
                  id="qa-cost"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.productionCost}
                  onChange={(event) => update({ productionCost: event.target.value })}
                  className="input-base"
                />
              </FormField>
            </div>
            <p className="text-xs text-[#64748B]">{t('quickAdd.defaultPriceNote')}</p>
            <p className="text-xs text-[#64748B]">{t('quickAdd.transportNote')}</p>
            <FormField label={t('quickAdd.notes')} htmlFor="qa-notes">
              <textarea
                id="qa-notes"
                rows={2}
                value={form.notes}
                onChange={(event) => update({ notes: event.target.value })}
                placeholder={t('quickAdd.notesPlaceholder')}
                className="input-base"
              />
            </FormField>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary">
            {t('common.cancel')}
          </button>
          <button type="submit" disabled={saving || saved} className="btn-primary">
            <Sprout className="h-4 w-4" aria-hidden="true" />
            {saving ? t('quickAdd.saving') : t('quickAdd.save')}
          </button>
        </div>
      </form>
    </Modal>
  );
}

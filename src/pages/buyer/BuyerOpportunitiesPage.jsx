import { useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDate, formatQuantity } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DemoBanner from '../../components/common/DemoBanner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import FormField from '../../components/common/FormField';
import EmptyState from '../../components/common/EmptyState';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';

export default function BuyerOpportunitiesPage() {
  const { t } = useTranslation();
  const { crops, buyerProfile, createEnquiry, dataLoading, dataError, syncFromBackend } = useAppData();
  useDocumentTitle(t('buyerPortal.opportunitiesTitle'));

  const [search, setSearch] = useState('');
  const [cropFilter, setCropFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [verificationFilter, setVerificationFilter] = useState('All');
  const [selectedCropLot, setSelectedCropLot] = useState(null);
  const [form, setForm] = useState({ requestedQtyKg: '', proposedPricePerKg: '', message: '' });
  const [sentNotice, setSentNotice] = useState('');

  const cropNames = useMemo(
    () => ['All', ...Array.from(new Set(crops.map((c) => c.cropName)))],
    [crops]
  );

  const locationNames = useMemo(
    () => ['All', ...Array.from(new Set(crops.map((c) => c.location)))],
    [crops]
  );

  const opportunities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return crops.filter((c) => {
      const hasStock = c.availableQtyKg > 0 && c.status !== 'Sold Out';
      const matchesQuery =
        !q ||
        c.cropName.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.farmerName.toLowerCase().includes(q);
      const matchesCrop = cropFilter === 'All' || c.cropName === cropFilter;
      const matchesLoc = locationFilter === 'All' || c.location === locationFilter;
      const matchesVerification =
        verificationFilter === 'All' || c.farmerVerification === verificationFilter;
      return hasStock && matchesQuery && matchesCrop && matchesLoc && matchesVerification;
    });
  }, [crops, search, cropFilter, locationFilter, verificationFilter]);

  const openModal = (lot) => {
    setSelectedCropLot(lot);
    setForm({
      requestedQtyKg: String(Math.min(lot.availableQtyKg, 400)),
      proposedPricePerKg: String(lot.sellingPricePerKg),
      message: `Hello ${lot.farmerName}, ${buyerProfile.businessName} would like to enquire about ${lot.cropName} from your ${lot.location} lot.`,
    });
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!selectedCropLot) return;
    createEnquiry({
      buyerId: 'buyer-1',
      buyerName: buyerProfile.businessName,
      buyerType: buyerProfile.businessType,
      buyerLocation: buyerProfile.location,
      farmerId: selectedCropLot.farmerId,
      farmerName: selectedCropLot.farmerName,
      farmerLocation: selectedCropLot.location,
      cropId: selectedCropLot.id,
      cropName: selectedCropLot.cropName,
      requestedQtyKg: form.requestedQtyKg,
      proposedPricePerKg: form.proposedPricePerKg,
      message: form.message,
    });
    setSentNotice(`Enquiry recorded for ${selectedCropLot.cropName} (${selectedCropLot.farmerName}).`);
    setSelectedCropLot(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('buyerPortal.opportunitiesTitle')}
        subtitle={t('buyerPortal.opportunitiesSubtitle')}
      />

      <DemoBanner message="Farmer verification status shown here is optional and demo-only. Private identification numbers or document images are never exposed to buyers." />

      {sentNotice && (
        <div className="rounded-xl border border-[#34D399] bg-[#F1F7F3] px-4 py-3 text-xs font-medium text-[#173F2A]">
          {sentNotice}
        </div>
      )}

      <div className="surface-card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search crop, farmer name, or farm location..."
          aria-label="Search crop opportunities"
          className="input-base"
        />
        <select
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          aria-label="Filter by crop"
          className="input-base"
        >
          {cropNames.map((name) => (
            <option key={name} value={name}>
              {name === 'All' ? `${t('common.crop')}: ${t('common.all')}` : name}
            </option>
          ))}
        </select>
        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          aria-label="Filter by location"
          className="input-base"
        >
          {locationNames.map((loc) => (
            <option key={loc} value={loc}>
              {loc === 'All' ? `${t('common.location')}: ${t('common.all')}` : loc}
            </option>
          ))}
        </select>
        <select
          value={verificationFilter}
          onChange={(e) => setVerificationFilter(e.target.value)}
          aria-label="Filter by optional verification status"
          className="input-base"
        >
          <option value="All">{t('ui.verificationAll')}</option>
          <option value="Verified">{t('ui.verifiedOnly')}</option>
          <option value="Pending">{t('ui.pending')}</option>
          <option value="Not Submitted">{t('ui.notSubmitted')}</option>
        </select>
      </div>

      {dataError && <ErrorState message={dataError} onRetry={syncFromBackend} />}

      {dataLoading ? (
        <LoadingState message="Loading available crop opportunities..." />
      ) : opportunities.length === 0 ? (
        <EmptyState title="No crop opportunities match your filters" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {opportunities.map((lot) => (
            <div key={lot.id} className="surface-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[#173F2A]">{lot.cropName}</h3>
                    <p className="text-xs text-[#64748B]">{lot.category}</p>
                  </div>
                  <StatusBadge status={lot.farmerVerification} />
                </div>

                <div className="space-y-1 text-xs text-[#173F2A]/80 pt-1">
                  <p>
                    <span className="font-semibold">{t('ui.farmerLabel')}:</span> {lot.farmerName}
                  </p>
                  <p>
                    <span className="font-semibold">{t('ui.locationLabel')}:</span> {lot.location}
                  </p>
                  <p>
                    <span className="font-semibold">{t('ui.availableQty')}:</span>{' '}
                    {formatQuantity(lot.availableQtyKg)}
                  </p>
                  <p>
                    <span className="font-semibold">{t('ui.harvestDate')}:</span> {formatDate(lot.harvestDate)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openModal(lot)}
                className="btn-primary w-full text-xs"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t('findBuyers.sendEnquiry')}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedCropLot)}
        onClose={() => setSelectedCropLot(null)}
        title={selectedCropLot ? `Send Enquiry — ${selectedCropLot.cropName}` : ''}
        subtitle={selectedCropLot ? `Farmer: ${selectedCropLot.farmerName} (${selectedCropLot.location})` : ''}
      >
        <form onSubmit={handleSend} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t('findBuyers.requestedQty')} htmlFor="bo-qty" required>
              <input
                id="bo-qty"
                type="number"
                min="1"
                value={form.requestedQtyKg}
                onChange={(e) => setForm((p) => ({ ...p, requestedQtyKg: e.target.value }))}
                className="input-base"
              />
            </FormField>
            <FormField label={t('findBuyers.proposedPrice')} htmlFor="bo-price">
              <input
                id="bo-price"
                type="number"
                min="1"
                value={form.proposedPricePerKg}
                onChange={(e) => setForm((p) => ({ ...p, proposedPricePerKg: e.target.value }))}
                className="input-base"
              />
            </FormField>
          </div>
          <FormField label={t('findBuyers.message')} htmlFor="bo-msg">
            <textarea
              id="bo-msg"
              rows={3}
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              className="input-base"
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSelectedCropLot(null)} className="btn-secondary">
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn-primary">
              {t('findBuyers.sendEnquiry')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

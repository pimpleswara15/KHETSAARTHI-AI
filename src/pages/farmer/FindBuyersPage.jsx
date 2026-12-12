import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, Send, Store } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ConfirmModal from '../../components/common/ConfirmModal';
import FormField from '../../components/common/FormField';

export default function FindBuyersPage({ initialTab = 'buyers', view = 'findBuyers' }) {
  const { t } = useTranslation();
  const {
    buyers,
    farmerProfile,
    farmerCrops,
    enquiries,
    createEnquiry,
    updateEnquiryStatus,
  } = useAppData();
  useDocumentTitle(
    view === 'deals' ? t('deals.title') : view === 'buyers' ? t('buyers.title') : t('findBuyers.title')
  );

  const [activeTab, setActiveTab] = useState(initialTab);
  const navigate = useNavigate();
  const focused = view === 'buyers' || view === 'deals';
  const showBuyers = focused ? view === 'buyers' : activeTab === 'buyers';
  const showDeals = focused ? view === 'deals' : activeTab === 'enquiries';
  const [search, setSearch] = useState('');
  const [cropFilter, setCropFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [minQty, setMinQty] = useState('');

  const [enquiryModalBuyer, setEnquiryModalBuyer] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [enqForm, setEnqForm] = useState({
    cropName: farmerCrops[0]?.cropName || 'Tomato',
    requestedQtyKg: '350',
    proposedPricePerKg: '25',
    message: '',
  });
  const [enqError, setEnqError] = useState('');

  const allLocations = useMemo(
    () => ['All', ...Array.from(new Set(buyers.map((b) => b.location)))],
    [buyers]
  );

  const allCropOptions = useMemo(
    () => ['All', ...Array.from(new Set(buyers.flatMap((b) => b.requiredCrops)))],
    [buyers]
  );

  const filteredBuyers = useMemo(() => {
    return buyers.filter((b) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        b.businessName.toLowerCase().includes(q) ||
        b.location.toLowerCase().includes(q) ||
        b.requiredCrops.some((c) => c.toLowerCase().includes(q));
      const matchesCrop = cropFilter === 'All' || b.requiredCrops.includes(cropFilter);
      const matchesLoc = locationFilter === 'All' || b.location === locationFilter;
      const matchesQty = !minQty || b.requiredQuantityKg >= Number(minQty);
      return matchesSearch && matchesCrop && matchesLoc && matchesQty;
    });
  }, [buyers, search, cropFilter, locationFilter, minQty]);

  const farmerEnquiries = enquiries.filter((e) => e.farmerId === farmerProfile.id);

  const openEnquiryModal = (buyer) => {
    const matchedCrop =
      farmerCrops.find((c) => buyer.requiredCrops.includes(c.cropName)) || farmerCrops[0];
    setEnqError('');
    setEnqForm({
      cropName: matchedCrop?.cropName || buyer.requiredCrops[0] || 'Tomato',
      requestedQtyKg: String(Math.min(matchedCrop?.availableQtyKg || 300, buyer.requiredQuantityKg)),
      proposedPricePerKg: String(matchedCrop?.sellingPricePerKg || 25),
      message: `Hello ${buyer.contactPerson}, I have available ${matchedCrop?.cropName || 'produce'} in ${farmerProfile.location} matching your requirement.`,
    });
    setEnquiryModalBuyer(buyer);
  };

  const handleSubmitEnquiry = (e) => {
    e.preventDefault();
    if (!enquiryModalBuyer) return;
    if (!Number(enqForm.requestedQtyKg) || Number(enqForm.requestedQtyKg) <= 0) {
      setEnqError('Enter a valid quantity greater than 0 kg.');
      return;
    }
    const cropObj = farmerCrops.find((c) => c.cropName === enqForm.cropName);
    createEnquiry({
      buyerId: enquiryModalBuyer.id,
      buyerName: enquiryModalBuyer.businessName,
      buyerType: enquiryModalBuyer.businessType,
      buyerLocation: enquiryModalBuyer.location,
      farmerId: farmerProfile.id,
      farmerName: farmerProfile.fullName,
      farmerLocation: farmerProfile.location,
      cropId: cropObj?.id || 'crop-custom',
      cropName: enqForm.cropName,
      requestedQtyKg: enqForm.requestedQtyKg,
      proposedPricePerKg: enqForm.proposedPricePerKg,
      message: enqForm.message,
    });
    setEnquiryModalBuyer(null);
    if (focused) {
      navigate('/farmer/deals');
    } else {
      setActiveTab('enquiries');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          view === 'deals'
            ? t('deals.title')
            : view === 'buyers'
            ? t('buyers.title')
            : t('findBuyers.title')
        }
        subtitle={
          view === 'deals'
            ? t('deals.subtitle')
            : view === 'buyers'
            ? t('buyers.subtitle')
            : t('findBuyers.subtitle')
        }
      />

      {view === 'buyers' && (
        <p className="rounded-xl border border-[#0F1F18]/10 bg-white px-4 py-2.5 text-xs text-[#64748B]">
          {t('buyers.demoNote')}
        </p>
      )}
      {view === 'deals' && (
        <p className="rounded-xl border border-[#0F1F18]/10 bg-white px-4 py-2.5 text-xs text-[#64748B]">
          {t('deals.negotiationNote')}
        </p>
      )}

      {!focused && (
        <div className="inline-flex rounded-xl border border-[#173F2A]/10 bg-white p-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('buyers')}
            className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
              activeTab === 'buyers' ? 'bg-[#286B45] text-white' : 'text-[#173F2A]/75 hover:bg-[#EDF2EE]'
            }`}
          >
            {t('findBuyers.buyersTab')} ({filteredBuyers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('enquiries')}
            className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
              activeTab === 'enquiries' ? 'bg-[#286B45] text-white' : 'text-[#173F2A]/75 hover:bg-[#EDF2EE]'
            }`}
          >
            {t('findBuyers.enquiriesTab')} ({farmerEnquiries.length})
          </button>
        </div>
      )}

      {focused && (
        <Link
          to={view === 'buyers' ? '/farmer/deals' : '/farmer/buyers'}
          className="inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold text-[#173F2A] underline underline-offset-2"
        >
          {view === 'buyers'
            ? `${t('deals.title')} · ${farmerEnquiries.length} ${t('nav.enquiries')}`
            : t('deals.findBuyers')}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      )}

      {showBuyers && (
        <div className="space-y-5">
          <div className="surface-card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('findBuyers.searchPlaceholder')}
              aria-label={t('findBuyers.searchPlaceholder')}
              className="input-base"
            />
            <select
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              aria-label={t('buyers.filterCrop')}
              className="input-base"
            >
              {allCropOptions.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? `${t('common.crop')}: ${t('common.all')}` : c}
                </option>
              ))}
            </select>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              aria-label={t('buyers.filterLocation')}
              className="input-base"
            >
              {allLocations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'All' ? `${t('common.location')}: ${t('common.all')}` : loc}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              value={minQty}
              onChange={(e) => setMinQty(e.target.value)}
              placeholder={t('findBuyers.minQty')}
              aria-label={t('findBuyers.minQty')}
              className="input-base"
            />
          </div>

          {filteredBuyers.length === 0 ? (
            <EmptyState
              title={t('buyers.noResultsTitle')}
              description={t('buyers.noResultsBody')}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredBuyers.map((buyer) => {
                const matchedCropLot = farmerCrops.find(
                  (fc) => buyer.requiredCrops.includes(fc.cropName) && fc.availableQtyKg > 0
                );
                return (
                  <div key={buyer.id} className="surface-card p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7F6EF] text-[#286B45] shrink-0">
                            <Store className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="text-base font-semibold text-[#173F2A]">
                              {buyer.businessName}
                            </h3>
                            <p className="text-xs text-[#64748B]">{buyer.businessType}</p>
                          </div>
                        </div>
                        {matchedCropLot && (
                          <span className="rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-xs font-semibold text-[#173F2A]">
                            {t('buyers.matchesCrop').replace('{crop}', matchedCropLot.cropName)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                        <MapPin className="h-3.5 w-3.5 text-[#286B45]" />
                        <span>
                          {buyer.location} • {buyer.distanceHint}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {buyer.requiredCrops.map((crop) => (
                          <span
                            key={crop}
                            className="rounded-md bg-[#EDF2EE] border border-[#173F2A]/10 px-2.5 py-1 text-xs font-medium text-[#173F2A]"
                          >
                            {crop}
                          </span>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#EDF2EE]/70 p-3 text-xs">
                        <div>
                          <p className="text-[#64748B]">{t('ui.requiredQty')}</p>
                          <p className="font-semibold">{formatQuantity(buyer.requiredQuantityKg)}</p>
                        </div>
                        <div>
                          <p className="text-[#64748B]">{t('ui.indicativeRange')}</p>
                          <p className="font-semibold text-[#286B45]">{buyer.indicativeOfferRange}</p>
                        </div>
                      </div>

                      <p className="text-xs text-[#64748B]">{buyer.notes}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEnquiryModal(buyer)}
                      className="btn-primary w-full text-xs"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{t('findBuyers.sendEnquiry')}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {showDeals && (
        <div className="space-y-4">
          {farmerEnquiries.length === 0 ? (
            <EmptyState title={t('deals.emptyTitle')} description={t('deals.emptyBody')} />
          ) : (
            farmerEnquiries.map((enq) => (
              <div key={enq.id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#173F2A]">
                      {enq.buyerName}{' '}
                      <span className="text-xs font-normal text-[#64748B]">
                        ({enq.buyerType} • {enq.buyerLocation})
                      </span>
                    </h3>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {enq.cropName} • {formatQuantity(enq.requestedQtyKg)}
                      {enq.proposedPricePerKg
                        ? ` • ${t('deals.proposedPrice').replace(
                            '{price}',
                            formatCurrency(enq.proposedPricePerKg)
                          )}`
                        : ''}
                      {' • '}
                      {formatDate(enq.date)}
                    </p>
                  </div>
                  <StatusBadge status={enq.status} />
                </div>

                <p className="rounded-lg bg-[#EDF2EE]/70 p-3 text-xs text-[#173F2A]/85">
                  {enq.message}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  {enq.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateEnquiryStatus(enq.id, 'Accepted')}
                        className="btn-primary py-1.5 px-3 text-xs"
                      >
                        {t('findBuyers.accept')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectTarget(enq)}
                        className="btn-secondary py-1.5 px-3 text-xs text-[#B91C1C]"
                      >
                        {t('findBuyers.reject')}
                      </button>
                    </>
                  )}
                  {enq.status === 'Accepted' && (
                    <button
                      type="button"
                      onClick={() => updateEnquiryStatus(enq.id, 'Completed')}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      {t('findBuyers.complete')}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(enquiryModalBuyer)}
        onClose={() => setEnquiryModalBuyer(null)}
        title={
          enquiryModalBuyer
            ? t('deals.sendTitle').replace('{buyer}', enquiryModalBuyer.businessName)
            : ''
        }
        subtitle={t('deals.sendSubtitle')}
      >
        <form onSubmit={handleSubmitEnquiry} className="space-y-4">
          {enqError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {enqError}
            </div>
          )}

          <FormField label={t('common.crop')} htmlFor="fe-crop">
            <select
              id="fe-crop"
              value={enqForm.cropName}
              onChange={(e) => setEnqForm((p) => ({ ...p, cropName: e.target.value }))}
              className="input-base"
            >
              {Array.from(
                new Set([...farmerCrops.map((c) => c.cropName), 'Tomato', 'Onion', 'Spinach'])
              ).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t('findBuyers.requestedQty')} htmlFor="fe-qty" required>
              <input
                id="fe-qty"
                type="number"
                min="1"
                value={enqForm.requestedQtyKg}
                onChange={(e) => setEnqForm((p) => ({ ...p, requestedQtyKg: e.target.value }))}
                className="input-base"
              />
            </FormField>
            <FormField label={t('findBuyers.proposedPrice')} htmlFor="fe-price">
              <input
                id="fe-price"
                type="number"
                min="1"
                value={enqForm.proposedPricePerKg}
                onChange={(e) => setEnqForm((p) => ({ ...p, proposedPricePerKg: e.target.value }))}
                className="input-base"
              />
            </FormField>
          </div>

          <FormField label={t('findBuyers.message')} htmlFor="fe-msg">
            <textarea
              id="fe-msg"
              rows={3}
              value={enqForm.message}
              onChange={(e) => setEnqForm((p) => ({ ...p, message: e.target.value }))}
              className="input-base"
            />
          </FormField>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEnquiryModalBuyer(null)} className="btn-secondary">
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn-primary">
              {t('findBuyers.sendEnquiry')}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={() => {
          if (rejectTarget) updateEnquiryStatus(rejectTarget.id, 'Rejected');
        }}
        title={t('findBuyers.rejectTitle')}
        message={
          rejectTarget
            ? t('findBuyers.rejectMessage')
                .replace('{buyer}', rejectTarget.buyerName)
                .replace('{qty}', formatQuantity(rejectTarget.requestedQtyKg))
                .replace('{crop}', rejectTarget.cropName)
            : ''
        }
        confirmLabel={t('findBuyers.reject')}
      />
    </div>
  );
}

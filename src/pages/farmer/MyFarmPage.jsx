import { useState } from 'react';
import { BadgeCheck, Edit2, Eye, Plus, ShieldCheck, Trash2, User } from 'lucide-react';
import { CROP_CATEGORIES, CROP_STATUSES } from '../../data/demoCrops';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmModal from '../../components/common/ConfirmModal';
import FormField from '../../components/common/FormField';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import QualityPassport from '../../components/farmer/QualityPassport';
import HarvestQuickAdd from '../../components/farmer/HarvestQuickAdd';

const UNITS = ['kg', 'quintal', 'tonne'];

const EMPTY_CROP = {
  cropName: '',
  category: CROP_CATEGORIES[0],
  harvestDate: '2026-12-11',
  harvestedQtyKg: '',
  committedQtyKg: '0',
  availableQtyKg: '',
  unit: 'kg',
  sellingPricePerKg: '',
  estimatedProductionCost: '',
  status: 'Available',
  description: '',
};

export default function MyFarmPage() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const {
    dataLoading,
    dataError,
    syncFromBackend,
    farmerProfile,
    saveFarmerProfile,
    verificationDetails,
    farmerCrops,
    addCrop,
    updateCrop,
    deleteCrop,
    submitFarmerVerification,
  } = useAppData();
  useDocumentTitle(t('myFarm.title'));

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState(farmerProfile);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingCropId, setEditingCropId] = useState(null);
  const [viewingCrop, setViewingCrop] = useState(null);
  const [passportCrop, setPassportCrop] = useState(null);
  const [cropToDelete, setCropToDelete] = useState(null);
  const [cropForm, setCropForm] = useState(EMPTY_CROP);
  const [cropError, setCropError] = useState('');
  const [savingCrop, setSavingCrop] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [verLoading, setVerLoading] = useState(false);
  const [verMsg, setVerMsg] = useState('');
  const [verErr, setVerErr] = useState('');

  const openAddModal = () => {
    setQuickAddOpen(true);
  };

  const openDetailedAdd = () => {
    setEditingCropId(null);
    setCropForm(EMPTY_CROP);
    setCropError('');
    setCropModalOpen(true);
  };

  const openEditModal = (crop) => {
    setEditingCropId(crop.id);
    setCropForm({
      cropName: crop.cropName,
      category: crop.category,
      harvestDate: crop.harvestDate,
      harvestedQtyKg: String(crop.harvestedQtyKg),
      committedQtyKg: String(crop.committedQtyKg || 0),
      availableQtyKg: String(crop.availableQtyKg),
      unit: crop.unit || 'kg',
      sellingPricePerKg: String(crop.sellingPricePerKg),
      estimatedProductionCost:
        crop.estimatedProductionCost !== null && crop.estimatedProductionCost !== undefined
          ? String(crop.estimatedProductionCost)
          : '',
      status: crop.status,
      description: crop.description || '',
    });
    setCropError('');
    setCropModalOpen(true);
  };

  const handleSaveCrop = async (e) => {
    e.preventDefault();
    const harvested = Number(cropForm.harvestedQtyKg);
    const committed = Number(cropForm.committedQtyKg) || 0;
    const available = Number(cropForm.availableQtyKg);
    const price = Number(cropForm.sellingPricePerKg);

    if (!cropForm.cropName.trim() || !cropForm.harvestedQtyKg || !cropForm.availableQtyKg || !cropForm.sellingPricePerKg) {
      setCropError('Please enter crop name, harvested quantity, available quantity, and price.');
      return;
    }
    if (harvested < 0 || committed < 0 || available < 0 || price < 0) {
      setCropError('Quantities and prices cannot be negative.');
      return;
    }
    if (committed > harvested) {
      setCropError('Committed / sold quantity cannot exceed harvested quantity.');
      return;
    }
    if (available + committed > harvested) {
      setCropError('Available quantity plus committed quantity cannot exceed harvested quantity.');
      return;
    }

    const payload = {
      cropName: cropForm.cropName.trim(),
      category: cropForm.category,
      harvestDate: cropForm.harvestDate,
      harvestedQtyKg: harvested,
      committedQtyKg: committed,
      availableQtyKg: available,
      unit: cropForm.unit,
      sellingPricePerKg: price,
      estimatedProductionCost:
        cropForm.estimatedProductionCost !== '' && cropForm.estimatedProductionCost !== undefined
          ? Math.max(0, Number(cropForm.estimatedProductionCost) || 0)
          : null,
      status: cropForm.status,
      description: cropForm.description.trim(),
    };

    setSavingCrop(true);
    setCropError('');
    try {
      if (editingCropId) {
        await updateCrop(editingCropId, payload);
      } else {
        await addCrop(payload);
      }
      setCropModalOpen(false);
    } catch (err) {
      setCropError(err.message || 'Unable to save crop record.');
    } finally {
      setSavingCrop(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    if (!profileForm.fullName.trim() || !profileForm.location.trim()) {
      setProfileError('Name and farm location are required.');
      return;
    }
    try {
      await saveFarmerProfile({
        fullName: profileForm.fullName.trim(),
        location: profileForm.location.trim(),
        farmName: profileForm.farmName.trim(),
        farmSizeAcres: Number(profileForm.farmSizeAcres) || 0,
        phone: profileForm.phone.trim(),
      });
      setEditingProfile(false);
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err) {
      setProfileError(err.message || 'Unable to update farmer profile.');
    }
  };

  const handleVerificationSubmit = async () => {
    setVerLoading(true);
    setVerErr('');
    setVerMsg('');
    try {
      await submitFarmerVerification(selectedFile || 'Optional Kisan Card / Farm Record');
      setVerMsg('Optional verification submitted (Status: Pending).');
      setSelectedFile(null);
    } catch (err) {
      setVerErr(err.message || 'Failed to submit optional verification.');
    } finally {
      setVerLoading(false);
    }
  };

  const columns = [
    {
      key: 'cropName',
      label: t('myFarm.cropName'),
      render: (r) => (
        <div>
          <p className="font-semibold text-[#0F1F18]">{r.cropName}</p>
          <p className="text-xs text-[#64748B]">{r.category}</p>
        </div>
      ),
    },
    { key: 'harvestDate', label: t('myFarm.harvestDate'), render: (r) => formatDate(r.harvestDate) },
    {
      key: 'harvestedQtyKg',
      label: t('myFarm.harvestedQty'),
      render: (r) => `${new Intl.NumberFormat('en-IN').format(r.harvestedQtyKg)} ${r.unit || 'kg'}`,
    },
    {
      key: 'availableQtyKg',
      label: t('myFarm.availableQty'),
      render: (r) => `${new Intl.NumberFormat('en-IN').format(r.availableQtyKg)} ${r.unit || 'kg'}`,
    },
    {
      key: 'sellingPricePerKg',
      label: t('myFarm.sellingPrice'),
      render: (r) => `${formatCurrency(r.sellingPricePerKg)} / ${r.unit || 'kg'}`,
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (r) => (
        <select
          value={r.status}
          onChange={async (e) => {
            try {
              await updateCrop(r.id, { status: e.target.value });
            } catch {
              // Error banner handles API errors if needed
            }
          }}
          aria-label={`Update availability status for ${r.cropName}`}
          className="rounded-lg border border-[#0F1F18]/15 bg-white px-2 py-1 text-xs font-medium text-[#0F1F18] focus:border-[#173F2A] focus:outline-none"
        >
          {CROP_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewingCrop(r)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#0F1F18]/70 hover:bg-[#F6F8F5] hover:text-[#0F1F18]"
            aria-label={t('myFarm.viewCrop').replace('{crop}', r.cropName)}
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPassportCrop(r)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#173F2A] hover:bg-[#D1FAE5]/50"
            aria-label={`${t('farmerDashboard.openPassport')} — ${r.cropName}`}
            title={t('farmerDashboard.openPassport')}
          >
            <BadgeCheck className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(r)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#173F2A] hover:bg-[#D1FAE5]/50"
            aria-label={t('myFarm.editCrop').replace('{crop}', r.cropName)}
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setCropToDelete(r)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#B91C1C] hover:bg-[#FEF2F2]"
            aria-label={t('myFarm.deleteCrop').replace('{crop}', r.cropName)}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('myFarm.title')}
        subtitle={t('myFarm.subtitle')}
        actions={
          <>
            <button type="button" onClick={openAddModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              <span>{t('quickAdd.title')}</span>
            </button>
            <button type="button" onClick={openDetailedAdd} className="btn-secondary text-xs">
              {t('myFarm.addCrop')}
            </button>
          </>
        }
      />

      {dataError && <ErrorState message={dataError} onRetry={syncFromBackend} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 surface-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#0F1F18]">{t('myFarm.profileSection')}</h2>
            <button
              type="button"
              onClick={() => {
                setProfileForm(farmerProfile);
                setProfileError('');
                setEditingProfile((v) => !v);
              }}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              {editingProfile ? t('common.cancel') : t('common.edit')}
            </button>
          </div>

          {profileSuccess && (
            <p className="text-xs font-medium text-[#173F2A]">
              Farmer profile saved{isAuthenticated ? ' to MongoDB' : ' in local demo state'}.
            </p>
          )}
          {profileError && (
            <p className="text-xs font-medium text-[#B91C1C]">{profileError}</p>
          )}

          {!editingProfile ? (
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D1FAE5]/60 text-[#173F2A] shrink-0 border border-[#34D399]/40">
                <User className="h-7 w-7" />
              </div>
              <div className="grid gap-2 sm:grid-cols-2 flex-1 text-xs sm:text-sm">
                <p>
                  <span className="font-semibold">{t('ui.nameLabel')}:</span> {farmerProfile.fullName}
                </p>
                <p>
                  <span className="font-semibold">{t('ui.locationLabel')}:</span> {farmerProfile.location}
                </p>
                <p>
                  <span className="font-semibold">{t('ui.farmNameLabel')}:</span> {farmerProfile.farmName}
                </p>
                <p>
                  <span className="font-semibold">{t('ui.farmSizeLabel')}:</span> {farmerProfile.farmSizeAcres} acres
                </p>
                <p>
                  <span className="font-semibold">{t('ui.phoneLabel')}:</span> {farmerProfile.phone}
                </p>
                <p>
                  <span className="font-semibold">{t('ui.emailLabel')}:</span> {farmerProfile.email}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="grid gap-3 sm:grid-cols-2">
              <FormField label={t('auth.fullName')} htmlFor="pf-name" required>
                <input
                  id="pf-name"
                  type="text"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="input-base"
                />
              </FormField>
              <FormField label={t('auth.location')} htmlFor="pf-loc" required>
                <input
                  id="pf-loc"
                  type="text"
                  value={profileForm.location}
                  onChange={(e) => setProfileForm((p) => ({ ...p, location: e.target.value }))}
                  className="input-base"
                />
              </FormField>
              <FormField label="Farm Name" htmlFor="pf-farm">
                <input
                  id="pf-farm"
                  type="text"
                  value={profileForm.farmName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, farmName: e.target.value }))}
                  className="input-base"
                />
              </FormField>
              <FormField label="Farm Size (Acres)" htmlFor="pf-size">
                <input
                  id="pf-size"
                  type="number"
                  step="0.5"
                  min="0"
                  value={profileForm.farmSizeAcres}
                  onChange={(e) => setProfileForm((p) => ({ ...p, farmSizeAcres: e.target.value }))}
                  className="input-base"
                />
              </FormField>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="submit" className="btn-primary py-2 px-4 text-xs">
                  {t('common.save')}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Optional Verify Farmer Profile */}
        <div className="lg:col-span-5 surface-card p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#173F2A]" />
              <h2 className="text-base font-semibold text-[#0F1F18]">
                Verify Farmer Profile (Optional)
              </h2>
            </div>
            <StatusBadge status={farmerProfile.verificationStatus} />
          </div>

          <p className="text-xs text-[#64748B] leading-relaxed">
            {t('myFarm.verificationNotice')}
          </p>

          {verificationDetails?.submittedAt && (
            <p className="text-xs text-[#0F1F18]/75">
              Last submitted: {formatDate(verificationDetails.submittedAt)}
              {verificationDetails.hasSubmittedDocument ? ' (Private file stored securely)' : ''}
            </p>
          )}

          <div className="rounded-lg border border-[#0F1F18]/10 bg-[#F6F8F5] p-3 text-xs space-y-2">
            <label htmlFor="ver-doc-file" className="block font-medium text-[#0F1F18]">
              Optional Kisan Card Document (PDF / JPG / PNG / WEBP, max 5 MB)
            </label>
            <input
              id="ver-doc-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-[#64748B] file:mr-3 file:rounded-md file:border file:border-[#0F1F18]/20 file:bg-white file:px-3 file:py-1 file:text-xs file:font-medium file:text-[#0F1F18]"
            />
            {selectedFile && (
              <p className="text-xs text-[#173F2A]">Selected: {selectedFile.name}</p>
            )}
          </div>

          {verErr && <p className="text-xs text-[#B91C1C]">{verErr}</p>}
          {verMsg && <p className="text-xs text-[#173F2A] font-medium">{verMsg}</p>}

          <button
            type="button"
            disabled={verLoading}
            onClick={handleVerificationSubmit}
            className="btn-secondary w-full text-xs"
          >
            {verLoading ? 'Submitting...' : t('myFarm.submitDocPlaceholder')}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#0F1F18]">{t('myFarm.cropsSection')}</h2>
          <span className="text-xs text-[#64748B]">
            {isAuthenticated ? 'Synced with MongoDB Atlas' : 'Local demo state'}
          </span>
        </div>

        {dataLoading ? (
          <LoadingState message={t('myFarm.loadingCrops')} />
        ) : farmerCrops.length === 0 ? (
          <div className="surface-card p-6 text-center">
            <p className="text-sm font-semibold text-[#0F1F18]">{t('decide.noCropsTitle')}</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-[#64748B]">{t('decide.noCropsBody')}</p>
            <button type="button" onClick={openAddModal} className="btn-primary mt-4">
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('decide.addFirstCrop')}
            </button>
          </div>
        ) : (
          <>
            {/* Mobile: stacked cards keep every action thumb-reachable. */}
            <div className="space-y-3 sm:hidden">
              {farmerCrops.map((crop) => (
                <article
                  key={crop.id}
                  className="rounded-xl border border-[#0F1F18]/10 bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0F1F18]">{crop.cropName}</p>
                      <p className="text-xs text-[#64748B]">{crop.category}</p>
                    </div>
                    <StatusBadge status={crop.status} />
                  </div>
                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-[#64748B]">{t('myFarm.availableQty')}</dt>
                      <dd className="font-semibold text-[#0F1F18]">
                        {formatQuantity(crop.availableQtyKg)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">{t('myFarm.sellingPrice')}</dt>
                      <dd className="font-semibold text-[#0F1F18]">
                        {formatCurrency(crop.sellingPricePerKg)} / kg
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">{t('myFarm.harvestDate')}</dt>
                      <dd className="font-medium text-[#0F1F18]">{formatDate(crop.harvestDate)}</dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">{t('myFarm.harvestedQty')}</dt>
                      <dd className="font-medium text-[#0F1F18]">
                        {formatQuantity(crop.harvestedQtyKg)}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap items-center gap-1 border-t border-[#0F1F18]/10 pt-2">
                    <button
                      type="button"
                      onClick={() => setViewingCrop(crop)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#0F1F18]/70 hover:bg-[#F6F8F5]"
                      aria-label={t('myFarm.viewCrop').replace('{crop}', crop.cropName)}
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPassportCrop(crop)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#173F2A] hover:bg-[#D1FAE5]/50"
                      aria-label={`${t('farmerDashboard.openPassport')} — ${crop.cropName}`}
                    >
                      <BadgeCheck className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(crop)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#173F2A] hover:bg-[#D1FAE5]/50"
                      aria-label={t('myFarm.editCrop').replace('{crop}', crop.cropName)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCropToDelete(crop)}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#B91C1C] hover:bg-[#FEF2F2]"
                      aria-label={t('myFarm.deleteCrop').replace('{crop}', crop.cropName)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden sm:block">
              <DataTable
                columns={columns}
                rows={farmerCrops}
                emptyTitle={t('decide.noCropsTitle')}
                emptyDescription={t('decide.noCropsBody')}
              />
            </div>
          </>
        )}
      </div>

      {/* Add/Edit Crop Modal */}
      <Modal
        isOpen={cropModalOpen}
        onClose={() => setCropModalOpen(false)}
        title={editingCropId ? t('myFarm.editCrop') : t('myFarm.addCrop')}
        subtitle={
          isAuthenticated
            ? 'Stored securely in MongoDB under your farmer account.'
            : 'Saved in local demo state.'
        }
      >
        <form onSubmit={handleSaveCrop} className="space-y-3.5">
          {cropError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {cropError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t('myFarm.cropName')} htmlFor="mc-name" required>
              <input
                id="mc-name"
                type="text"
                value={cropForm.cropName}
                onChange={(e) => setCropForm((p) => ({ ...p, cropName: e.target.value }))}
                placeholder="e.g., Tomato"
                className="input-base"
              />
            </FormField>

            <FormField label={t('myFarm.category')} htmlFor="mc-cat">
              <select
                id="mc-cat"
                value={cropForm.category}
                onChange={(e) => setCropForm((p) => ({ ...p, category: e.target.value }))}
                className="input-base"
              >
                {CROP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label={t('myFarm.harvestDate')} htmlFor="mc-date">
              <input
                id="mc-date"
                type="date"
                value={cropForm.harvestDate}
                onChange={(e) => setCropForm((p) => ({ ...p, harvestDate: e.target.value }))}
                className="input-base"
              />
            </FormField>

            <FormField label="Unit" htmlFor="mc-unit">
              <select
                id="mc-unit"
                value={cropForm.unit}
                onChange={(e) => setCropForm((p) => ({ ...p, unit: e.target.value }))}
                className="input-base"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label={t('myFarm.harvestedQty')} htmlFor="mc-harv" required>
              <input
                id="mc-harv"
                type="number"
                min="0"
                value={cropForm.harvestedQtyKg}
                onChange={(e) => setCropForm((p) => ({ ...p, harvestedQtyKg: e.target.value }))}
                className="input-base"
              />
            </FormField>

            <FormField label={t('myFarm.committedQty')} htmlFor="mc-comm">
              <input
                id="mc-comm"
                type="number"
                min="0"
                value={cropForm.committedQtyKg}
                onChange={(e) => setCropForm((p) => ({ ...p, committedQtyKg: e.target.value }))}
                className="input-base"
              />
            </FormField>

            <FormField label={t('myFarm.availableQty')} htmlFor="mc-avail" required>
              <input
                id="mc-avail"
                type="number"
                min="0"
                value={cropForm.availableQtyKg}
                onChange={(e) => setCropForm((p) => ({ ...p, availableQtyKg: e.target.value }))}
                className="input-base"
              />
            </FormField>

            <FormField label={t('myFarm.sellingPrice')} htmlFor="mc-price" required>
              <input
                id="mc-price"
                type="number"
                min="0"
                value={cropForm.sellingPricePerKg}
                onChange={(e) => setCropForm((p) => ({ ...p, sellingPricePerKg: e.target.value }))}
                className="input-base"
              />
            </FormField>

            <FormField
              label="Est. Production Cost (₹, optional)"
              htmlFor="mc-prodcost"
              hint="Leave blank if unknown (Negotiation Coach will not invent cost)"
            >
              <input
                id="mc-prodcost"
                type="number"
                min="0"
                value={cropForm.estimatedProductionCost}
                onChange={(e) =>
                  setCropForm((p) => ({ ...p, estimatedProductionCost: e.target.value }))
                }
                placeholder="Optional total lot cost"
                className="input-base"
              />
            </FormField>
          </div>

          <FormField label={t('common.status')} htmlFor="mc-status">
            <select
              id="mc-status"
              value={cropForm.status}
              onChange={(e) => setCropForm((p) => ({ ...p, status: e.target.value }))}
              className="input-base"
            >
              {CROP_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Description (Optional)" htmlFor="mc-desc">
            <textarea
              id="mc-desc"
              rows={2}
              value={cropForm.description}
              onChange={(e) => setCropForm((p) => ({ ...p, description: e.target.value }))}
              className="input-base"
              placeholder="Grade, variety, or storage notes"
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCropModalOpen(false)} className="btn-secondary">
              {t('common.cancel')}
            </button>
            <button type="submit" disabled={savingCrop} className="btn-primary">
              {savingCrop ? 'Saving...' : t('common.save')}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Crop Modal */}
      <Modal
        isOpen={Boolean(viewingCrop)}
        onClose={() => setViewingCrop(null)}
        title={viewingCrop ? `${viewingCrop.cropName} — Crop Lot Details` : ''}
      >
        {viewingCrop && (
          <div className="space-y-2.5 text-sm text-[#0F1F18]">
            <div className="flex justify-between">
              <span className="text-[#64748B]">{t('ui.category')}</span>
              <span className="font-medium">{viewingCrop.category}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">{t('ui.harvestDate')}</span>
              <span className="font-medium">{formatDate(viewingCrop.harvestDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">{t('ui.harvested')}</span>
              <span className="font-medium">
                {viewingCrop.harvestedQtyKg} {viewingCrop.unit || 'kg'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">{t('ui.committedSold')}</span>
              <span className="font-medium">
                {viewingCrop.committedQtyKg || 0} {viewingCrop.unit || 'kg'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">{t('ui.availableUnsold')}</span>
              <span className="font-semibold text-[#173F2A]">
                {viewingCrop.availableQtyKg} {viewingCrop.unit || 'kg'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">{t('ui.expectedSellingPrice')}</span>
              <span className="font-semibold">
                {formatCurrency(viewingCrop.sellingPricePerKg)} / {viewingCrop.unit || 'kg'}
              </span>
            </div>
            {viewingCrop.description && (
              <p className="text-xs text-[#64748B] border-t border-[#0F1F18]/10 pt-2">
                {viewingCrop.description}
              </p>
            )}
            <div className="flex justify-between items-center pt-1">
              <span className="text-[#64748B]">{t('ui.status')}</span>
              <StatusBadge status={viewingCrop.status} />
            </div>
            <button
              type="button"
              onClick={() => {
                setPassportCrop(viewingCrop);
                setViewingCrop(null);
              }}
              className="btn-secondary mt-2 w-full text-xs"
            >
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              {t('farmerDashboard.openPassport')}
            </button>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={Boolean(cropToDelete)}
        onClose={() => setCropToDelete(null)}
        onConfirm={async () => {
          if (cropToDelete) {
            await deleteCrop(cropToDelete.id);
          }
        }}
        title={t('myFarm.deleteConfirmTitle')}
        message={
          cropToDelete
            ? `${t('myFarm.deleteConfirmMsg')} (${cropToDelete.cropName} — ${formatQuantity(cropToDelete.availableQtyKg)})`
            : t('myFarm.deleteConfirmMsg')
        }
        confirmLabel={t('common.delete')}
      />

      <QualityPassport crop={passportCrop} onClose={() => setPassportCrop(null)} />
      <HarvestQuickAdd isOpen={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
}

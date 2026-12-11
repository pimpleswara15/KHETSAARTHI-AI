import { useState } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { API_CONFIG } from '../../services/apiConfig';
import { apiRequest } from '../../services/apiClient';
import PageHeader from '../../components/common/PageHeader';
import DemoBanner from '../../components/common/DemoBanner';
import FormField from '../../components/common/FormField';

export default function BuyerProfilePage() {
  const { t } = useTranslation();
  const { isAuthenticated, token } = useAuth();
  const { buyerProfile, setBuyerProfile } = useAppData();
  useDocumentTitle(t('buyerPortal.profileTitle'));

  const [form, setForm] = useState({
    ...buyerProfile,
    preferredCropsText: (buyerProfile.preferredCrops || []).join(', '),
  });
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError('');
    const parsedCrops = form.preferredCropsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (isAuthenticated) {
        await apiRequest(API_CONFIG.endpoints.buyer.profile, {
          method: 'PUT',
          token,
          body: {
            businessName: form.businessName,
            businessType: form.businessType,
            businessLocation: form.location,
            interestedCrops: parsedCrops,
            requiredQuantity: Number(form.requiredMonthlyKg) || 0,
          },
        });
      }
      setBuyerProfile((prev) => ({
        ...prev,
        businessName: form.businessName,
        contactPerson: form.contactPerson,
        phone: form.phone,
        email: form.email,
        businessType: form.businessType,
        location: form.location,
        requiredMonthlyKg: Number(form.requiredMonthlyKg) || 0,
        preferredCrops: parsedCrops,
        description: form.description,
      }));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setSaveError(err.message || 'Unable to update buyer profile.');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title={t('buyerPortal.profileTitle')}
        subtitle={t('buyerPortal.profileSubtitle')}
      />
      <DemoBanner />

      <form onSubmit={handleSubmit} className="surface-card p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t('auth.businessName')} htmlFor="bp-biz">
            <input
              id="bp-biz"
              type="text"
              value={form.businessName}
              onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))}
              className="input-base"
            />
          </FormField>
          <FormField label={t('auth.contactPerson')} htmlFor="bp-person">
            <input
              id="bp-person"
              type="text"
              value={form.contactPerson}
              onChange={(e) => setForm((p) => ({ ...p, contactPerson: e.target.value }))}
              className="input-base"
            />
          </FormField>
          <FormField label={t('auth.businessType')} htmlFor="bp-type">
            <input
              id="bp-type"
              type="text"
              value={form.businessType}
              onChange={(e) => setForm((p) => ({ ...p, businessType: e.target.value }))}
              className="input-base"
            />
          </FormField>
          <FormField label={t('auth.location')} htmlFor="bp-loc">
            <input
              id="bp-loc"
              type="text"
              value={form.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              className="input-base"
            />
          </FormField>
          <FormField label={t('auth.phone')} htmlFor="bp-phone">
            <input
              id="bp-phone"
              type="text"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="input-base"
            />
          </FormField>
          <FormField label={t('buyerPortal.monthlyRequirement')} htmlFor="bp-req">
            <input
              id="bp-req"
              type="number"
              min="0"
              value={form.requiredMonthlyKg}
              onChange={(e) => setForm((p) => ({ ...p, requiredMonthlyKg: e.target.value }))}
              className="input-base"
            />
          </FormField>
        </div>

        <FormField
          label={t('buyerPortal.preferredCrops')}
          htmlFor="bp-crops"
          hint="Comma-separated crop names"
        >
          <input
            id="bp-crops"
            type="text"
            value={form.preferredCropsText}
            onChange={(e) => setForm((p) => ({ ...p, preferredCropsText: e.target.value }))}
            className="input-base"
          />
        </FormField>

        <FormField label="Business Summary" htmlFor="bp-desc">
          <textarea
            id="bp-desc"
            rows={3}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="input-base"
          />
        </FormField>

        <div className="flex items-center justify-between pt-2">
          {saveError ? (
            <span className="text-xs font-medium text-[#B91C1C]">{saveError}</span>
          ) : saved ? (
            <span className="text-xs font-medium text-[#173F2A]">
              {isAuthenticated ? 'Saved to MongoDB.' : 'Updated in demo state.'}
            </span>
          ) : (
            <span />
          )}
          <button type="submit" className="btn-primary">
            {t('common.save')}
          </button>
        </div>
      </form>
    </div>
  );
}

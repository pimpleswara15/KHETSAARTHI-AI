import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import FormField from '../../components/common/FormField';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth } from '../../context/AuthContext';

const BUSINESS_TYPES = ['Grocery Shop', 'Wholesale Buyer'];

export default function BuyerRegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { registerUser } = useAuth();
  useDocumentTitle(t('auth.buyerRegisterTitle'));

  const [form, setForm] = useState({
    businessName: '',
    contactPerson: '',
    phone: '',
    email: '',
    businessType: BUSINESS_TYPES[0],
    location: '',
    preferredCrops: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (serverError) setServerError('');
  };

  const validate = () => {
    const next = {};
    if (!form.businessName.trim()) next.businessName = t('auth.validationRequired');
    if (!form.contactPerson.trim()) next.contactPerson = t('auth.validationRequired');
    if (!/^\d{10}$/.test(form.phone.replace(/\D/g, ''))) next.phone = t('auth.validationPhone');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = t('auth.validationEmail');
    if (!form.location.trim()) next.location = t('auth.validationRequired');
    if (form.password.length < 6) next.password = t('auth.validationPassword');
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    const cropsArr = form.preferredCrops
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setIsSubmitting(true);
    try {
      await registerUser({
        role: 'buyer',
        name: form.contactPerson.trim(),
        email: form.email.trim(),
        mobile: form.phone.replace(/\D/g, ''),
        password: form.password,
        confirmPassword: form.confirmPassword,
        businessName: form.businessName.trim(),
        businessType: form.businessType,
        businessLocation: form.location.trim(),
        interestedCrops: cropsArr,
      });
      navigate('/buyer/dashboard', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Buyer registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#0F1F18]/10 bg-white p-6 sm:p-8 shadow-[0_8px_28px_rgba(15,31,24,0.06)] space-y-5">
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
          Buyer Discovery Setup
        </span>
        <h1 className="mt-1 text-2xl font-bold text-[#0F1F18]">{t('auth.buyerRegisterTitle')}</h1>
        <p className="mt-1 text-xs text-[#94A3B8]">{t('auth.buyerRegisterSubtitle')}</p>
      </div>

      {serverError && (
        <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={t('auth.businessName')} htmlFor="breg-biz" error={errors.businessName} required>
            <input
              id="breg-biz"
              type="text"
              value={form.businessName}
              onChange={handleChange('businessName')}
              placeholder="Annapurna Fresh Mart"
              className="input-base"
            />
          </FormField>

          <FormField label={t('auth.contactPerson')} htmlFor="breg-contact" error={errors.contactPerson} required>
            <input
              id="breg-contact"
              type="text"
              value={form.contactPerson}
              onChange={handleChange('contactPerson')}
              placeholder="Suresh Kulkarni"
              className="input-base"
            />
          </FormField>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={t('auth.phone')} htmlFor="breg-phone" error={errors.phone} required>
            <input
              id="breg-phone"
              type="tel"
              value={form.phone}
              onChange={handleChange('phone')}
              placeholder="9765088210"
              className="input-base"
            />
          </FormField>

          <FormField label={t('auth.businessType')} htmlFor="breg-type" required>
            <select
              id="breg-type"
              value={form.businessType}
              onChange={handleChange('businessType')}
              className="input-base"
            >
              {BUSINESS_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={t('auth.email')} htmlFor="breg-email" error={errors.email} required>
            <input
              id="breg-email"
              type="email"
              value={form.email}
              onChange={handleChange('email')}
              placeholder="buying@annapurnamart.com"
              className="input-base"
            />
          </FormField>

          <FormField label={t('auth.location')} htmlFor="breg-location" error={errors.location} required>
            <input
              id="breg-location"
              type="text"
              value={form.location}
              onChange={handleChange('location')}
              placeholder="Pune, Maharashtra"
              className="input-base"
            />
          </FormField>
        </div>

        <FormField
          label="Interested Crops (Optional)"
          htmlFor="breg-crops"
          hint="e.g., Tomato, Onion, Spinach"
        >
          <input
            id="breg-crops"
            type="text"
            value={form.preferredCrops}
            onChange={handleChange('preferredCrops')}
            placeholder="Tomato, Onion, Spinach"
            className="input-base"
          />
        </FormField>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={t('auth.password')} htmlFor="breg-password" error={errors.password} required>
            <div className="relative">
              <input
                id="breg-password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handleChange('password')}
                placeholder="Min 6 chars"
                className="input-base pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#0F1F18]"
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FormField>

          <FormField
            label="Confirm Password"
            htmlFor="breg-confirm"
            error={errors.confirmPassword}
            required
          >
            <input
              id="breg-confirm"
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              placeholder="Re-enter password"
              className="input-base"
            />
          </FormField>
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t('ui.creatingBuyerAccount')}</span>
            </>
          ) : (
            <span>{t('landing.ctaBuyerRegister')}</span>
          )}
        </button>
      </form>

      <div className="border-t border-[#0F1F18]/10 pt-4 text-xs text-center text-[#94A3B8]">
        {t('auth.alreadyAccount')}{' '}
        <Link to="/login" className="font-semibold text-[#173F2A] hover:underline">
          {t('nav.login')}
        </Link>
      </div>
    </div>
  );
}

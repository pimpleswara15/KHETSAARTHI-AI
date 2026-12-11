import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import FormField from '../../components/common/FormField';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth } from '../../context/AuthContext';
import { LANGUAGES } from '../../i18n';

export default function RegisterPage() {
  const { language, setLanguage, t } = useTranslation();
  const navigate = useNavigate();
  const { registerUser } = useAuth();
  useDocumentTitle(t('auth.farmerRegisterTitle'));

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    farmName: '',
    location: '',
    preferredLanguage: language || 'en',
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
    if (!form.fullName.trim()) next.fullName = t('auth.validationRequired');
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

    setIsSubmitting(true);
    try {
      await registerUser({
        role: 'farmer',
        name: form.fullName.trim(),
        email: form.email.trim(),
        mobile: form.phone.replace(/\D/g, ''),
        password: form.password,
        confirmPassword: form.confirmPassword,
        farmLocation: form.location.trim(),
        farmName: form.farmName.trim(),
        preferredLanguage: form.preferredLanguage,
      });
      setLanguage(form.preferredLanguage);
      navigate('/farmer/dashboard', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#0F1F18]/10 bg-white p-6 sm:p-8 shadow-[0_8px_28px_rgba(15,31,24,0.06)] space-y-5">
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F59E0B]">
          Farmer Workspace Setup
        </span>
        <h1 className="mt-1 text-2xl font-bold text-[#0F1F18]">{t('auth.farmerRegisterTitle')}</h1>
        <p className="mt-1 text-xs text-[#94A3B8]">{t('auth.farmerRegisterSubtitle')}</p>
      </div>

      {serverError && (
        <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={t('auth.fullName')} htmlFor="reg-fullname" error={errors.fullName} required>
            <input
              id="reg-fullname"
              type="text"
              value={form.fullName}
              onChange={handleChange('fullName')}
              placeholder="Ramesh Deshmukh"
              className="input-base"
            />
          </FormField>

          <FormField label={t('auth.phone')} htmlFor="reg-phone" error={errors.phone} required>
            <input
              id="reg-phone"
              type="tel"
              value={form.phone}
              onChange={handleChange('phone')}
              placeholder="9823041290"
              className="input-base"
            />
          </FormField>
        </div>

        <FormField label={t('auth.email')} htmlFor="reg-email" error={errors.email} required>
          <input
            id="reg-email"
            type="email"
            value={form.email}
            onChange={handleChange('email')}
            placeholder="farmer@example.com"
            className="input-base"
          />
        </FormField>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={t('auth.location')} htmlFor="reg-location" error={errors.location} required>
            <input
              id="reg-location"
              type="text"
              value={form.location}
              onChange={handleChange('location')}
              placeholder="Nashik, Maharashtra"
              className="input-base"
            />
          </FormField>

          <FormField label={t('settings.languagePref')} htmlFor="reg-lang">
            <select
              id="reg-lang"
              value={form.preferredLanguage}
              onChange={handleChange('preferredLanguage')}
              className="input-base"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel} ({l.label})
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField label="Farm Name (Optional)" htmlFor="reg-farm">
          <input
            id="reg-farm"
            type="text"
            value={form.farmName}
            onChange={handleChange('farmName')}
            placeholder="Sahyadri Plot"
            className="input-base"
          />
        </FormField>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField label={t('auth.password')} htmlFor="reg-password" error={errors.password} required>
            <div className="relative">
              <input
                id="reg-password"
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
            htmlFor="reg-confirm"
            error={errors.confirmPassword}
            required
          >
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              placeholder="Re-enter password"
              className="input-base"
            />
          </FormField>
        </div>

        <div className="rounded-xl bg-[#F6F8F5] px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-[#0F1F18]/80">
          <ShieldCheck className="h-4 w-4 text-[#173F2A] shrink-0 mt-0.5" />
          <span>{t('authRedesign.noMandatoryCard')}</span>
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t('ui.creatingFarmerAccount')}</span>
            </>
          ) : (
            <span>{t('landing.ctaRegister')}</span>
          )}
        </button>
      </form>

      <div className="border-t border-[#0F1F18]/10 pt-4 text-xs text-center space-y-1.5 text-[#94A3B8]">
        <p>
          {t('auth.alreadyAccount')}{' '}
          <Link to="/login" className="font-semibold text-[#173F2A] hover:underline">
            {t('nav.login')}
          </Link>
        </p>
        <p>
          {t('auth.needBuyerAccount')}{' '}
          <Link to="/buyer/register" className="font-semibold text-[#173F2A] hover:underline">
            {t('landing.ctaBuyerRegister')}
          </Link>
        </p>
      </div>
    </div>
  );
}

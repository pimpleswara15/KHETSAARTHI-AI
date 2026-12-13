import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Shield, Sprout, Store, Zap } from 'lucide-react';
import FormField from '../../components/common/FormField';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth } from '../../context/AuthContext';
import { userSafeMessage } from '../../services/errorMessages';

// Remembers the role chosen for a real sign-in. Older builds stored this under a
// "demo role" name, which was misleading: the demo session lives elsewhere.
const LOGIN_ROLE_STORAGE_KEY = 'ks_last_login_role';
const LEGACY_LOGIN_ROLE_STORAGE_KEY = 'ks_demo_role';
const KNOWN_ROLES = ['farmer', 'buyer', 'admin'];

function readStoredLoginRole() {
  try {
    const stored =
      localStorage.getItem(LOGIN_ROLE_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_LOGIN_ROLE_STORAGE_KEY);
    return KNOWN_ROLES.includes(stored) ? stored : 'farmer';
  } catch {
    return 'farmer';
  }
}

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { loginUser, enterOfflineDemo, authError } = useAuth();
  useDocumentTitle(t('nav.login'));

  const [loginRole, setLoginRole] = useState(readStoredLoginRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formBanner, setFormBanner] = useState('');

  const validate = () => {
    const next = {};
    const val = email.trim();
    if (!val) next.email = t('auth.validationRequired');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      next.email = t('auth.validationEmail');
    }

    if (!password) next.password = t('auth.validationRequired');
    else if (password.length < 6) next.password = t('auth.validationPassword');

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const redirectByRole = (role) => {
    const from = location.state?.from;
    if (from && from.startsWith(`/${role}`)) {
      navigate(from, { replace: true });
      return;
    }
    if (role === 'buyer') navigate('/buyer/dashboard', { replace: true });
    else if (role === 'admin') navigate('/admin/dashboard', { replace: true });
    else navigate('/farmer/decide', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormBanner('');
    if (!validate()) {
      setFormBanner(t('auth.checkFields'));
      return;
    }

    setIsSubmitting(true);
    try {
      if (rememberMe) {
        localStorage.setItem(LOGIN_ROLE_STORAGE_KEY, loginRole);
        localStorage.removeItem(LEGACY_LOGIN_ROLE_STORAGE_KEY);
      } else {
        localStorage.removeItem(LOGIN_ROLE_STORAGE_KEY);
        localStorage.removeItem(LEGACY_LOGIN_ROLE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }

    try {
      const data = await loginUser({
        email: email.trim(),
        password,
        role: loginRole,
      });
      redirectByRole(data.user.role);
    } catch (err) {
      setFormBanner(userSafeMessage(err.message, t('auth.signInFailed')));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOfflineDemo = (role) => {
    enterOfflineDemo(role);
    if (role === 'buyer') navigate('/buyer/dashboard');
    else if (role === 'admin') navigate('/admin/dashboard');
    else navigate('/farmer/decide');
  };

  const displayedError = formBanner || authError;

  return (
    <div className="rounded-2xl border border-[#2D4838]/10 bg-white p-6 sm:p-8 shadow-[0_8px_28px_rgba(15,31,24,0.06)] space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[#2D4838]">{t('authRedesign.welcomeHeading')}</h1>
        <p className="text-xs sm:text-sm text-[#5E6B5F]">{t('authRedesign.welcomeSub')}</p>
      </div>

      {/* Judge demo entry — the fastest path into a working cockpit */}
      <div className="rounded-2xl border border-[#e27d60]/40 bg-[#fbf4ec] p-3.5">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-[#a9522f]" aria-hidden="true" />
          <p className="text-xs font-bold text-[#8a3d26]">{t('demo.judgeMode')}</p>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#8a3d26]/80">
          {t('auth.offlinePreviewNote')}
        </p>
        <button
          type="button"
          onClick={() => handleOfflineDemo('farmer')}
          className="btn-champagne mt-2.5 w-full min-h-[48px] text-sm"
        >
          <Sprout className="h-4 w-4" aria-hidden="true" />
          {t('demo.start')}
        </button>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleOfflineDemo('buyer')}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#a9522f]/30 bg-white px-2 text-xs font-semibold text-[#8a3d26] hover:bg-[#f7dcd1]"
          >
            <Store className="h-3.5 w-3.5" aria-hidden="true" />
            {t('common.buyer')} · {t('demo.label')}
          </button>
          <button
            type="button"
            onClick={() => handleOfflineDemo('admin')}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#a9522f]/30 bg-white px-2 text-xs font-semibold text-[#8a3d26] hover:bg-[#f7dcd1]"
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            {t('common.admin')}
          </button>
        </div>
      </div>

      {/* Role Selection */}
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5E6B5F]">{t('auth.selectRole')}</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            {
              id: 'farmer',
              label: t('authRedesign.roleFarmer'),
              sub: t('ui.roleSubCrops'),
              icon: Sprout,
            },
            {
              id: 'buyer',
              label: t('authRedesign.roleBuyer'),
              sub: t('ui.roleSubProduce'),
              icon: Store,
            },
            {
              id: 'admin',
              label: t('common.admin'),
              sub: t('ui.roleSubReview'),
              icon: Shield,
            },
          ].map((role) => {
            const Icon = role.icon;
            const active = loginRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setLoginRole(role.id)}
                className={`rounded-xl border p-2.5 text-left transition-all flex items-start gap-2 ${
                  active
                    ? 'border-[#2D4838] bg-[#D9E7DC]/45'
                    : 'border-[#2D4838]/12 bg-[#F3EDE2]/50 hover:bg-[#F3EDE2]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 mt-0.5 shrink-0 ${
                    active ? 'text-[#2D4838]' : 'text-[#5E6B5F]'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2D4838] truncate">{role.label}</p>
                  <p className="text-xs text-[#5E6B5F] truncate">{role.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {displayedError && (
        <div className="rounded-lg border border-[#E3A392] bg-[#F9EAE4] px-3.5 py-2.5 text-xs text-[#A83324]">
          {displayedError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField label={t('auth.email')} htmlFor="login-email" error={errors.email} required>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((p) => ({ ...p, email: '' }));
            }}
            placeholder={
              loginRole === 'buyer'
                ? 'annapurna.demo@khetsaarthi.test'
                : loginRole === 'admin'
                ? 'admin.demo@khetsaarthi.test'
                : 'ramesh.demo@khetsaarthi.test'
            }
            className="input-base"
          />
        </FormField>

        <FormField label={t('auth.password')} htmlFor="login-password" error={errors.password} required>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: '' }));
              }}
              placeholder={t('ui.minPassword')}
              className="input-base pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-lg p-1 text-[#5E6B5F] hover:text-[#2D4838]"
              aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-[#2D4838]/80 cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="accent-[#2D4838]"
            />
            <span>{t('authRedesign.rememberMe')}</span>
          </label>
          <span className="text-xs text-[#5E6B5F]">{t('auth.demoEntryHint')}</span>
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t('common.loading')}</span>
            </>
          ) : (
            <span>
              {t('auth.signInAs')} ·{' '}
              {loginRole === 'buyer'
                ? t('authRedesign.roleBuyer')
                : loginRole === 'admin'
                ? t('common.admin')
                : t('authRedesign.roleFarmer')}
            </span>
          )}
        </button>
      </form>

      <div className="border-t border-[#2D4838]/10 pt-4 flex flex-col gap-1.5 text-xs text-center text-[#5E6B5F]">
        <p>
          {t('auth.needFarmerAccount')}{' '}
          <Link to="/register" className="inline-flex min-h-[44px] items-center font-semibold text-[#2D4838] hover:underline">
            {t('landing.ctaRegister')}
          </Link>
        </p>
        <p>
          {t('auth.needBuyerAccount')}{' '}
          <Link to="/buyer/register" className="inline-flex min-h-[44px] items-center font-semibold text-[#2D4838] hover:underline">
            {t('landing.ctaBuyerRegister')}
          </Link>
        </p>
      </div>
    </div>
  );
}

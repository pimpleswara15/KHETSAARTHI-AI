import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Sprout, X, Zap } from 'lucide-react';
import LanguageSelector from '../common/LanguageSelector';
import { useTranslation } from '../../hooks/useTranslation';
import { useAuth } from '../../context/AuthContext';

export default function Header() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { enterOfflineDemo } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `border-b-2 pb-1 transition-colors ${
      isActive
        ? 'border-[#e27d60] text-[#f3ede2] font-semibold'
        : 'border-transparent text-[#f3ede2]/75 hover:text-[#f3ede2]'
    }`;

  const startDemo = () => {
    setMobileOpen(false);
    enterOfflineDemo('farmer');
    navigate('/farmer/decide');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1e3227]/40 bg-[#2d4838] text-[#f3ede2] backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f3ede2] text-[#2d4838]">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-[#f3ede2]">
              KhetSaarthi AI
            </span>
            <span className="block text-xs font-medium text-[#d9e7dc]">
              {t('brand.poweredBy')}
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          <NavLink to="/" end className={navLinkClass}>
            {t('nav.home')}
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            {t('nav.about')}
          </NavLink>
          <NavLink to="/features" className={navLinkClass}>
            {t('nav.features')}
          </NavLink>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <LanguageSelector compact />
          <button
            type="button"
            onClick={startDemo}
            className="btn-secondary py-2 px-3.5 text-sm"
          >
            <Zap className="h-4 w-4" aria-hidden="true" />
            <span className="hidden lg:inline">{t('demo.judgeMode')}</span>
            <span className="lg:hidden">{t('common.demoBadge')}</span>
          </button>
          <Link to="/login" className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-[#f3ede2] transition-colors hover:bg-white/10">
            {t('nav.login')}
          </Link>
          <Link to="/register" className="btn-primary py-2 px-4 text-sm">
            {t('nav.getStarted')}
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <LanguageSelector compact />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="min-h-[44px] min-w-[44px] rounded-lg border border-[#f3ede2]/30 p-2 text-[#f3ede2]"
            aria-label={t('common.openMenu')}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#1e3227]/40 bg-[#2d4838] px-4 py-4 md:hidden space-y-3">
          <nav className="flex flex-col gap-1 text-sm font-medium text-[#f3ede2]">
            <Link to="/" onClick={() => setMobileOpen(false)} className="min-h-[44px] rounded-lg px-3 py-2.5 hover:bg-white/10">
              {t('nav.home')}
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="min-h-[44px] rounded-lg px-3 py-2.5 hover:bg-white/10">
              {t('nav.about')}
            </Link>
            <Link to="/features" onClick={() => setMobileOpen(false)} className="min-h-[44px] rounded-lg px-3 py-2.5 hover:bg-white/10">
              {t('nav.features')}
            </Link>
          </nav>
          <button type="button" onClick={startDemo} className="btn-secondary w-full min-h-[48px]">
            <Zap className="h-4 w-4" aria-hidden="true" />
            {t('demo.start')}
          </button>
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#f3ede2]/15">
            <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary text-center">
              {t('nav.login')}
            </Link>
            <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary text-center">
              {t('nav.getStarted')}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

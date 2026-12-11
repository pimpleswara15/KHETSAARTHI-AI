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
    `transition-colors ${
      isActive ? 'text-[#173f2a] font-semibold' : 'text-[#0f1f18]/75 hover:text-[#0f1f18]'
    }`;

  const startDemo = () => {
    setMobileOpen(false);
    enterOfflineDemo('farmer');
    navigate('/farmer/dashboard');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#0f1f18]/10 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#173f2a] text-white">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-[#0f1f18]">
              KhetSaarthi AI
            </span>
            <span className="block text-[11px] font-medium text-[#b45309]">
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
            className="btn-champagne py-2 px-3.5 text-sm"
          >
            <Zap className="h-4 w-4" aria-hidden="true" />
            <span className="hidden lg:inline">{t('demo.judgeMode')}</span>
            <span className="lg:hidden">{t('common.demoBadge')}</span>
          </button>
          <Link to="/login" className="btn-secondary py-2 px-3.5 text-sm">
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
            className="min-h-[44px] min-w-[44px] rounded-lg border border-[#0f1f18]/15 p-2 text-[#0f1f18]"
            aria-label={t('common.openMenu')}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#0f1f18]/10 bg-white px-4 py-4 md:hidden space-y-3">
          <nav className="flex flex-col gap-1 text-sm font-medium text-[#0f1f18]">
            <Link to="/" onClick={() => setMobileOpen(false)} className="min-h-[44px] rounded-lg px-3 py-2.5 hover:bg-[#f6f8f5]">
              {t('nav.home')}
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="min-h-[44px] rounded-lg px-3 py-2.5 hover:bg-[#f6f8f5]">
              {t('nav.about')}
            </Link>
            <Link to="/features" onClick={() => setMobileOpen(false)} className="min-h-[44px] rounded-lg px-3 py-2.5 hover:bg-[#f6f8f5]">
              {t('nav.features')}
            </Link>
          </nav>
          <button type="button" onClick={startDemo} className="btn-champagne w-full min-h-[48px]">
            <Zap className="h-4 w-4" aria-hidden="true" />
            {t('demo.start')}
          </button>
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#0f1f18]/10">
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

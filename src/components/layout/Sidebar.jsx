import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Sprout, X, LogOut } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import LanguageSelector from '../common/LanguageSelector';

export default function Sidebar({
  role,
  navItems,
  secondaryNavItems = [],
  mobileOpen,
  onCloseMobile,
}) {
  const { t } = useTranslation();
  const { notifications } = useAppData();
  const { isAuthenticated, isDemoMode, enterOfflineDemo, logout } = useAuth();
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleRoleChange = (nextRole) => {
    if (onCloseMobile) onCloseMobile();
    if (isDemoMode) {
      enterOfflineDemo(nextRole);
      if (nextRole === 'farmer') navigate('/farmer/decide');
      else if (nextRole === 'buyer') navigate('/buyer/dashboard');
      else if (nextRole === 'admin') navigate('/admin/dashboard');
    }
  };

  const handleLogout = () => {
    if (onCloseMobile) onCloseMobile();
    logout();
    navigate('/login');
  };

  const renderNavLink = (item) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onCloseMobile}
        className={({ isActive }) =>
          `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
            isActive
              ? 'bg-[#2D4838] text-white border border-[#E27D60]/40'
              : 'text-white/80 hover:bg-white/10 hover:text-white'
          }`
        }
      >
        <span className="flex items-center gap-3">
          <Icon className="h-4 w-4 shrink-0 text-[#D9E7DC]" aria-hidden="true" />
          <span>{item.label}</span>
        </span>
        {item.showUnreadBadge && unreadCount > 0 && (
          <span className="rounded-full bg-[#E27D60] px-2 py-0.5 text-xs font-bold text-[#1E3227]">
            {unreadCount}
          </span>
        )}
      </NavLink>
    );
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-[#1E3227] text-white border-r border-white/10">
      <div>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5" onClick={onCloseMobile}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3EDE2] text-[#2D4838]">
              <Sprout className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-tight">KhetSaarthi AI</span>
              <span className="block text-xs text-[#D9E7DC]">{t('brand.poweredBy')}</span>
            </div>
          </Link>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-white/75 hover:bg-white/10 lg:hidden"
              aria-label={t('common.closeSidebar')}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="px-5 pt-4 pb-2">
          <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-[#D9E7DC] uppercase tracking-wider">
            {t(`common.${role}`)} · {t('common.workspace')}
          </span>
        </div>

        <nav className="px-3 py-2 space-y-1">{navItems.map(renderNavLink)}</nav>

        {secondaryNavItems.length > 0 && (
          <div className="mt-3 pt-3 mx-3 border-t border-white/10">
            <p className="px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-white/45">
              {t('common.toolsAccount')}
            </p>
            <nav className="space-y-1">{secondaryNavItems.map(renderNavLink)}</nav>
          </div>
        )}
      </div>

      <div className="border-t border-white/10 p-4 space-y-3">
        {isDemoMode && !isAuthenticated && (
          <div>
            <p className="text-xs font-medium text-white/55 mb-1.5">{t('common.roleSwitcher')}</p>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-white/10 p-1">
              {['farmer', 'buyer', 'admin'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRoleChange(r)}
                  className={`min-h-[44px] rounded-md py-1 text-xs font-medium transition-colors ${
                    role === r ? 'bg-[#E27D60] text-[#1E3227] font-semibold' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {t(`common.${r}`)}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="lg:hidden">
          <LanguageSelector />
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAuthenticated ? t('common.logout') : t('nav.signOutDemo')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#2D4838]/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[85vw] h-full">{sidebarBody}</aside>
        </div>
      )}
    </>
  );
}

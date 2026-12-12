import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Bell, Menu, MoreHorizontal } from 'lucide-react';
import Sidebar from '../components/layout/Sidebar';
import LanguageSelector from '../components/common/LanguageSelector';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../hooks/useTranslation';

export default function PortalShell({
  role,
  navItems,
  secondaryNavItems = [],
  userDisplayName,
  notificationsLink,
  banner = null,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { notifications, syncState } = useAppData();
  const { isAuthenticated, isDemoMode } = useAuth();
  const { t, language } = useTranslation();
  const unreadCount = notifications.filter((n) => !n.read).length;

  // An offline demo session must never be labelled as a live one, and a real
  // account only earns the "live" label after the backend actually answered.
  const sessionTone = !isAuthenticated
    ? 'demo'
    : syncState.status === 'synced'
    ? 'live'
    : syncState.status === 'error'
    ? 'warning'
    : 'pending';

  const sessionLabel = !isAuthenticated
    ? isDemoMode
      ? t('common.offlineDemoSession')
      : t('common.noSession')
    : syncState.status === 'synced'
    ? t('common.authenticatedSession')
    : syncState.status === 'error'
    ? t('common.syncFailedShort')
    : syncState.status === 'syncing'
    ? t('common.syncSyncingShort')
    : t('common.signedInSession');

  const syncedAtLabel =
    syncState.status === 'synced' && syncState.lastSyncedAt
      ? new Date(syncState.lastSyncedAt).toLocaleTimeString(
          language === 'en' ? 'en-IN' : `${language}-IN`,
          { hour: '2-digit', minute: '2-digit' }
        )
      : '';

  const syncDetail = !isAuthenticated
    ? t('common.offlineDemoHint')
    : syncState.status === 'synced'
    ? t('common.syncSynced').replace('{time}', syncedAtLabel)
    : syncState.status === 'syncing'
    ? t('common.syncSyncing')
    : syncState.status === 'error'
    ? t('common.syncFailed')
    : t('common.syncIdle');

  const sessionToneClass = {
    live: 'bg-[#d1fae5]/70 border-[#173f2a]/25 text-[#173f2a]',
    demo: 'bg-[#fef3c7] border-[#f59e0b]/45 text-[#7c2d12]',
    pending: 'bg-[#f1f5f9] border-[#64748b]/30 text-[#334155]',
    warning: 'bg-[#fef2f2] border-[#ef4444]/40 text-[#b91c1c]',
  }[sessionTone];

  return (
    <div className="min-h-screen bg-[#f6f8f5] text-[#0f1f18]">
      <Sidebar
        role={role}
        navItems={navItems}
        secondaryNavItems={secondaryNavItems}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#0f1f18]/10 bg-white/90 backdrop-blur px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#0f1f18]/15 p-2 text-[#0f1f18] lg:hidden min-h-[44px] min-w-[44px]"
              aria-label={t('common.openMenu')}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 flex-col">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold border ${sessionToneClass}`}
                >
                  {sessionLabel}
                </span>
                {userDisplayName && (
                  <span className="hidden min-w-0 truncate text-sm font-medium text-[#0f1f18]/75 sm:inline">
                    {userDisplayName}
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] leading-tight text-[#64748b]">
                {syncDetail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block">
              <LanguageSelector compact />
            </div>
            {notificationsLink && (
              <Link
                to={notificationsLink}
                className="relative rounded-lg border border-[#0f1f18]/15 bg-white p-2 text-[#0f1f18] hover:bg-[#f6f8f5] min-h-[44px] min-w-[44px] inline-flex items-center justify-center"
                aria-label={t('nav.notifications')}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#f59e0b] px-1 text-xs font-bold text-[#0f1f18]">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}
            <Link to="/" className="btn-secondary py-1.5 px-3 text-xs">
              {t('nav.backToSite')}
            </Link>
          </div>
        </header>

        <main className="flex-1 min-w-0 px-4 py-6 pb-36 sm:px-6 lg:px-8 lg:pb-8 max-w-7xl w-full mx-auto">
          {banner && <div className="mb-5">{banner}</div>}
          <Outlet />
        </main>

        {/* Mobile bottom navigation: one dominant action per screen, thumb-reachable */}
        <nav
          aria-label={t('common.primaryNav')}
          className="fixed bottom-0 inset-x-0 z-30 border-t border-[#0f1f18]/10 bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <div className="grid grid-cols-5">
            {navItems.slice(0, 4).map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 text-xs font-medium leading-none transition-colors ${
                      isActive ? 'text-[#059669]' : 'text-[#64748b] hover:text-[#173f2a]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.4]' : ''}`} aria-hidden="true" />
                      <span className="max-w-full truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 text-xs font-medium leading-none text-[#64748b] hover:text-[#173f2a]"
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
              <span>{t('common.more')}</span>
              {unreadCount > 0 && (
                <span className="absolute right-4 top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#f59e0b] px-1 text-xs font-bold text-[#0f1f18]">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}

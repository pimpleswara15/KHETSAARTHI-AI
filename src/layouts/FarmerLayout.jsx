import {
  Sparkles,
  Sprout,
  Users,
  Handshake,
  Compass,
  BarChart3,
  Bell,
  Settings,
} from 'lucide-react';
import PortalShell from './PortalShell';
import DemoBanner from '../components/common/DemoBanner';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../hooks/useTranslation';

export default function FarmerLayout() {
  const { farmerProfile } = useAppData();
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();

  // Four primary views: the mobile bottom bar always shows exactly these four.
  const primaryNavItems = [
    { to: '/farmer/decide', label: t('nav.decide'), icon: Compass },
    { to: '/farmer/harvest', label: t('nav.harvest'), icon: Sprout },
    { to: '/farmer/buyers', label: t('nav.buyers'), icon: Users },
    { to: '/farmer/deals', label: t('nav.deals'), icon: Handshake },
  ];

  // Secondary tools stay one tap away in the menu, without crowding the bar.
  const secondaryNavItems = [
    { to: '/farmer/bachat-ai', label: t('nav.bachatAI'), icon: Sparkles },
    { to: '/farmer/insights', label: t('nav.myInsights'), icon: BarChart3 },
    { to: '/farmer/notifications', label: t('nav.notifications'), icon: Bell, showUnreadBadge: true },
    { to: '/farmer/settings', label: t('nav.settings'), icon: Settings },
  ];

  return (
    <PortalShell
      role="farmer"
      navItems={primaryNavItems}
      secondaryNavItems={secondaryNavItems}
      userDisplayName={`${farmerProfile.fullName} • ${farmerProfile.location}`}
      notificationsLink="/farmer/notifications"
      banner={!isAuthenticated ? <DemoBanner /> : null}
    />
  );
}

import {
  LayoutDashboard,
  Sparkles,
  Sprout,
  Users,
  BarChart3,
  Bell,
  Settings,
} from 'lucide-react';
import PortalShell from './PortalShell';
import { useAppData } from '../context/AppDataContext';
import { useTranslation } from '../hooks/useTranslation';

export default function FarmerLayout() {
  const { farmerProfile } = useAppData();
  const { t } = useTranslation();

  const primaryNavItems = [
    { to: '/farmer/dashboard', label: t('nav.overview'), icon: LayoutDashboard },
    { to: '/farmer/my-farm', label: t('nav.myFarm'), icon: Sprout },
    { to: '/farmer/bachat-ai', label: t('nav.bachatAI'), icon: Sparkles },
    { to: '/farmer/find-buyers', label: t('nav.findBuyers'), icon: Users },
  ];

  const secondaryNavItems = [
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
    />
  );
}

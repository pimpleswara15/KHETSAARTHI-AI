import {
  LayoutDashboard,
  Sprout,
  MessageSquare,
  Building2,
} from 'lucide-react';
import PortalShell from './PortalShell';
import DemoBanner from '../components/common/DemoBanner';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../hooks/useTranslation';

export default function BuyerLayout() {
  const { buyerProfile } = useAppData();
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();

  const navItems = [
    { to: '/buyer/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/buyer/opportunities', label: t('nav.opportunities'), icon: Sprout },
    { to: '/buyer/enquiries', label: t('nav.enquiries'), icon: MessageSquare },
    { to: '/buyer/profile', label: t('nav.businessProfile'), icon: Building2 },
  ];

  return (
    <PortalShell
      role="buyer"
      navItems={navItems}
      userDisplayName={`${buyerProfile.businessName} • ${buyerProfile.location}`}
      banner={!isAuthenticated ? <DemoBanner /> : null}
    />
  );
}

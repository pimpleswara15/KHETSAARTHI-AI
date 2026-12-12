import {
  LayoutDashboard,
  Users,
  ShieldCheck,
} from 'lucide-react';
import PortalShell from './PortalShell';
import DemoBanner from '../components/common/DemoBanner';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../hooks/useTranslation';

export default function AdminLayout() {
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();

  const navItems = [
    { to: '/admin/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/admin/users', label: t('nav.userManagement'), icon: Users },
    { to: '/admin/verifications', label: t('nav.verifications'), icon: ShieldCheck },
  ];

  return (
    <PortalShell
      role="admin"
      navItems={navItems}
      userDisplayName="Platform Admin"
      banner={!isAuthenticated ? <DemoBanner /> : null}
    />
  );
}

import { Link } from 'react-router-dom';
import { ShieldAlert, Sprout, Store, Users } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import PageHeader from '../../components/common/PageHeader';
import DemoBanner from '../../components/common/DemoBanner';
import SummaryCard from '../../components/common/SummaryCard';
import StatusBadge from '../../components/common/StatusBadge';

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const { adminUsers, verifications, crops } = useAppData();
  useDocumentTitle(t('adminPortal.dashboardTitle'));

  const farmerCount = adminUsers.filter((u) => u.role === 'Farmer').length;
  const buyerCount = adminUsers.filter((u) => u.role === 'Buyer').length;
  const pendingVerCount = verifications.filter((v) => v.status === 'Pending').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('adminPortal.dashboardTitle')}
        subtitle={t('adminPortal.dashboardSubtitle')}
        actions={
          <Link to="/admin/verifications" className="btn-primary">
            {t('nav.verifications')}
          </Link>
        }
      />

      <DemoBanner message="Admin portal uses Phase 1 demo state. Role-based authorization (JWT) and database persistence will be implemented in Phase 2." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label={t('adminPortal.farmerCount')} value={farmerCount} icon={Users} />
        <SummaryCard label={t('adminPortal.buyerCount')} value={buyerCount} icon={Store} />
        <SummaryCard
          label={t('adminPortal.pendingVerifications')}
          value={pendingVerCount}
          icon={ShieldAlert}
          highlight={pendingVerCount > 0}
        />
        <SummaryCard label={t('adminPortal.activeCrops')} value={crops.length} icon={Sprout} />
      </div>

      <div className="surface-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#173F2A]">{t('ui.recentVerificationQueue')}</h2>
          <Link to="/admin/verifications" className="text-xs font-medium text-[#286B45] hover:underline">
            Review All
          </Link>
        </div>

        <div className="space-y-2.5">
          {verifications.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#173F2A]/10 bg-[#EDF2EE]/50 px-4 py-3 text-xs"
            >
              <div>
                <p className="font-semibold text-[#173F2A]">
                  {item.farmerName} • {item.farmName}
                </p>
                <p className="text-[#173F2A]/65">
                  {item.location} • Ref: {item.referenceMask}
                </p>
              </div>
              <StatusBadge status={item.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

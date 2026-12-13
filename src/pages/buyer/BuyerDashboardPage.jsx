import { Link } from 'react-router-dom';
import { Building2, MessageSquare, Sprout } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDate, formatQuantity } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import SummaryCard from '../../components/common/SummaryCard';
import StatusBadge from '../../components/common/StatusBadge';

export default function BuyerDashboardPage() {
  const { t } = useTranslation();
  const { buyerProfile, crops, enquiries } = useAppData();
  useDocumentTitle(t('buyerPortal.dashboardTitle'));

  const activeOpportunities = crops.filter((c) => c.availableQtyKg > 0 && c.status !== 'Sold Out');
  const myEnquiries = enquiries.filter((e) => e.buyerName === buyerProfile.businessName || e.buyerId === 'buyer-1');

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('buyerPortal.dashboardTitle')}
        subtitle={t('buyerPortal.dashboardSubtitle')}
        badge={buyerProfile.businessType}
        actions={
          <Link to="/buyer/opportunities" className="btn-primary">
            {t('nav.opportunities')}
          </Link>
        }
      />

      <p className="text-xs text-[#5E6B5F]">
        Buyer portal shows demo crop lots and enquiry states. No shopping cart, online checkout, or payments are included.
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Available Crop Lots"
          value={activeOpportunities.length}
          helper="Across demo Maharashtra farms"
          icon={Sprout}
        />
        <SummaryCard
          label="My Enquiries"
          value={myEnquiries.length}
          helper="Direct farmer outreach (demo)"
          icon={MessageSquare}
        />
        <SummaryCard
          label={t('buyerPortal.monthlyRequirement')}
          value={formatQuantity(buyerProfile.requiredMonthlyKg)}
          helper={buyerProfile.location}
          icon={Building2}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 surface-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#2D4838]">
              {t('buyerPortal.opportunitiesTitle')}
            </h2>
            <Link to="/buyer/opportunities" className="text-xs font-medium text-[#2D4838] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-3">
            {activeOpportunities.slice(0, 3).map((crop) => (
              <div
                key={crop.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2D4838]/10 bg-[#EAE3D6]/50 p-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#2D4838]">
                    {crop.cropName} • {formatQuantity(crop.availableQtyKg)}
                  </p>
                  <p className="text-[#2D4838]/70">
                    {crop.farmerName} • {crop.location} • Harvest {formatDate(crop.harvestDate)}
                  </p>
                </div>
                <StatusBadge status={crop.farmerVerification} />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 surface-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#2D4838]">{t('ui.recentEnquiries')}</h2>
            <Link to="/buyer/enquiries" className="text-xs font-medium text-[#2D4838] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-3">
            {myEnquiries.slice(0, 3).map((enq) => (
              <div
                key={enq.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#2D4838]/10 bg-[#EAE3D6]/50 p-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#2D4838]">
                    {enq.cropName} ({formatQuantity(enq.requestedQtyKg)})
                  </p>
                  <p className="text-[#2D4838]/70">Farmer: {enq.farmerName}</p>
                </div>
                <StatusBadge status={enq.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

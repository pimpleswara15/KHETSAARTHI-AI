import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DemoBanner from '../../components/common/DemoBanner';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';

export default function BuyerEnquiriesPage() {
  const { t } = useTranslation();
  const { enquiries, buyerProfile } = useAppData();
  useDocumentTitle(t('buyerPortal.enquiriesTitle'));

  const buyerEnquiries = enquiries.filter(
    (e) => e.buyerName === buyerProfile.businessName || e.buyerId === 'buyer-1' || e.buyerId === 'buyer-2'
  );

  const columns = [
    { key: 'date', label: t('common.date'), render: (r) => formatDate(r.date) },
    {
      key: 'cropName',
      label: t('common.crop'),
      render: (r) => <span className="font-semibold text-[#173F2A]">{r.cropName}</span>,
    },
    {
      key: 'requestedQtyKg',
      label: t('common.quantity'),
      render: (r) => formatQuantity(r.requestedQtyKg),
    },
    {
      key: 'proposedPricePerKg',
      label: 'Proposed Price',
      render: (r) => (r.proposedPricePerKg ? `${formatCurrency(r.proposedPricePerKg)} / kg` : '—'),
    },
    {
      key: 'farmerName',
      label: 'Farmer Information',
      render: (r) => (
        <div>
          <p className="font-medium text-[#173F2A]">{r.farmerName}</p>
          <p className="text-xs text-[#173F2A]/60">{r.farmerLocation}</p>
        </div>
      ),
    },
    { key: 'status', label: t('common.status'), render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('buyerPortal.enquiriesTitle')}
        subtitle={t('buyerPortal.enquiriesSubtitle')}
      />
      <DemoBanner />
      <DataTable
        columns={columns}
        rows={buyerEnquiries}
        emptyTitle="No enquiries sent yet"
        emptyDescription="Explore Farmer Crop Opportunities to send your first enquiry."
      />
    </div>
  );
}

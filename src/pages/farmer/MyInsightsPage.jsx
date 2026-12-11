import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DemoBanner from '../../components/common/DemoBanner';
import SummaryCard from '../../components/common/SummaryCard';
import ChartContainer from '../../components/common/ChartContainer';
import DataTable from '../../components/common/DataTable';

export default function MyInsightsPage() {
  const { t } = useTranslation();
  const { profitRecords, analysesHistory, enquiries, buyers } = useAppData();
  useDocumentTitle(t('insights.title'));

  const totalSavedKg = profitRecords.reduce((s, r) => s + r.produceSavedKg, 0);
  const totalAvoided = profitRecords.reduce((s, r) => s + r.potentialLossAvoided, 0);
  const totalValueSold = profitRecords.reduce((s, r) => s + r.estimatedRevenue, 0);
  const completedEnquiries = enquiries.filter((e) => e.status === 'Completed').length;

  const historyColumns = [
    { key: 'date', label: t('common.date'), render: (r) => formatDate(r.date) },
    { key: 'tool', label: 'BachatAI Module', render: (r) => <span className="font-medium">{r.tool}</span> },
    { key: 'crop', label: t('common.crop') },
    { key: 'summary', label: 'Summary' },
    {
      key: 'estimatedImpact',
      label: 'Indicative Impact',
      render: (r) => <span className="font-semibold text-[#286B45]">{r.estimatedImpact}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t('insights.title')} subtitle={t('insights.subtitle')} />

      <DemoBanner message="Impact figures below reflect recorded demo transactions and current session enquiry states — no savings are fabricated without supporting records." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label={t('insights.produceSaved')}
          value={formatQuantity(totalSavedKg)}
          helper={`Est. ${formatCurrency(totalAvoided)} loss avoided`}
          highlight
        />
        <SummaryCard
          label="Recorded Est. Value Sold (Demo)"
          value={formatCurrency(totalValueSold)}
          helper={`Across ${profitRecords.length} demo selling records`}
        />
        <SummaryCard
          label={t('insights.completedEnquiries')}
          value={completedEnquiries}
          helper={`${enquiries.length} total enquiries`}
        />
        <SummaryCard
          label={t('insights.buyerConnections')}
          value={buyers.length}
          helper={`${analysesHistory.length} BachatAI analyses logged`}
        />
      </div>

      <ChartContainer
        title={t('insights.trendTitle')}
        badge="Demo Records"
        heightClass="h-64"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={profitRecords}>
            <CartesianGrid strokeDasharray="3 3" stroke="#173F2A18" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#173F2A' }} />
            <YAxis tick={{ fontSize: 12, fill: '#173F2A' }} />
            <Tooltip />
            <Area
              type="monotone"
              dataKey="potentialLossAvoided"
              name="Est. Loss Avoided (₹)"
              stroke="#286B45"
              fill="#34D399"
              fillOpacity={0.35}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartContainer>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-[#173F2A]">{t('insights.historyTitle')}</h2>
        <DataTable columns={historyColumns} rows={analysesHistory} />
      </div>

      <p className="text-xs text-[#64748B]">{t('common.estimateDisclaimer')}</p>
    </div>
  );
}

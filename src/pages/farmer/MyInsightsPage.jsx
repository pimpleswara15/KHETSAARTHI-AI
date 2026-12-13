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
import SummaryCard from '../../components/common/SummaryCard';
import ChartContainer from '../../components/common/ChartContainer';
import DataTable from '../../components/common/DataTable';

function fill(template, vars) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
}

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
    { key: 'tool', label: t('insights.module'), render: (r) => <span className="font-medium">{r.tool}</span> },
    { key: 'crop', label: t('common.crop') },
    { key: 'summary', label: t('insights.summary') },
    {
      key: 'estimatedImpact',
      label: t('insights.indicativeImpact'),
      render: (r) => <span className="font-semibold text-[#2D4838]">{r.estimatedImpact}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t('insights.title')} subtitle={t('insights.subtitle')} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label={t('insights.produceSaved')}
          value={formatQuantity(totalSavedKg)}
          helper={fill(t('insights.lossAvoidedHelper'), { amount: formatCurrency(totalAvoided) })}
          highlight
        />
        <SummaryCard
          label={t('insights.recordedValueSold')}
          value={formatCurrency(totalValueSold)}
          helper={fill(t('insights.acrossRecords'), { count: profitRecords.length })}
        />
        <SummaryCard
          label={t('insights.completedEnquiries')}
          value={completedEnquiries}
          helper={fill(t('insights.totalEnquiriesHelper'), { count: enquiries.length })}
        />
        <SummaryCard
          label={t('insights.buyerConnections')}
          value={buyers.length}
          helper={fill(t('insights.analysesLogged'), { count: analysesHistory.length })}
        />
      </div>

      <ChartContainer
        title={t('insights.trendTitle')}
        badge={t('insights.recordedRecords')}
        heightClass="h-64"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={profitRecords}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2D483818" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#2D4838' }} />
            <YAxis tick={{ fontSize: 12, fill: '#2D4838' }} />
            <Tooltip />
            <Area
              type="monotone"
              dataKey="potentialLossAvoided"
              name={t('insights.lossAvoidedSeries')}
              stroke="#2D4838"
              fill="#8FBF9E"
              fillOpacity={0.35}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartContainer>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-[#2D4838]">{t('insights.historyTitle')}</h2>
        <DataTable columns={historyColumns} rows={analysesHistory} />
      </div>

      <p className="text-xs text-[#5E6B5F]">{t('common.estimateDisclaimer')}</p>
    </div>
  );
}

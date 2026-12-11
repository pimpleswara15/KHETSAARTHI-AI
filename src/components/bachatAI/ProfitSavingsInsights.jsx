import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import SummaryCard from '../common/SummaryCard';
import ChartContainer from '../common/ChartContainer';
import DataTable from '../common/DataTable';

export default function ProfitSavingsInsights() {
  const { t } = useTranslation();
  const { profitRecords } = useAppData();

  const totals = profitRecords.reduce(
    (acc, r) => ({
      revenue: acc.revenue + r.estimatedRevenue,
      prodCost: acc.prodCost + r.productionCost,
      sellCost: acc.sellCost + r.sellingCost,
      profit: acc.profit + r.estimatedProfit,
      avoided: acc.avoided + r.potentialLossAvoided,
      savedKg: acc.savedKg + r.produceSavedKg,
    }),
    { revenue: 0, prodCost: 0, sellCost: 0, profit: 0, avoided: 0, savedKg: 0 }
  );

  const chartSeries = profitRecords.map((r) => ({
    month: r.month,
    Revenue: r.estimatedRevenue,
    Costs: r.productionCost + r.sellingCost,
    NetProfit: r.estimatedProfit,
  }));

  const columns = [
    { key: 'month', label: 'Period' },
    { key: 'crop', label: t('common.crop') },
    { key: 'soldQtyKg', label: t('common.quantity'), render: (r) => formatQuantity(r.soldQtyKg) },
    {
      key: 'estimatedRevenue',
      label: 'Recorded Revenue',
      align: 'right',
      render: (r) => formatCurrency(r.estimatedRevenue),
    },
    {
      key: 'costs',
      label: 'Prod + Sell Costs',
      align: 'right',
      render: (r) => formatCurrency(r.productionCost + r.sellingCost),
    },
    {
      key: 'estimatedProfit',
      label: 'Est. Net Profit',
      align: 'right',
      render: (r) => (
        <span className="font-semibold text-[#286B45]">{formatCurrency(r.estimatedProfit)}</span>
      ),
    },
    {
      key: 'produceSavedKg',
      label: 'Surplus Rescued',
      align: 'right',
      render: (r) => formatQuantity(r.produceSavedKg),
    },
    {
      key: 'potentialLossAvoided',
      label: 'Loss Avoided',
      align: 'right',
      render: (r) => formatCurrency(r.potentialLossAvoided),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <SummaryCard
          label={t('bachatAI.profit.totalRevenue')}
          value={formatCurrency(totals.revenue)}
          helper="Demo recorded totals"
        />
        <SummaryCard
          label={t('bachatAI.profit.totalCosts')}
          value={formatCurrency(totals.prodCost + totals.sellCost)}
          helper={`Prod ${formatCurrency(totals.prodCost)} + Sell ${formatCurrency(totals.sellCost)}`}
        />
        <SummaryCard
          label={t('bachatAI.profit.netProfit')}
          value={formatCurrency(totals.profit)}
          helper="Estimated margin"
          highlight
        />
        <SummaryCard
          label="Recorded Surplus Rescued"
          value={formatQuantity(totals.savedKg)}
          helper="From recorded actions (demo)"
        />
        <SummaryCard
          label={t('bachatAI.profit.lossesAvoided')}
          value={formatCurrency(totals.avoided)}
          helper="Based on recorded actions"
        />
      </div>

      <ChartContainer
        title={t('bachatAI.profit.chartTitle')}
        badge="Demo Records"
        heightClass="h-64"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartSeries}>
            <CartesianGrid strokeDasharray="3 3" stroke="#173F2A18" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#173F2A' }} />
            <YAxis tick={{ fontSize: 12, fill: '#173F2A' }} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Revenue" name="Revenue (₹)" fill="#34D399" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Costs" name="Prod + Sell Costs (₹)" fill="#64748B" radius={[4, 4, 0, 0]} />
            <Bar dataKey="NetProfit" name="Est. Net Profit (₹)" fill="#286B45" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#173F2A]">{t('bachatAI.profit.recordsTitle')}</h3>
        <DataTable columns={columns} rows={profitRecords} />
      </div>

      <p className="text-xs text-[#64748B]">{t('common.estimateDisclaimer')}</p>
    </div>
  );
}

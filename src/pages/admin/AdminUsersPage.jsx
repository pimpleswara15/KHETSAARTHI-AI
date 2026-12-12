import { useState } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDate } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';

export default function AdminUsersPage() {
  const { t } = useTranslation();
  const { adminUsers } = useAppData();
  useDocumentTitle(t('adminPortal.usersTitle'));

  const [roleFilter, setRoleFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = adminUsers.filter((u) => {
    const matchesRole = roleFilter === 'All' || u.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || u.name.toLowerCase().includes(q) || u.location.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const columns = [
    { key: 'name', label: t('adminPortal.nameBusiness'), render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'role', label: t('adminPortal.role') },
    { key: 'location', label: t('common.location') },
    { key: 'contact', label: t('adminPortal.demoContact') },
    { key: 'joinedDate', label: t('adminPortal.joined'), render: (r) => formatDate(r.joinedDate) },
    {
      key: 'verificationStatus',
      label: t('adminPortal.verification'),
      render: (r) =>
        r.verificationStatus === 'N/A' ? (
          <span className="text-xs text-[#173F2A]/50">{t('common.notAvailable')}</span>
        ) : (
          <StatusBadge status={r.verificationStatus} />
        ),
    },
    { key: 'status', label: t('common.status'), render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t('adminPortal.usersTitle')} subtitle={t('adminPortal.usersSubtitle')} />

      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('adminPortal.searchUsersPlaceholder')}
          aria-label={t('adminPortal.searchUsersPlaceholder')}
          className="input-base max-w-sm"
        />

        <div className="inline-flex rounded-lg border border-[#173F2A]/15 bg-[#EDF2EE] p-1">
          {['All', 'Farmer', 'Buyer'].map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={`min-h-[44px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                roleFilter === role ? 'bg-white text-[#173F2A]' : 'text-[#173F2A]/70'
              }`}
            >
              {role === 'All' ? t('common.all') : role === 'Farmer' ? t('common.farmer') : t('common.buyer')}
            </button>
          ))}
        </div>
      </div>

      <DataTable columns={columns} rows={filtered} />
    </div>
  );
}

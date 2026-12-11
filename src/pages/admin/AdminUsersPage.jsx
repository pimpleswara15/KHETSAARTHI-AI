import { useState } from 'react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDate } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DemoBanner from '../../components/common/DemoBanner';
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
    { key: 'name', label: 'Name / Business', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'role', label: 'Role' },
    { key: 'location', label: t('common.location') },
    { key: 'contact', label: 'Demo Contact' },
    { key: 'joinedDate', label: 'Joined', render: (r) => formatDate(r.joinedDate) },
    {
      key: 'verificationStatus',
      label: 'Verification',
      render: (r) =>
        r.verificationStatus === 'N/A' ? (
          <span className="text-xs text-[#173F2A]/50">N/A</span>
        ) : (
          <StatusBadge status={r.verificationStatus} />
        ),
    },
    { key: 'status', label: t('common.status'), render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t('adminPortal.usersTitle')} subtitle={t('adminPortal.usersSubtitle')} />
      <DemoBanner />

      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search user name or location..."
          className="input-base max-w-sm"
        />

        <div className="inline-flex rounded-lg border border-[#173F2A]/15 bg-[#EDF2EE] p-1">
          {['All', 'Farmer', 'Buyer'].map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                roleFilter === role ? 'bg-white text-[#173F2A]' : 'text-[#173F2A]/70'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      <DataTable columns={columns} rows={filtered} />
    </div>
  );
}

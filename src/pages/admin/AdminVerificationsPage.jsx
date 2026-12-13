import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDate } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';

export default function AdminVerificationsPage() {
  const { t } = useTranslation();
  const { verifications, reviewVerification, dataLoading, dataError, syncFromBackend } = useAppData();
  const [notesById, setNotesById] = useState({});
  const [actionError, setActionError] = useState('');
  useDocumentTitle(t('adminPortal.verificationsTitle'));

  const handleReview = async (id, status) => {
    setActionError('');
    try {
      await reviewVerification(id, status, notesById[id] || '');
    } catch (err) {
      setActionError(err.message || t('adminPortal.unableUpdateVerification'));
    }
  };

  const columns = [
    {
      key: 'farmerName',
      label: t('adminPortal.farmerAndFarm'),
      render: (r) => (
        <div>
          <p className="font-semibold text-[#2D4838]">{r.farmerName}</p>
          <p className="text-xs text-[#5E6B5F]">
            {r.farmName} • {r.location}
          </p>
        </div>
      ),
    },
    {
      key: 'documentType',
      label: t('adminPortal.maskedReference'),
      render: (r) => (
        <div>
          <p className="text-xs font-medium text-[#2D4838]">{r.documentType}</p>
          <p className="text-xs text-[#5E6B5F]">{r.referenceMask}</p>
        </div>
      ),
    },
    { key: 'submittedAt', label: t('adminPortal.submitted'), render: (r) => formatDate(r.submittedAt) },
    { key: 'status', label: t('common.status'), render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'privateNote',
      label: t('adminPortal.privateAdminNote'),
      render: (r) => (
        <input
          type="text"
          value={notesById[r.id] ?? r.adminNotes ?? ''}
          onChange={(e) => setNotesById((p) => ({ ...p, [r.id]: e.target.value }))}
          placeholder={t('adminPortal.internalNotePlaceholder')}
          className="input-base min-h-[44px] py-1 px-2 text-xs min-w-[160px]"
        />
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleReview(r.id, 'Verified')}
            disabled={r.status === 'Verified'}
            className="btn-primary min-h-[44px] py-1 px-2.5 text-xs"
          >
            {t('adminPortal.approve')}
          </button>
          <button
            type="button"
            onClick={() => handleReview(r.id, 'Not Verified')}
            disabled={r.status === 'Not Verified'}
            className="btn-secondary min-h-[44px] py-1 px-2.5 text-xs text-[#A83324]"
          >
            {t('adminPortal.markNotVerified')}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('adminPortal.verificationsTitle')}
        subtitle={t('adminPortal.verificationsSubtitle')}
      />

      {dataError && <ErrorState message={dataError} onRetry={syncFromBackend} />}
      {actionError && (
        <div className="rounded-lg border border-[#E3A392] bg-[#F9EAE4] px-4 py-2.5 text-xs text-[#A83324]">
          {actionError}
        </div>
      )}

      <div className="rounded-xl border border-[#2D4838]/10 bg-white p-4 flex items-start gap-3 text-xs text-[#2D4838]/80">
        <ShieldCheck className="h-4 w-4 text-[#2D4838] mt-0.5 shrink-0" />
        <p>{t('adminPortal.privacyScopeRule')}</p>
      </div>

      {dataLoading ? (
        <LoadingState message={t('adminPortal.loadingVerificationQueue')} />
      ) : (
        <DataTable columns={columns} rows={verifications} />
      )}
    </div>
  );
}

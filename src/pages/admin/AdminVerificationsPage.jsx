import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDate } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DemoBanner from '../../components/common/DemoBanner';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';

export default function AdminVerificationsPage() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const { verifications, reviewVerification, dataLoading, dataError, syncFromBackend } = useAppData();
  const [notesById, setNotesById] = useState({});
  const [actionError, setActionError] = useState('');
  useDocumentTitle(t('adminPortal.verificationsTitle'));

  const handleReview = async (id, status) => {
    setActionError('');
    try {
      await reviewVerification(id, status, notesById[id] || '');
    } catch (err) {
      setActionError(err.message || 'Unable to update verification status.');
    }
  };

  const columns = [
    {
      key: 'farmerName',
      label: 'Farmer & Farm',
      render: (r) => (
        <div>
          <p className="font-semibold text-[#0F1F18]">{r.farmerName}</p>
          <p className="text-xs text-[#94A3B8]">
            {r.farmName} • {r.location}
          </p>
        </div>
      ),
    },
    {
      key: 'documentType',
      label: 'Masked Reference (No Raw Docs)',
      render: (r) => (
        <div>
          <p className="text-xs font-medium text-[#0F1F18]">{r.documentType}</p>
          <p className="text-[11px] text-[#94A3B8]">{r.referenceMask}</p>
        </div>
      ),
    },
    { key: 'submittedAt', label: 'Submitted', render: (r) => formatDate(r.submittedAt) },
    { key: 'status', label: t('common.status'), render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'privateNote',
      label: 'Private Admin Note',
      render: (r) => (
        <input
          type="text"
          value={notesById[r.id] ?? r.adminNotes ?? ''}
          onChange={(e) => setNotesById((p) => ({ ...p, [r.id]: e.target.value }))}
          placeholder="Internal note (not visible to buyers)"
          className="input-base py-1 px-2 text-xs min-w-[160px]"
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
            className="btn-primary py-1 px-2.5 text-xs"
          >
            {t('adminPortal.approve')}
          </button>
          <button
            type="button"
            onClick={() => handleReview(r.id, 'Not Verified')}
            disabled={r.status === 'Not Verified'}
            className="btn-secondary py-1 px-2.5 text-xs text-[#B91C1C]"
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

      {!isAuthenticated && <DemoBanner />}
      {dataError && <ErrorState message={dataError} onRetry={syncFromBackend} />}
      {actionError && (
        <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#B91C1C]">
          {actionError}
        </div>
      )}

      <div className="rounded-xl border border-[#0F1F18]/10 bg-white p-4 flex items-start gap-3 text-xs text-[#0F1F18]/80">
        <ShieldCheck className="h-4 w-4 text-[#173F2A] mt-0.5 shrink-0" />
        <p>
          Privacy & Scope Rule: Optional verification never exposes private document numbers or raw
          document images to buyers, and does not claim official government verification.
        </p>
      </div>

      {dataLoading ? (
        <LoadingState message="Loading verification queue..." />
      ) : (
        <DataTable columns={columns} rows={verifications} />
      )}
    </div>
  );
}

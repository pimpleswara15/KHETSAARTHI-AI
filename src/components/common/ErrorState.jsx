import { AlertTriangle } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function ErrorState({ title, message, onRetry }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl border border-[#E3A392] bg-[#F9EAE4] px-6 py-8 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#A83324]">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#2D4838]">{title || t('common.errorTitle')}</h3>
      {message && <p className="mt-1 text-xs text-[#2D4838]/75">{message}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}

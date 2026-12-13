import { Loader2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function LoadingState({ message }) {
  const { t } = useTranslation();
  return (
    <div className="surface-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-[#2D4838]" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-[#2D4838]/80">{message || t('common.loading')}</p>
    </div>
  );
}

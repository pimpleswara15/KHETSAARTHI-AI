import { Inbox } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function EmptyState({ title, description, action }) {
  const { t } = useTranslation();
  return (
    <div className="surface-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EAE3D6] text-[#2D4838]">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#2D4838]">{title || t('common.emptyTitle')}</h3>
      {description && <p className="mt-1 max-w-md text-xs text-[#2D4838]/65">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

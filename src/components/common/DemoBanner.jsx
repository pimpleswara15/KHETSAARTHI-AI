import { Info } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function DemoBanner({ message }) {
  const { t } = useTranslation();

  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-[#34D399]/50 bg-[#F1F7F3] px-4 py-3 text-xs sm:text-sm text-[#173F2A]">
      <Info className="h-4 w-4 text-[#286B45] mt-0.5 shrink-0" aria-hidden="true" />
      <div>
        <span className="font-semibold mr-1.5">{t('common.demoBadge')}:</span>
        <span className="text-[#173F2A]/85">{message || t('common.demoNotice')}</span>
      </div>
    </div>
  );
}

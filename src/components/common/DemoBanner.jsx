import { Info } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

export default function DemoBanner({ message }) {
  const { t } = useTranslation();

  return (
    <div className="flex items-start gap-2 rounded-xl border border-[#8FBF9E]/50 bg-[#E9F1EA] px-3 py-2 text-[11px] leading-snug text-[#2D4838] sm:gap-2.5 sm:px-4 sm:py-3 sm:text-sm">
      <Info className="h-3.5 w-3.5 text-[#2D4838] mt-0.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
      <div>
        <span className="font-semibold mr-1.5">{t('common.demoBadge')}:</span>
        <span className="text-[#2D4838]/85">{message || t('common.demoNotice')}</span>
      </div>
    </div>
  );
}

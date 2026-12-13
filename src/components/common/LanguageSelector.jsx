import { Globe } from 'lucide-react';
import { LANGUAGES } from '../../i18n';
import { useTranslation } from '../../hooks/useTranslation';

export default function LanguageSelector({ compact = false }) {
  const { language, setLanguage, t } = useTranslation();

  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D4838]/15 bg-white px-2.5 py-1.5">
      <Globe className="h-4 w-4 text-[#2D4838] shrink-0" aria-hidden="true" />
      <label htmlFor="ks-lang-select" className="sr-only">
        {t('nav.language')}
      </label>
      <select
        id="ks-lang-select"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        className="min-h-[44px] bg-transparent py-2.5 text-xs sm:text-sm font-medium text-[#2D4838] focus:outline-none cursor-pointer"
        aria-label={t('nav.language')}
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {compact ? lang.nativeLabel : `${lang.nativeLabel} (${lang.label})`}
          </option>
        ))}
      </select>
    </div>
  );
}

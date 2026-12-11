import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS, getNestedTranslation } from '../i18n';

const STORAGE_KEY = 'khetsaarthi_lang';
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && TRANSLATIONS[saved]) return saved;
    } catch {
      // Ignore storage access errors in restricted environments
    }
    return 'en';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (code) => {
    if (TRANSLATIONS[code]) {
      setLanguageState(code);
    }
  };

  const value = useMemo(() => {
    const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
    const t = (key, fallback) => {
      const resolved = getNestedTranslation(dict, key);
      if (resolved !== undefined) return resolved;
      const enFallback = getNestedTranslation(TRANSLATIONS.en, key);
      return enFallback !== undefined ? enFallback : fallback || key;
    };
    return { language, setLanguage, t };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside a LanguageProvider');
  }
  return ctx;
}

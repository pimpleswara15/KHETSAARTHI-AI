import en from './en';
import mr from './mr';
import hi from './hi';
import { EXTRA } from './additions';

export const LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

function deepMerge(base = {}, extra = {}) {
  const out = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      out[key] = deepMerge(base[key] || {}, value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

export const TRANSLATIONS = {
  en: deepMerge(en, EXTRA.en),
  mr: deepMerge(mr, EXTRA.mr),
  hi: deepMerge(hi, EXTRA.hi),
};

export function getNestedTranslation(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

import en from './en';
import mr from './mr';
import hi from './hi';
import { EXTRA } from './additions';
import { PHASE_C } from './phaseC';
import { PHASE_C_VIEWS } from './phaseCViews';
import { PHASE_C_ACCEPTANCE } from './phaseCAcceptance';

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
  en: deepMerge(
    deepMerge(deepMerge(deepMerge(en, EXTRA.en), PHASE_C.en), PHASE_C_VIEWS.en),
    PHASE_C_ACCEPTANCE.en
  ),
  mr: deepMerge(
    deepMerge(deepMerge(deepMerge(mr, EXTRA.mr), PHASE_C.mr), PHASE_C_VIEWS.mr),
    PHASE_C_ACCEPTANCE.mr
  ),
  hi: deepMerge(
    deepMerge(deepMerge(deepMerge(hi, EXTRA.hi), PHASE_C.hi), PHASE_C_VIEWS.hi),
    PHASE_C_ACCEPTANCE.hi
  ),
};

export function getNestedTranslation(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

import { lazy, Suspense, useCallback, useRef } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, Sprout } from 'lucide-react';
import LanguageSelector from '../components/common/LanguageSelector';
import VoiceInputButton from '../components/common/VoiceInputButton';
import WebGLCanvasBoundary from '../components/threeD/WebGLCanvasBoundary';
import { useTranslation } from '../hooks/useTranslation';
import { useAppData } from '../context/AppDataContext';
import { useReducedMotion } from '../hooks/useReducedMotion';

const DashboardMiniFarmCanvas = lazy(() =>
  import('../components/threeD/DashboardMiniFarmCanvas')
);

export default function AuthLayout() {
  const { t } = useTranslation();
  const { farmerCrops } = useAppData();
  const reducedMotion = useReducedMotion();
  const activeAuthFieldRef = useRef(null);

  // Remember the last eligible authentication field. The voice panel is outside
  // the form area, so using its transcript editor will not replace this target.
  const rememberAuthField = useCallback((event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;

    const type = field instanceof HTMLInputElement
      ? (field.type || 'text').toLowerCase()
      : 'textarea';
    const allowedTypes = ['text', 'email', 'tel', 'search', 'url', 'textarea'];

    if (
      allowedTypes.includes(type) &&
      !field.disabled &&
      !field.readOnly &&
      field.closest('form')
    ) {
      activeAuthFieldRef.current = field;
    }
  }, []);

  const insertVoiceText = useCallback((spokenText) => {
    const field = activeAuthFieldRef.current;
    if (!field || !field.isConnected || field.disabled || field.readOnly) return;

    // Use the native value setter so React's controlled inputs receive a real
    // bubbling input event and update their component state normally.
    const prototype = field instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
    const valueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;

    if (valueSetter) valueSetter.call(field, spokenText);
    else field.value = spokenText;

    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    field.focus();
  }, []);

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F6F8F5] text-[#0F1F18]">
      {/* Left Visual Panel */}
      <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden bg-[#0B291E] p-10 text-white">
        {!reducedMotion && (
          <div className="absolute inset-0 z-0 opacity-80">
            <WebGLCanvasBoundary fallbackTitle="KhetSaarthi AI Digital Farm">
              <Suspense fallback={null}>
                <DashboardMiniFarmCanvas crops={farmerCrops} />
              </Suspense>
            </WebGLCanvasBoundary>
          </div>
        )}

        <div
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#0B291E]/85 via-[#0B291E]/55 to-[#0B291E]/92"
          aria-hidden="true"
        />

        <div className="relative z-20 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#173F2A] border border-[#34D399]/40 text-white">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-white">KhetSaarthi AI</p>
            <p className="text-xs font-medium text-[#F59E0B]">{t('brand.poweredBy')}</p>
          </div>
        </div>

        <div className="relative z-20 space-y-4 max-w-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
            {t('brand.tagline')}
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-white leading-snug">
            {t('authRedesign.leftTagline')}
          </h2>
          <p className="text-sm text-[#D1FAE5]/85 leading-relaxed">
            {t('ui.authLeftBody')}
          </p>
        </div>

        <p className="relative z-20 text-xs text-white/60">
          KhetSaarthi AI • {t('brand.tagline')}
        </p>
      </div>

      {/* Right Auth Panel */}
      <div className="lg:col-span-7 flex flex-col min-h-screen">
        <div className="flex items-center justify-between px-4 py-4 sm:px-8 border-b border-[#0F1F18]/10 bg-white/70 backdrop-blur">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 text-xs sm:text-sm font-medium text-[#0F1F18]/80 hover:text-[#0F1F18]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t('authRedesign.returnPublic')}</span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSelector compact />
          </div>
        </div>

        {/* Mobile Brand Header */}
        <div className="lg:hidden bg-[#0B291E] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sprout className="h-5 w-5 text-[#F59E0B]" />
            <div>
              <p className="text-sm font-bold">KhetSaarthi AI</p>
              <p className="text-xs text-[#D1FAE5]">{t('brand.tagline')}</p>
            </div>
          </div>
        </div>

        {/* Shared voice entry for Login, Farmer Registration and Buyer Registration. */}
        <section className="px-4 pt-5 sm:px-8" aria-label="Voice form assistant">
          <div className="mx-auto w-full max-w-md rounded-xl border border-[#173F2A]/15 bg-white p-3 shadow-sm">
            <p className="mb-2 text-xs font-semibold text-[#173F2A]">
              Voice form assistant
            </p>
            <p className="mb-2 text-xs leading-relaxed text-[#64748B]">
              First select a text, email or phone field below. Then speak in English, Hindi or Marathi and insert the reviewed text into that field.
            </p>
            <VoiceInputButton onSendText={insertVoiceText} compact />
          </div>
        </section>

        <main
          className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8"
          onFocusCapture={rememberAuthField}
        >
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

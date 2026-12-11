import { lazy, Suspense } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, Sprout } from 'lucide-react';
import LanguageSelector from '../components/common/LanguageSelector';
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
              <p className="text-[11px] text-[#D1FAE5]">{t('brand.tagline')}</p>
            </div>
          </div>
        </div>

        <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Layers, ShieldCheck, Sparkles, Sprout, Store } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export default function AboutPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('nav.about'));

  const problems = [
    {
      title: 'Limited Market Visibility',
      desc: 'Farmers often lack comparable regional price signals when deciding when or where to sell.',
    },
    {
      title: 'Post-Harvest Surplus Losses',
      desc: 'Without early surplus awareness, perishable produce risks losing value before reaching buyers.',
    },
    {
      title: 'Dependence on Single Intermediaries',
      desc: 'Discovering grocery shops and wholesale buyers outside traditional local channels is difficult.',
    },
  ];

  const principles = [
    {
      title: 'Farmer-First Control',
      desc: 'Farmers maintain ownership over crop records, pricing decisions, and buyer enquiries.',
    },
    {
      title: 'Transparent Estimates',
      desc: 'Every calculation states its assumptions and distinguishes demo benchmarks from live records.',
    },
    {
      title: 'Informed Decisions',
      desc: 'We provide structured tools for comparing options—never claiming guaranteed profits.',
    },
    {
      title: 'Responsible Technology',
      desc: 'Optional verification protects user privacy and never claims government database authority.',
    },
  ];

  return (
    <div className="bg-[#F6F8F5] text-[#0F1F18] pb-20">
      {/* 1. Strong Opening */}
      <section className="border-b border-[#0F1F18]/10 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 space-y-5">
          <span className="inline-flex items-center rounded-full bg-[#D1FAE5] px-3 py-1 text-xs font-semibold text-[#173F2A]">
            KhetSaarthi AI • {t('brand.poweredBy')}
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0F1F18] max-w-3xl leading-[1.12]">
            {t('aboutPage.opening')}
          </h1>
          <p className="text-base sm:text-lg text-[#94A3B8] max-w-2xl leading-relaxed">
            {t('about.missionText')}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 lg:px-8 space-y-12">
        {/* 2. The Problem */}
        <section className="space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">{t('ui.aboutContext')}</p>
            <h2 className="text-2xl font-bold text-[#0F1F18]">{t('aboutPage.problemTitle')}</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {problems.map((p, idx) => (
              <div key={idx} className="rounded-2xl border border-[#0F1F18]/10 bg-white p-6 space-y-2">
                <span className="text-xs font-bold text-[#F59E0B]">0{idx + 1}</span>
                <h3 className="text-base font-bold text-[#0F1F18]">{p.title}</h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Our Approach & 4. Visual Product Architecture Diagram */}
        <section className="rounded-2xl border border-[#0F1F18]/10 bg-white p-6 sm:p-10 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              {t('aboutPage.approachTitle')}
            </p>
            <h2 className="text-2xl font-bold text-[#0F1F18]">{t('aboutPage.architectureTitle')}</h2>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              KhetSaarthi AI is the farmer-facing application; BachatAI is the analytical engine
              powering price comparison, surplus detection, demand estimates, and selling simulations.
            </p>
          </div>

          {/* Clean Architectural Flow Diagram */}
          <div className="grid gap-4 lg:grid-cols-4 items-stretch">
            <div className="rounded-xl border border-[#0F1F18]/10 bg-[#F6F8F5] p-5 space-y-2">
              <Sprout className="h-5 w-5 text-[#173F2A]" />
              <p className="text-xs font-semibold uppercase text-[#94A3B8]">Layer 1 • Input</p>
              <h3 className="text-base font-bold text-[#0F1F18]">{t('ui.myFarmRecords')}</h3>
              <p className="text-xs text-[#94A3B8]">
                Harvested, committed, and available quantities + target selling prices.
              </p>
            </div>

            <div className="rounded-xl border border-[#F59E0B]/50 bg-[#0F1F18] text-white p-5 space-y-2">
              <Sparkles className="h-5 w-5 text-[#F59E0B]" />
              <p className="text-xs font-semibold uppercase text-[#F59E0B]">Layer 2 • Engine</p>
              <h3 className="text-base font-bold text-white">{t('ui.bachatIntelligence')}</h3>
              <p className="text-xs text-[#D1FAE5]/80">
                Market comparison, Surplus formula, Demand estimation & Selling Simulator.
              </p>
            </div>

            <div className="rounded-xl border border-[#0F1F18]/10 bg-[#F6F8F5] p-5 space-y-2">
              <Layers className="h-5 w-5 text-[#173F2A]" />
              <p className="text-xs font-semibold uppercase text-[#94A3B8]">Layer 3 • Platform</p>
              <h3 className="text-base font-bold text-[#0F1F18]">{t('ui.workspaceTitle')}</h3>
              <p className="text-xs text-[#94A3B8]">
                Multilingual farmer control center, insights, alerts, and optional verification.
              </p>
            </div>

            <div className="rounded-xl border border-[#0F1F18]/10 bg-[#D1FAE5]/50 p-5 space-y-2">
              <Store className="h-5 w-5 text-[#173F2A]" />
              <p className="text-xs font-semibold uppercase text-[#173F2A]">Layer 4 • Outreach</p>
              <h3 className="text-base font-bold text-[#0F1F18]">{t('ui.directBuyerEnquiries')}</h3>
              <p className="text-xs text-[#0F1F18]/75">
                Grocery & wholesale buyer opportunities (not an e-commerce checkout store).
              </p>
            </div>
          </div>
        </section>

        {/* 5. Guiding Principles */}
        <section className="space-y-5">
          <h2 className="text-2xl font-bold text-[#0F1F18]">{t('aboutPage.principlesTitle')}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {principles.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#0F1F18]/10 bg-white p-6 flex items-start gap-3.5"
              >
                <CheckCircle2 className="h-5 w-5 text-[#173F2A] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-bold text-[#0F1F18]">{item.title}</h3>
                  <p className="mt-1 text-sm text-[#94A3B8] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="rounded-2xl border border-[#0F1F18]/10 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-[#F59E0B] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#0F1F18]/80">
              All sample benchmarks and demo buyers are transparently labelled and isolated in the frontend data layer for backend API integration.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/features" className="btn-secondary text-xs">
              Explore Features
            </Link>
            <Link to="/register" className="btn-primary text-xs">
              {t('landing.heroPrimaryCta')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

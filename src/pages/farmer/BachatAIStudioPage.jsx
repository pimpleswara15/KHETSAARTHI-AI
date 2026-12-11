import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  Calculator,
  Scale,
  Sparkles,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import DemoBanner from '../../components/common/DemoBanner';
import BachatAIVisualizer from '../../components/threeD/BachatAIVisualizer';
import MarketPriceIntelligence from '../../components/bachatAI/MarketPriceIntelligence';
import SurplusLossDetection from '../../components/bachatAI/SurplusLossDetection';
import DemandPrediction from '../../components/bachatAI/DemandPrediction';
import BachatAIChatAssistant from '../../components/bachatAI/BachatAIChatAssistant';
import SmartSellingSimulator from '../../components/bachatAI/SmartSellingSimulator';
import ProfitSavingsInsights from '../../components/bachatAI/ProfitSavingsInsights';

const TABS = [
  { id: 'prices', icon: TrendingUp, labelKey: 'bachatAI.tabs.prices' },
  { id: 'surplus', icon: AlertTriangle, labelKey: 'bachatAI.tabs.surplus' },
  { id: 'demand', icon: BarChart3, labelKey: 'bachatAI.tabs.demand' },
  { id: 'chat', icon: Bot, labelKey: 'bachatAI.tabs.chat' },
  { id: 'simulator', icon: Calculator, labelKey: 'bachatAI.tabs.simulator' },
  { id: 'insights', icon: Scale, labelKey: 'bachatAI.tabs.insights' },
];

export default function BachatAIStudioPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [aiState, setAiState] = useState('idle');
  useDocumentTitle(t('bachatAI.title'));

  const requestedTab = searchParams.get('tab');
  const activeTabObj = TABS.find((tab) => tab.id === requestedTab) || TABS[0];
  const activeTab = activeTabObj.id;

  const handleSelectTab = (tabId) => {
    setSearchParams({ tab: tabId });
    setAiState('idle');
  };

  return (
    <div className="space-y-6">
      <div className="ai-dark-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#34d399]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>KhetSaarthi AI · {t('brand.poweredBy')}</span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              {t('bachatAI.title')}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-white/70 max-w-2xl">{t('bachatAI.subtitle')}</p>
          </div>
          <span className="rounded-full border border-[#34d399]/40 bg-[#173f2a] px-3 py-1 text-xs font-medium text-[#34d399]">
            {t('bachatAI.connectedModules')}
          </span>
        </div>

        <div className="grid gap-5 lg:grid-cols-12 items-start">
          <nav
            role="tablist"
            aria-label={t('bachatAI.title')}
            className="lg:col-span-4 space-y-1.5"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`w-full min-h-[48px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium transition-colors border ${
                    isActive
                      ? 'bg-[#286b45] border-[#34d399]/50 text-white'
                      : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#34d399]" aria-hidden="true" />
                  <span>{t(tab.labelKey)}</span>
                </button>
              );
            })}
          </nav>

          <div className="lg:col-span-4">
            <BachatAIVisualizer aiState={aiState} activeToolLabel={t(activeTabObj.labelKey)} />
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#173f2a]/75 p-4 space-y-3 text-xs">
            <p className="eyebrow !text-[#34d399]">{t('bachatAI.studioContext')}</p>
            <p className="text-white/85 leading-relaxed">{t('bachatAI.studioContextBody')}</p>
            <Link
              to="/farmer/my-farm"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#34d399]/40 bg-white/5 px-3 py-2 font-semibold text-white hover:bg-white/10"
            >
              <Sprout className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
              {t('nav.myFarm')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <DemoBanner />

      <div>
        {activeTab === 'prices' && <MarketPriceIntelligence />}
        {activeTab === 'surplus' && <SurplusLossDetection onStateChange={setAiState} />}
        {activeTab === 'demand' && <DemandPrediction onStateChange={setAiState} />}
        {activeTab === 'chat' && <BachatAIChatAssistant onStateChange={setAiState} />}
        {activeTab === 'simulator' && <SmartSellingSimulator onStateChange={setAiState} />}
        {activeTab === 'insights' && <ProfitSavingsInsights />}
      </div>
    </div>
  );
}

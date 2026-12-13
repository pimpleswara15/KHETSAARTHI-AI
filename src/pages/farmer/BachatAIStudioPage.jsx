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
    <div className="space-y-4 sm:space-y-6">
      <div className="ai-dark-panel p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 mb-3 sm:gap-3 sm:pb-4 sm:mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#8fbf9e]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>KhetSaarthi AI · {t('brand.poweredBy')}</span>
            </div>
            <h1 className="mt-1.5 text-xl sm:mt-2 sm:text-3xl font-semibold tracking-tight text-white">
              {t('bachatAI.title')}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-white/70 max-w-2xl line-clamp-2 sm:line-clamp-none">{t('bachatAI.subtitle')}</p>
          </div>
          <span className="rounded-full border border-[#8fbf9e]/40 bg-[#2d4838] px-3 py-1 text-xs font-medium text-[#8fbf9e]">
            {t('bachatAI.connectedModules')}
          </span>
        </div>

        <div className="grid gap-3 sm:gap-5 lg:grid-cols-12 items-start">
          <nav
            role="tablist"
            aria-label={t('bachatAI.title')}
            className="lg:col-span-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:block lg:space-y-1.5"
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
                  className={`w-full min-h-[44px] flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] sm:min-h-[48px] sm:gap-3 sm:px-3.5 sm:py-2.5 sm:text-sm font-medium transition-colors border ${
                    isActive
                      ? 'bg-[#2d4838] border-[#8fbf9e]/50 text-white'
                      : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#8fbf9e]" aria-hidden="true" />
                  <span>{t(tab.labelKey)}</span>
                </button>
              );
            })}
          </nav>

          <div className="lg:col-span-4">
            <BachatAIVisualizer aiState={aiState} activeToolLabel={t(activeTabObj.labelKey)} />
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#2d4838]/75 p-3 space-y-2 text-xs sm:p-4 sm:space-y-3">
            <p className="eyebrow !text-[#8fbf9e]">{t('bachatAI.studioContext')}</p>
            <p className="text-white/85 leading-relaxed">{t('bachatAI.studioContextBody')}</p>
            <Link
              to="/farmer/harvest"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#8fbf9e]/40 bg-white/5 px-3 py-2 font-semibold text-white hover:bg-white/10"
            >
              <Sprout className="h-4 w-4 text-[#8fbf9e]" aria-hidden="true" />
              {t('nav.myFarm')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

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

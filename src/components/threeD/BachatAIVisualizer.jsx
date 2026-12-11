import { lazy, Suspense } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import WebGLCanvasBoundary from './WebGLCanvasBoundary';
import { useTranslation } from '../../hooks/useTranslation';

const BachatAIVisualizerCanvas = lazy(() => import('./BachatAIVisualizerCanvas'));

const STATE_META = {
  idle: { labelKey: 'bachatAI.stateIdle', descKey: 'bachatAI.stateIdleDesc', badgeClass: 'bg-white/10 text-[#34d399]', icon: Sparkles },
  processing: { labelKey: 'bachatAI.stateProcessing', descKey: 'bachatAI.stateProcessingDesc', badgeClass: 'bg-[#286b45] text-white', icon: Activity },
  completed: { labelKey: 'bachatAI.stateCompleted', descKey: 'bachatAI.stateCompletedDesc', badgeClass: 'bg-[#10b981] text-[#0b291e]', icon: CheckCircle2 },
  error: { labelKey: 'bachatAI.stateError', descKey: 'bachatAI.stateErrorDesc', badgeClass: 'bg-[#f59e0b] text-[#0b291e]', icon: AlertTriangle },
};

export default function BachatAIVisualizer({ aiState = 'idle', activeToolLabel }) {
  const { t } = useTranslation();
  const meta = STATE_META[aiState] || STATE_META.idle;
  const Icon = meta.icon;
  const label = t(meta.labelKey);

  return (
    <div className="rounded-2xl border border-[#34d399]/25 bg-[#0B1F14] p-4 text-white space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#34d399]">
          {t('bachatAI.coreTitle')}
        </span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}>
          <Icon className="h-3 w-3" aria-hidden="true" />
          <span>{label}</span>
        </span>
      </div>

      <div className="h-40 rounded-xl overflow-hidden border border-white/10">
        <WebGLCanvasBoundary fallbackTitle={t('bachatAI.coreTitle')} fallbackDescription={label}>
          <Suspense
            fallback={
              <div className="h-full flex items-center justify-center text-xs text-white/60">
                {t('bachatAI.initializingCore')}
              </div>
            }
          >
            <BachatAIVisualizerCanvas aiState={aiState} />
          </Suspense>
        </WebGLCanvasBoundary>
      </div>

      <div className="space-y-1 text-xs">
        {activeToolLabel && (
          <p className="font-medium text-white">
            {t('bachatAI.activeModule')}: {activeToolLabel}
          </p>
        )}
        <p className="text-white/70 leading-relaxed">{t(meta.descKey)}</p>
        <p className="text-[10px] text-white/50">{t('bachatAI.coreDisclaimer')}</p>
      </div>
    </div>
  );
}

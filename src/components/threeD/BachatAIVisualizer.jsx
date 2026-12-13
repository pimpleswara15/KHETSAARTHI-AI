import { lazy, Suspense } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import WebGLCanvasBoundary from './WebGLCanvasBoundary';
import { useTranslation } from '../../hooks/useTranslation';

const BachatAIVisualizerCanvas = lazy(() => import('./BachatAIVisualizerCanvas'));

const STATE_META = {
  idle: { labelKey: 'bachatAI.stateIdle', descKey: 'bachatAI.stateIdleDesc', badgeClass: 'bg-white/10 text-[#8fbf9e]', icon: Sparkles },
  processing: { labelKey: 'bachatAI.stateProcessing', descKey: 'bachatAI.stateProcessingDesc', badgeClass: 'bg-[#2d4838] text-white', icon: Activity },
  completed: { labelKey: 'bachatAI.stateCompleted', descKey: 'bachatAI.stateCompletedDesc', badgeClass: 'bg-[#5f9174] text-[#1e3227]', icon: CheckCircle2 },
  error: { labelKey: 'bachatAI.stateError', descKey: 'bachatAI.stateErrorDesc', badgeClass: 'bg-[#e27d60] text-[#1e3227]', icon: AlertTriangle },
};

export default function BachatAIVisualizer({ aiState = 'idle', activeToolLabel }) {
  const { t } = useTranslation();
  const meta = STATE_META[aiState] || STATE_META.idle;
  const Icon = meta.icon;
  const label = t(meta.labelKey);

  return (
    <div className="rounded-2xl border border-[#8fbf9e]/25 bg-[#1B2C22] p-3 text-white space-y-2 sm:p-4 sm:space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#8fbf9e]">
          {t('bachatAI.coreTitle')}
        </span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
          <Icon className="h-3 w-3" aria-hidden="true" />
          <span>{label}</span>
        </span>
      </div>

      <div className="h-28 rounded-xl overflow-hidden border border-white/10 sm:h-40">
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
        <p className="text-xs text-white/50">{t('bachatAI.coreDisclaimer')}</p>
      </div>
    </div>
  );
}

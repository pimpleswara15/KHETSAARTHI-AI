import { useState } from 'react';
import { Bot, Info, Send, User } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import { fromClientCrop } from '../../engine/index.js';
import VoiceInputButton from '../common/VoiceInputButton';
import LoadingState from '../common/LoadingState';

const SUGGESTION_KEYS = [
  'copilot.qSurplus',
  'copilot.qBestPath',
  'copilot.qPrice',
  'copilot.qLoss',
  'copilot.qBuyers',
];

function fill(template, vars) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
}

export default function BachatAIChatAssistant({ onStateChange }) {
  const { t, language } = useTranslation();
  const { intelligenceOverview, farmerCrops } = useAppData();

  const [messages, setMessages] = useState(() => [
    {
      id: 'msg-init',
      sender: 'assistant',
      text: `${t('copilot.intro')} (${t('copilot.sourceEngine')})`,
      timestamp: t('copilot.sourceEngine'),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sellingPlan = intelligenceOverview?.sellingPlan;
  const plans = (sellingPlan?.items || []).filter((item) => item.availableKg > 0);
  const topPlan = [...plans].sort(
    (a, b) => b.savingsVsMandi - a.savingsVsMandi || b.bestNetRevenue - a.bestNetRevenue
  )[0];
  const surplusItem = (intelligenceOverview?.surplusRescue?.items || []).find(
    (item) => item.potentialUnsoldKg > 0
  );
  const matchedNames = [
    ...new Set(
      (intelligenceOverview?.buyerMatches?.matches || []).map((match) => match.businessName)
    ),
  ].slice(0, 3);

  const pathKey = {
    mandi: 'farmerDashboard.pathMandi',
    direct: 'farmerDashboard.pathDirect',
    split: 'farmerDashboard.pathSplit',
  };

  const buildReply = (prompt) => {
    const lower = prompt.toLowerCase();

    if (farmerCrops.length === 0) {
      return t('copilot.noCrops');
    }

    const wantsPrice = /price|rate|भाव|किंमत|दर|₹/.test(lower);
    const wantsLoss = /loss|spoil|waste|नुकसान|खराब|नासाडी/.test(lower);
    const wantsBuyer = /buyer|खरेदीदार|खरीदार|enquir|चौकशी|पूछताछ/.test(lower);
    const wantsSurplus = /surplus|excess|अधिशेष|अतिरिक्त|जास्त|अतिरिक्त/.test(lower);
    const wantsBest = /sell|best|plan|बेच|विक्री|योजना|कसे|which/.test(lower);

    if (wantsPrice && topPlan) {
      if (!topPlan.reference) {
        return fill(t('copilot.answerNoPrice'), { crop: topPlan.cropName });
      }
      const requestedCrop = farmerCrops.find(
        (crop) => String(crop.id) === String(topPlan.cropId)
      );
      const askingPrice = requestedCrop
        ? fromClientCrop(requestedCrop).unitPricePerKg
        : '—';
      return fill(t('copilot.answerPrice'), {
        crop: topPlan.cropName,
        price: topPlan.reference.pricePerKg,
        low: topPlan.reference.range?.[0] ?? topPlan.reference.pricePerKg,
        high: topPlan.reference.range?.[1] ?? topPlan.reference.pricePerKg,
        date: topPlan.reference.asOf || '',
        asking: askingPrice,
      });
    }

    if (wantsLoss && topPlan) {
      return fill(t('copilot.answerLoss'), {
        crop: topPlan.cropName,
        tier: t(
          topPlan.spoilage.tier === 'high'
            ? 'qualityPassport.tierHigh'
            : topPlan.spoilage.tier === 'low'
            ? 'qualityPassport.tierLow'
            : 'qualityPassport.tierMedium'
        ).toLowerCase(),
        age: topPlan.ageDays,
        pct: topPlan.spoilage.lossPercent,
      });
    }

    if (wantsBuyer) {
      return fill(t('copilot.answerBuyers'), {
        count: matchedNames.length,
        names: matchedNames.length > 0 ? matchedNames.join(', ') : t('farmerDashboard.noCropsTitle'),
      });
    }

    if (wantsSurplus) {
      if (!surplusItem) {
        return fill(t('copilot.answerDefault'), {
          kg: formatQuantity(sellingPlan?.summary?.totalAvailableKg || 0),
          lots: plans.length,
          risk: formatCurrency(0),
          action: t('copilot.actionMonitor'),
        });
      }
      return fill(t('copilot.answerSurplus'), {
        crop: surplusItem.cropName,
        kg: formatQuantity(surplusItem.potentialUnsoldKg),
        value: formatCurrency(surplusItem.estimatedValueAtRisk),
      });
    }

    if (wantsBest && topPlan) {
      return fill(t('copilot.answerBestPath'), {
        crop: topPlan.cropName,
        path: t(pathKey[topPlan.bestPathId] || 'farmerDashboard.pathMandi'),
        net: formatCurrency(topPlan.bestNetRevenue),
        saving: formatCurrency(Math.round(Math.max(0, topPlan.savingsVsMandi))),
      });
    }

    if (topPlan) {
      return fill(t('copilot.answerDefault'), {
        kg: formatQuantity(sellingPlan?.summary?.totalAvailableKg || 0),
        lots: plans.length,
        risk: formatCurrency(
          intelligenceOverview?.surplusRescue?.summary?.totalEstimatedValueAtRisk || 0
        ),
        action:
          intelligenceOverview?.harvestClock?.topPriorityCrop
            ? t('copilot.actionContact')
            : t('copilot.actionMonitor'),
      });
    }

    return t('copilot.noCrops');
  };

  const sendMessage = (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    setInput('');
    setLoading(true);
    if (onStateChange) onStateChange('processing');
    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        timestamp: new Date().toLocaleTimeString(language === 'en' ? 'en-IN' : `${language}-IN`, {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    ]);

    setTimeout(() => {
      const reply = buildReply(trimmed);
      setLoading(false);
      if (onStateChange) onStateChange('completed');
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: reply,
          timestamp: t('copilot.sourceEngine'),
        },
      ]);
    }, 350);
  };

  return (
    <div className="surface-card overflow-hidden flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#173F2A]/10 bg-[#0B291E] text-white px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
          <h3 className="text-sm font-semibold">{t('copilot.title')}</h3>
        </div>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/75">
          {t('copilot.sourceEngine')}
        </span>
      </div>

      <div className="border-b border-[#173F2A]/10 bg-[#F1F7F3] px-5 py-2.5 flex items-start gap-2 text-xs text-[#173F2A]/85">
        <Info className="mt-0.5 h-3.5 w-3.5 text-[#286B45] shrink-0" aria-hidden="true" />
        <span>{t('copilot.intro')}</span>
      </div>

      <div className="border-b border-[#173F2A]/10 px-5 py-3 bg-white">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
          {t('copilot.suggestedTitle')}
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTION_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => sendMessage(t(key))}
              className="min-h-[36px] rounded-full border border-[#173F2A]/15 bg-[#EDF2EE] px-3 py-1.5 text-xs text-[#173F2A] hover:bg-[#E7F6EF] transition-colors"
            >
              {t(key)}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-[280px] max-h-[380px] overflow-y-auto bg-[#EDF2EE]/40 p-5 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full shrink-0 ${
                msg.sender === 'user'
                  ? 'bg-[#173F2A] text-white'
                  : 'bg-[#D1FAE5] text-[#173F2A]'
              }`}
            >
              {msg.sender === 'user' ? (
                <User className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bot className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div
              className={`max-w-[82%] rounded-2xl border px-4 py-3 text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-[#173F2A] text-white border-[#173F2A]'
                  : 'bg-white text-[#173F2A] border-[#173F2A]/10'
              }`}
            >
              <p>{msg.text}</p>
              <p
                className={`mt-1 text-xs ${
                  msg.sender === 'user' ? 'text-white/65' : 'text-[#64748B]'
                }`}
              >
                {msg.timestamp}
              </p>
            </div>
          </div>
        ))}

        {loading && <LoadingState message={t('copilot.thinking')} />}
      </div>

      <div className="border-t border-[#173F2A]/10 bg-white p-4 space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('copilot.placeholder')}
            aria-label={t('copilot.placeholder')}
            className="input-base flex-1 min-w-[200px]"
          />
          <button type="submit" disabled={!input.trim() || loading} className="btn-primary">
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{t('copilot.send')}</span>
          </button>
        </form>

        <VoiceInputButton compact onSendText={(spokenText) => sendMessage(spokenText)} />
      </div>
    </div>
  );
}

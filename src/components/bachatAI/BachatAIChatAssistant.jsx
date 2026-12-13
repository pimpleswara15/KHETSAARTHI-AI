import { useState } from 'react';
import { Bot, Check, Info, Send, User, X } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../hooks/useTranslation';
import { API_CONFIG } from '../../services/apiConfig';
import { apiRequest } from '../../services/apiClient';
import { formatCurrency, formatQuantity } from '../../utils/formatters';
import {
  findCropCatalogEntry,
  fromClientCrop,
  getReferencePrice,
} from '../../engine/index.js';
import VoiceInputButton from '../common/VoiceInputButton';
import LoadingState from '../common/LoadingState';

const SUGGESTION_KEYS = [
  'copilot.qSurplus',
  'copilot.qBestPath',
  'copilot.qPrice',
  'copilot.qLoss',
  'copilot.qBuyers',
];

const CROP_SYNONYMS = {
  Tomato: ['tomato', 'टमाटर', 'टोमॅटो'],
  Onion: ['onion', 'प्याज', 'कांदा', 'kanda'],
  Spinach: ['spinach', 'पालक', 'palak'],
  Potato: ['potato', 'आलू', 'बटाटा', 'batata'],
  Pomegranate: ['pomegranate', 'अनार', 'डाळिंब'],
  Okra: ['okra', 'भिंडी', 'भेंडी', 'bhendi'],
  Brinjal: ['brinjal', 'baingan', 'बैंगन', 'वांगे'],
};

const INTENT_PATTERN = /\b(add|record|save|log|create)\b|जोड़|जोड|नोंद|जोड़ें/iu;
const QUANTITY_PATTERN =
  /(\d+(?:\.\d+)?)\s*(kg|kgs|kilo|kilos|quintal|quintals|tonne|tonnes|किग्रा|किलो|क्विंटल|टन)/iu;
const NUMBER_PATTERN = /(\d+(?:\.\d+)?)/u;

function fill(template, vars) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
}

function localIso(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function parseHarvestCommand(text) {
  if (!INTENT_PATTERN.test(text)) return null;
  const lower = text.toLowerCase();

  const quantityMatch = lower.match(QUANTITY_PATTERN);
  const numberMatch = quantityMatch ? null : lower.match(NUMBER_PATTERN);
  if (!quantityMatch && !numberMatch) return null;

  const rawQty = Number((quantityMatch || numberMatch)[1]);
  if (!Number.isFinite(rawQty) || rawQty <= 0) return null;

  const unit = quantityMatch?.[2]?.toLowerCase() || 'kg';
  let qtyKg = rawQty;
  if (/quintal|क्विंटल/.test(unit)) qtyKg = rawQty * 100;
  else if (/tonne|टन/.test(unit)) qtyKg = rawQty * 1000;

  let cropName = null;
  for (const [canonical, synonyms] of Object.entries(CROP_SYNONYMS)) {
    if (synonyms.some((word) => lower.includes(word.toLowerCase()))) {
      cropName = canonical;
      break;
    }
  }
  if (!cropName) {
    const catalogMatch = Object.keys(CROP_SYNONYMS).find((name) =>
      lower.includes(name.toLowerCase())
    );
    cropName = catalogMatch || null;
  }

  if (!cropName) {
    return { type: 'add', missingCrop: true, qtyKg };
  }

  const harvestDate = /yesterday|कल|काल/u.test(lower)
    ? localIso(new Date(Date.now() - 86400000))
    : localIso(new Date());

  return {
    type: 'add',
    cropName,
    qtyKg: Math.round(qtyKg),
    harvestDate,
  };
}

export default function BachatAIChatAssistant({ onStateChange }) {
  const { t, language } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const { intelligenceOverview, farmerCrops, addCrop, farmerProfile } = useAppData();

  const [messages, setMessages] = useState(() => [
    {
      id: 'msg-init',
      sender: 'assistant',
      text: t('copilot.helpExample'),
      timestamp: t('copilot.sourceEngine'),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  // Which engine actually produced the last answer, so the badge never claims
  // an external AI reply that did not happen.
  const [sourceLabel, setSourceLabel] = useState(() => t('copilot.sourceEngine'));
  const [serviceNote, setServiceNote] = useState('');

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
    mandi: 'decide.mandi',
    direct: 'decide.direct',
    split: 'decide.split',
  };

  const timestampNow = () =>
    new Date().toLocaleTimeString(language === 'en' ? 'en-IN' : `${language}-IN`, {
      hour: '2-digit',
      minute: '2-digit',
    });

  const pushAssistant = (text) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text,
        timestamp: t('copilot.sourceEngine'),
      },
    ]);
  };

  const buildReply = (prompt) => {
    const lower = prompt.toLowerCase();

    if (farmerCrops.length === 0) {
      return t('copilot.noCrops');
    }

    const wantsPrice = /price|rate|भाव|किंमत|दर|₹/.test(lower);
    const wantsLoss = /loss|spoil|waste|नुकसान|खराब|नासाडी/.test(lower);
    const wantsBuyer = /buyer|खरेदीदार|खरीदार|enquir|चौकशी|पूछताछ/.test(lower);
    const wantsSurplus = /surplus|excess|अधिशेष|अतिरिक्त|जास्त/.test(lower);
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
        names: matchedNames.length > 0 ? matchedNames.join(', ') : t('deals.findBuyers'),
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
        path: t(pathKey[topPlan.bestPathId] || 'decide.mandi'),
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

  const proposeHarvest = (command) => {
    if (command.missingCrop) {
      pushAssistant(t('copilot.missingCrop'));
      return;
    }
    setMessages((prev) => [
      ...prev,
      {
        id: `confirm-${Date.now()}`,
        sender: 'assistant',
        kind: 'confirm',
        resolved: false,
        pending: command,
        text: fill(t('copilot.confirmBody'), {
          kg: command.qtyKg,
          crop: command.cropName,
          date: command.harvestDate,
        }),
        timestamp: t('copilot.helpTitle'),
      },
    ]);
  };

  const confirmHarvest = async (message) => {
    if (!message.pending || message.resolved) return;
    const { cropName, qtyKg, harvestDate } = message.pending;
    const category = findCropCatalogEntry(cropName)?.category || 'Vegetables';
    const price = getReferencePrice(cropName, farmerProfile.location)?.pricePerKg || 0;

    setMessages((prev) =>
      prev.map((item) =>
        item.id === message.id ? { ...item, resolved: true, outcome: 'saving' } : item
      )
    );

    try {
      await addCrop({
        cropName,
        category,
        harvestDate,
        harvestedQtyKg: qtyKg,
        committedQtyKg: 0,
        availableQtyKg: qtyKg,
        unit: 'kg',
        sellingPricePerKg: price,
        estimatedProductionCost: null,
        status: 'Available',
        description: 'Recorded by deterministic BachatAI copilot command.',
      });
      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id
            ? {
                ...item,
                resolved: true,
                outcome: 'added',
                text: fill(t('copilot.added'), { kg: qtyKg, crop: cropName }),
                timestamp: t('copilot.sourceEngine'),
              }
            : item
        )
      );
    } catch (err) {
      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id
            ? {
                ...item,
                resolved: true,
                outcome: 'error',
                text: fill(t('copilot.addFailed'), {
                  error: err?.message || t('quickAdd.errorSave'),
                }),
                timestamp: t('copilot.sourceEngine'),
              }
            : item
        )
      );
    }
  };

  const cancelHarvest = (message) => {
    setMessages((prev) =>
      prev.map((item) =>
        item.id === message.id
          ? {
              ...item,
              resolved: true,
              outcome: 'cancelled',
              text: t('copilot.cancelled'),
            }
          : item
      )
    );
  };

  // Real BachatAI Copilot call. The backend grounds the answer in this farmer's
  // persisted records and uses the configured LLM provider when one exists.
  const askServerCopilot = async (question) => {
    if (!isAuthenticated || user?.role !== 'farmer') return { reply: null, error: '' };

    try {
      const res = await apiRequest(API_CONFIG.endpoints.intelligence.copilot, {
        method: 'POST',
        body: { question, language },
      });
      return { reply: res?.data || null, error: '' };
    } catch (err) {
      return { reply: null, error: err?.message || '' };
    }
  };

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    setInput('');
    setLoading(true);
    setServiceNote('');
    if (onStateChange) onStateChange('processing');
    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        timestamp: timestampNow(),
      },
    ]);

    try {
      const command = parseHarvestCommand(trimmed);
      if (command) {
        proposeHarvest(command);
        return;
      }

      const { reply, error } = await askServerCopilot(trimmed);

      if (reply?.answer) {
        setSourceLabel(reply.modelLabel || t('copilot.sourceEngine'));
        pushAssistant(reply.answer);
      } else {
        // Never show a fabricated AI answer: fall back to the same grounded
        // engine the backend uses, and say plainly that the service was not reached.
        setSourceLabel(t('copilot.sourceEngine'));
        if (error) setServiceNote(t('copilot.serviceFallback'));
        pushAssistant(buildReply(trimmed));
      }
    } catch (err) {
      pushAssistant(err?.message || t('copilot.replyFailed'));
    } finally {
      setLoading(false);
      if (onStateChange) onStateChange('completed');
    }
  };

  return (
    <div className="surface-card overflow-hidden flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D4838]/10 bg-[#1E3227] text-white px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-[#8FBF9E]" aria-hidden="true" />
          <h3 className="text-sm font-semibold">{t('copilot.title')}</h3>
        </div>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white/75">
          {sourceLabel}
        </span>
      </div>

      <div className="border-b border-[#2D4838]/10 bg-[#E9F1EA] px-5 py-2.5 flex items-start gap-2 text-xs text-[#2D4838]/85">
        <Info className="mt-0.5 h-3.5 w-3.5 text-[#2D4838] shrink-0" aria-hidden="true" />
        <span>{t('copilot.intro')}</span>
      </div>

      {serviceNote && (
        <div className="border-b border-[#E27D60]/40 bg-[#F7DCD1] px-5 py-2 text-xs text-[#8A3D26]" role="status">
          {serviceNote}
        </div>
      )}

      <div className="border-b border-[#2D4838]/10 bg-white px-5 py-4">
        <VoiceInputButton variant="hero" onSendText={(spokenText) => sendMessage(spokenText)} />
        <div className="mt-3 rounded-lg bg-[#F3EDE2] px-3 py-2 text-center text-xs text-[#5E6B5F]">
          <p className="font-semibold text-[#2D4838]">{t('copilot.helpTitle')}</p>
          <p className="mt-0.5">{t('copilot.helpExample')}</p>
          <p className="mt-1">{t('copilot.commandHelp')}</p>
        </div>
      </div>

      <div className="border-b border-[#2D4838]/10 px-5 py-3 bg-white">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#5E6B5F]">
          {t('copilot.suggestedTitle')}
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTION_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => sendMessage(t(key))}
              className="min-h-[44px] rounded-full border border-[#2D4838]/15 bg-[#EAE3D6] px-3 py-1.5 text-xs text-[#2D4838] hover:bg-[#E9F1EA] transition-colors"
            >
              {t(key)}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-[280px] max-h-[420px] overflow-y-auto bg-[#EAE3D6]/40 p-5 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full shrink-0 ${
                msg.sender === 'user'
                  ? 'bg-[#2D4838] text-white'
                  : 'bg-[#D9E7DC] text-[#2D4838]'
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
                  ? 'bg-[#2D4838] text-white border-[#2D4838]'
                  : msg.outcome === 'error'
                  ? 'bg-[#F9EAE4] text-[#A83324] border-[#E3A392]'
                  : 'bg-white text-[#2D4838] border-[#2D4838]/10'
              }`}
            >
              {msg.kind === 'confirm' && !msg.resolved && (
                <p className="text-xs font-semibold uppercase tracking-wide text-[#2D4838]">
                  {t('copilot.confirmTitle')}
                </p>
              )}
              <p className={msg.kind === 'confirm' && !msg.resolved ? 'mt-1' : ''}>{msg.text}</p>

              {msg.kind === 'confirm' && !msg.resolved && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => confirmHarvest(msg)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#2D4838] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3227]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('copilot.confirmAdd')}
                  </button>
                  <button
                    type="button"
                    onClick={() => cancelHarvest(msg)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#2D4838]/20 px-3 py-1.5 text-xs font-semibold text-[#2D4838] hover:bg-[#EAE3D6]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('copilot.confirmCancel')}
                  </button>
                </div>
              )}

              <p
                className={`mt-1 text-xs ${
                  msg.sender === 'user' ? 'text-white/65' : 'text-[#5E6B5F]'
                }`}
              >
                {msg.timestamp}
              </p>
            </div>
          </div>
        ))}

        {loading && <LoadingState message={t('copilot.thinking')} />}
      </div>

      <div className="border-t border-[#2D4838]/10 bg-white p-4">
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
      </div>
    </div>
  );
}

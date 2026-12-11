import { useState } from 'react';
import { Bot, Info, Send, User } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useTranslation } from '../../hooks/useTranslation';
import { DEMO_MARKET_PRICES } from '../../data/demoMarketPrices';
import VoiceInputButton from '../common/VoiceInputButton';
import LoadingState from '../common/LoadingState';
import ErrorState from '../common/ErrorState';

const SUGGESTED_QUESTIONS = [
  'How should I sell my surplus tomatoes?',
  'Which market offers a better price?',
  'How much produce should I sell now?',
  'How can I reduce potential losses?',
];

export default function BachatAIChatAssistant({ onStateChange }) {
  const { language, t } = useTranslation();
  const { farmerCrops, buyers } = useAppData();

  const [messages, setMessages] = useState([
    {
      id: 'msg-init',
      sender: 'assistant',
      text: 'Hello! I am the BachatAI Demo Assistant (deterministic rule-based preview — no external LLM API is connected yet). Ask a question or use Voice Input below.',
      timestamp: 'Demo Assistant',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  const buildDeterministicReply = (prompt) => {
    const tomato = farmerCrops.find((c) => c.cropName.toLowerCase() === 'tomato');
    const availableTomato = tomato ? tomato.availableQtyKg : 0;
    const nashikTomato = DEMO_MARKET_PRICES.find((m) => m.crop === 'Tomato' && m.location.includes('Nashik'));
    const puneTomato = DEMO_MARKET_PRICES.find((m) => m.crop === 'Tomato' && m.location.includes('Pune'));
    const lower = prompt.toLowerCase();

    if (language === 'mr') {
      if (lower.includes('tomato') || lower.includes('surplus') || lower.includes('टोमॅटो')) {
        return `डेमो विश्लेषण (तुमच्या "माझे शेत" नोंदीनुसार): तुमच्याकडे ${availableTomato} किलो टोमॅटो उपलब्ध आहेत. Find Buyers मध्ये ${buyers.length} डेमो खरेदीदार उपलब्ध आहेत — अतिरिक्त साठ्यासाठी थेट चौकशी पाठवा आणि Smart Selling Simulator मध्ये टप्प्याटप्प्याने विक्री तपासा.`;
      }
      return 'डेमो सहाय्यक सूचना: हा नियम-आधारित डेमो सहाय्यक आहे (थेट AI मॉडेल जोडलेले नाही). अचूक आकडेवारीसाठी वर दिलेले बाजारभाव, अतिरिक्त साठा आणि सिम्युलेटर साधने वापरा.';
    }

    if (language === 'hi') {
      if (lower.includes('tomato') || lower.includes('surplus') || lower.includes('टमाटर')) {
        return `डेमो मार्गदर्शन (आपके "मेरा खेत" रिकॉर्ड के आधार पर): आपके पास ${availableTomato} किलो टमाटर उपलब्ध हैं। अतिरिक्त स्टॉक के लिए Find Buyers में ${buyers.length} डेमो खरीदारों से संपर्क करें और Smart Selling Simulator में आंशिक बिक्री की तुलना करें।`;
      }
      return 'डेमो सहायक नोट: यह नियम-आधारित डेमो पूर्वावलोकन है (कोई लाइव AI मॉडल जुड़ा नहीं है)। सटीक गणना के लिए बाज़ार भाव, अधिशेष और सिम्युलेटर टैब का उपयोग करें।';
    }

    if (lower.includes('tomato') || lower.includes('surplus')) {
      return `Deterministic guidance from My Farm: You currently list ${availableTomato} kg of available Tomato. Local 7-day baseline is ~840 kg; consider offering excess stock to grocery buyers in Find Buyers and comparing a partial sale in Smart Selling Simulator.`;
    }
    if (lower.includes('market') || lower.includes('price')) {
      return `Demo benchmark comparison: ${puneTomato?.market} shows ${puneTomato?.indicativePricePerKg} ₹/kg vs ${nashikTomato?.market} at ${nashikTomato?.indicativePricePerKg} ₹/kg. Factor in transportation cost inside the Smart Selling Simulator before choosing a yard.`;
    }
    if (lower.includes('sell now') || lower.includes('how much')) {
      return 'Use the Demand Prediction and Smart Selling Simulator tabs together: match immediate uncommitted sales to expected 7-day regional demand, and test holding vs partial sale scenarios with your transport costs.';
    }
    if (lower.includes('loss') || lower.includes('reduce')) {
      return 'To reduce post-harvest loss risk: (1) track committed vs uncommitted stock in My Farm, (2) run Surplus & Loss Detection early for perishables like Tomato and Spinach, and (3) contact matched grocery buyers before freshness windows narrow.';
    }
    return `Demo Assistant Note (not an external LLM): Based on your ${farmerCrops.length} registered crop lots, try asking about selling surplus tomatoes, comparing markets, or reducing potential losses.`;
  };

  const sendMessage = (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    setHasError(false);
    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    if (onStateChange) onStateChange('processing');

    setTimeout(() => {
      setLoading(false);
      if (onStateChange) onStateChange('completed');
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: buildDeterministicReply(trimmed),
          timestamp: 'Deterministic Demo Reply',
        },
      ]);
    }, 350);
  };

  return (
    <div className="surface-card overflow-hidden flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#173F2A]/10 bg-[#0B291E] text-white px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-[#34D399]" />
          <h3 className="text-sm font-semibold">{t('bachatAI.chat.title')}</h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setHasError((prev) => {
              const next = !prev;
              if (onStateChange) onStateChange(next ? 'error' : 'idle');
              return next;
            });
          }}
          className="text-xs font-medium text-white/75 hover:text-white"
        >
          {t('bachatAI.chat.simulateError')}
        </button>
      </div>

      <div className="border-b border-[#173F2A]/10 bg-[#F1F7F3] px-5 py-2.5 flex items-center gap-2 text-xs text-[#173F2A]/85">
        <Info className="h-3.5 w-3.5 text-[#286B45] shrink-0" />
        <span>{t('bachatAI.chat.langNote')}</span>
      </div>

      {/* Suggested Questions */}
      <div className="border-b border-[#173F2A]/10 px-5 py-3 bg-white">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] mb-2">
          {t('bachatAI.chat.suggestedTitle')}
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="rounded-full border border-[#173F2A]/15 bg-[#EDF2EE] px-3 py-1 text-xs text-[#173F2A] hover:bg-[#E7F6EF] transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation History */}
      <div className="p-5 space-y-4 min-h-[280px] max-h-[380px] overflow-y-auto bg-[#EDF2EE]/40">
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
              {msg.sender === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </div>
            <div
              className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed border ${
                msg.sender === 'user'
                  ? 'bg-[#173F2A] text-white border-[#173F2A]'
                  : 'bg-white text-[#173F2A] border-[#173F2A]/10'
              }`}
            >
              <p>{msg.text}</p>
              <p
                className={`mt-1 text-[10px] ${
                  msg.sender === 'user' ? 'text-white/65' : 'text-[#64748B]'
                }`}
              >
                {msg.timestamp}
              </p>
            </div>
          </div>
        ))}

        {loading && <LoadingState message="Preparing deterministic demo guidance..." />}
        {hasError && (
          <ErrorState
            message="Simulated error state for testing UI resilience. Click Try Again to clear."
            onRetry={() => setHasError(false)}
          />
        )}
      </div>

      {/* Input + Real Voice Input */}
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
            placeholder={t('bachatAI.chat.placeholder')}
            aria-label={t('bachatAI.chat.placeholder')}
            className="input-base flex-1 min-w-[200px]"
          />
          <button type="submit" disabled={!input.trim() || loading} className="btn-primary">
            <Send className="h-4 w-4" />
            <span>{t('bachatAI.chat.send')}</span>
          </button>
        </form>

        <VoiceInputButton
          compact
          onSendText={(spokenText) => {
            sendMessage(spokenText);
          }}
        />
      </div>
    </div>
  );
}

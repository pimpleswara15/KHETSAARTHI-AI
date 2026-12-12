import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Square, AlertCircle } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

const SPEECH_LANG_MAP = {
  en: 'en-IN',
  mr: 'mr-IN',
  hi: 'hi-IN',
};

/**
 * Real browser Web Speech API voice input component.
 * Supports start/stop recording, language selection (en-IN, mr-IN, hi-IN),
 * permission & error handling, unsupported browser fallback, and editable transcript before sending.
 */
export default function VoiceInputButton({ onSendText, compact = false, variant = 'default' }) {
  const { language, t } = useTranslation();
  const [voiceLang, setVoiceLang] = useState(SPEECH_LANG_MAP[language] || 'en-IN');
  const [status, setStatus] = useState('idle'); // idle | listening | unsupported | denied | error
  const [errorMsg, setErrorMsg] = useState('');
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    setVoiceLang(SPEECH_LANG_MAP[language] || 'en-IN');
  }, [language]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognitionCtor);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setStatus('idle');
  };

  const startListening = () => {
    setErrorMsg('');
    if (!SpeechRecognitionCtor) {
      setStatus('unsupported');
      setErrorMsg(t('voice.unsupported'));
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = voiceLang;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setStatus('listening');
      };

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i += 1) {
          combined += event.results[i][0].transcript;
        }
        setTranscript(combined.trim());
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setStatus('denied');
          setErrorMsg(t('voice.permissionDenied'));
        } else if (event.error === 'no-speech') {
          setStatus('error');
          setErrorMsg(t('voice.noSpeech'));
        } else {
          setStatus('error');
          setErrorMsg(`${t('voice.errorGeneric')} (${event.error})`);
        }
      };

      recognition.onend = () => {
        setStatus((prev) => (prev === 'listening' ? 'idle' : prev));
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setStatus('error');
      setErrorMsg(t('voice.errorGeneric'));
    }
  };

  const handleSend = () => {
    const clean = transcript.trim();
    if (!clean) return;
    if (onSendText) onSendText(clean);
    setTranscript('');
  };

  return (
    <div className="space-y-2.5">
      {variant === 'hero' ? (
        <div className="flex flex-col items-center gap-2 py-1">
          <button
            type="button"
            onClick={status === 'listening' ? stopListening : startListening}
            disabled={!isSupported && status !== 'listening'}
            aria-label={status === 'listening' ? t('voice.stop') : t('voice.start')}
            className={`flex h-20 w-20 items-center justify-center rounded-full border-2 transition-colors ${
              status === 'listening'
                ? 'border-[#B91C1C]/50 bg-[#FEF2F2] text-[#B91C1C]'
                : 'border-[#286B45]/40 bg-[#E7F6EF] text-[#173F2A] hover:bg-[#D1FAE5]'
            } disabled:opacity-50`}
          >
            {status === 'listening' ? (
              <Square className="h-8 w-8 fill-current animate-pulse" aria-hidden="true" />
            ) : isSupported ? (
              <Mic className="h-8 w-8" aria-hidden="true" />
            ) : (
              <MicOff className="h-8 w-8" aria-hidden="true" />
            )}
          </button>
          <p className="text-sm font-semibold text-[#0F1F18]">
            {status === 'listening' ? t('copilot.listening') : t('copilot.heroMic')}
          </p>
          <select
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value)}
            disabled={status === 'listening'}
            aria-label={t('voice.recognitionLanguage')}
            className="min-h-[44px] rounded-lg border border-[#173F2A]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#173F2A] focus:border-[#286B45] focus:outline-none"
          >
            <option value="en-IN">English (en-IN)</option>
            <option value="mr-IN">मराठी (mr-IN)</option>
            <option value="hi-IN">हिन्दी (hi-IN)</option>
          </select>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value)}
            disabled={status === 'listening'}
            aria-label={t('voice.recognitionLanguage')}
            className="min-h-[44px] rounded-lg border border-[#173F2A]/20 bg-white px-2.5 py-2 text-xs font-medium text-[#173F2A] focus:border-[#286B45] focus:outline-none"
          >
            <option value="en-IN">English (en-IN)</option>
            <option value="mr-IN">मराठी (mr-IN)</option>
            <option value="hi-IN">हिन्दी (hi-IN)</option>
          </select>

          {status === 'listening' ? (
            <button
              type="button"
              onClick={stopListening}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
            >
              <Square className="h-3.5 w-3.5 fill-current animate-pulse" />
              <span>{t('voice.stop')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={startListening}
              disabled={!isSupported}
              title={!isSupported ? t('voice.unsupported') : t('voice.start')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#173F2A]/20 bg-white px-3 py-2 text-xs font-medium text-[#173F2A] hover:bg-[#EDF2EE] disabled:opacity-50"
            >
              {isSupported ? (
                <Mic className="h-3.5 w-3.5 text-[#286B45]" />
              ) : (
                <MicOff className="h-3.5 w-3.5 text-[#64748B]" />
              )}
              <span>{t('voice.start')}</span>
            </button>
          )}

          {status === 'listening' && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#286B45]">
              <span className="h-2 w-2 rounded-full bg-[#286B45] animate-ping" />
              {t('voice.listening')}
            </span>
          )}
        </div>
      )}

      {!isSupported && (
        <p className="text-xs text-[#64748B] flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{t('voice.unsupported')}</span>
        </p>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
          {errorMsg}
        </div>
      )}

      {(variant === 'hero' ? Boolean(transcript) : transcript || !compact) && (
        <div className="rounded-lg border border-[#173F2A]/15 bg-[#EDF2EE]/70 p-2.5 space-y-2">
          <p className="text-xs text-[#64748B]">{t('voice.editableHint')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={t(variant === 'hero' ? 'copilot.placeholder' : 'bachatAI.chat.placeholder')}
              aria-label={t('voice.transcriptLabel')}
              className="input-base min-h-[44px] flex-1 min-w-[180px] py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!transcript.trim()}
              className="btn-primary min-h-[44px] py-1.5 px-3 text-xs"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{t('voice.sendToTool')}</span>
            </button>
            {transcript && (
              <button
                type="button"
                onClick={() => setTranscript('')}
                className="btn-secondary min-h-[44px] py-1.5 px-2.5 text-xs"
              >
                {t('voice.clear')}
              </button>
            )}
          </div>
          <p className="text-xs text-[#64748B]">{t('voice.supportNote')}</p>
        </div>
      )}
    </div>
  );
}

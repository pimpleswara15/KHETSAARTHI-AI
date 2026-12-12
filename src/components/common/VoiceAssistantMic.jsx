import { useEffect, useRef, useState } from 'react';
import { Square, Volume2, VolumeX, X } from 'lucide-react';
import { useVoiceAssistant } from '../../context/VoiceAssistantContext';
import { VOICE_LANGUAGES } from '../../services/voiceIntents';

const TONE_CLASS = {
  success: 'border-[#286B45]/30 bg-[#D1FAE5]/60 text-[#173F2A]',
  warn: 'border-[#F59E0B]/40 bg-[#FEF3C7]/70 text-[#7C2D12]',
  error: 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]',
  info: 'border-[#0F1F18]/12 bg-[#F6F8F5] text-[#0F1F18]',
};

/**
 * Global voice assistant trigger.
 *
 * The whole interface is one small microphone button; the compact panel only
 * appears after the user taps it, so no page carries a permanent assistant card.
 */
export default function VoiceAssistantMic() {
  const {
    supported,
    status,
    lang,
    setLang,
    transcript,
    feedback,
    pending,
    muted,
    setMuted,
    startListening,
    stopListening,
    confirmPending,
    cancelPending,
    isListening,
  } = useVoiceAssistant();

  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleMicClick = () => {
    if (!open) {
      setOpen(true);
      return;
    }
    if (isListening) stopListening();
    else startListening();
  };

  const statusLine = !supported
    ? 'Voice input is not supported in this browser.'
    : isListening
    ? 'Listening… speak now.'
    : status === 'denied'
    ? 'Microphone access is blocked.'
    : 'Tap 🎤 and say “open my crops” or “update tomato price to 30”.';

  return (
    <div ref={wrapRef} className="fixed bottom-[84px] right-3 z-40 flex flex-col items-end gap-2 lg:bottom-6 lg:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="Voice assistant"
          className="w-[min(19rem,calc(100vw-1.5rem))] rounded-xl border border-[#0F1F18]/12 bg-white/97 p-3 shadow-[0_10px_30px_rgba(15,31,24,0.18)] backdrop-blur space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#0F1F18]">Voice assistant</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close voice assistant"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F6F8F5] hover:text-[#0F1F18]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            {VOICE_LANGUAGES.map((option) => (
              <button
                key={option.code}
                type="button"
                onClick={() => setLang(option.code)}
                disabled={isListening}
                aria-pressed={lang === option.code}
                className={`flex-1 rounded-md border px-1.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                  lang === option.code
                    ? 'border-[#173F2A] bg-[#D1FAE5]/60 text-[#173F2A]'
                    : 'border-[#0F1F18]/12 bg-white text-[#64748B] hover:bg-[#F6F8F5]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <p className="text-[11px] leading-snug text-[#64748B]" aria-live="polite">
            {statusLine}
          </p>

          {transcript && (
            <p className="rounded-md bg-[#F6F8F5] px-2 py-1 text-[11px] italic text-[#0F1F18]/80">
              “{transcript}”
            </p>
          )}

          {feedback && (
            <p
              role="status"
              className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                TONE_CLASS[feedback.tone] || TONE_CLASS.info
              }`}
            >
              {feedback.text}
            </p>
          )}

          {pending && (
            <div className="rounded-md border border-[#F59E0B]/40 bg-[#FEF3C7]/70 p-2 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#7C2D12]">{pending.prompt}</p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={confirmPending}
                  className="flex-1 rounded-md bg-[#173F2A] px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0F1F18]"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={cancelPending}
                  className="flex-1 rounded-md border border-[#7C2D12]/25 bg-white px-2 py-1.5 text-[11px] font-semibold text-[#7C2D12] hover:bg-[#FEF3C7]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-1.5 border-t border-[#0F1F18]/10 pt-1.5">
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              aria-pressed={muted}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-[#64748B] hover:bg-[#F6F8F5] hover:text-[#0F1F18]"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {muted ? 'Spoken replies off' : 'Spoken replies on'}
            </button>

            {isListening && (
              <button
                type="button"
                onClick={stopListening}
                className="inline-flex items-center gap-1 rounded-md border border-[#B91C1C]/40 bg-[#FEF2F2] px-2 py-1 text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]"
              >
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                Stop
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleMicClick}
        aria-label={isListening ? 'Stop voice assistant' : 'Start voice assistant'}
        aria-expanded={open}
        title={supported ? 'Voice assistant' : 'Voice input not supported in this browser'}
        className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-[0_4px_14px_rgba(15,31,24,0.18)] transition-colors ${
          isListening
            ? 'border-[#B91C1C]/50 bg-[#FEF2F2]'
            : 'border-[#173F2A]/20 bg-white/95 hover:bg-[#F6F8F5]'
        } ${supported ? '' : 'opacity-60'}`}
      >
        <span aria-hidden="true" className="text-base leading-none">
          🎤
        </span>
        {isListening && (
          <span className="absolute inset-0 animate-ping rounded-full border-2 border-[#B91C1C]/40" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

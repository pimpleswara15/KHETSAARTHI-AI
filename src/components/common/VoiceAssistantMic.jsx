import { useEffect, useRef, useState } from 'react';
import { Square, Volume2, VolumeX, X } from 'lucide-react';
import { useVoiceAssistant } from '../../context/VoiceAssistantContext';
import { VOICE_LANGUAGES } from '../../services/voiceIntents';

const TONE_CLASS = {
  success: 'border-[#2D4838]/30 bg-[#D9E7DC]/60 text-[#2D4838]',
  warn: 'border-[#E27D60]/40 bg-[#F7DCD1]/70 text-[#8A3D26]',
  error: 'border-[#E3A392] bg-[#F9EAE4] text-[#A83324]',
  info: 'border-[#2D4838]/12 bg-[#F3EDE2] text-[#2D4838]',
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
          className="w-[min(19rem,calc(100vw-1.5rem))] rounded-xl border border-[#2D4838]/12 bg-white/97 p-3 shadow-[0_10px_30px_rgba(15,31,24,0.18)] backdrop-blur space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#2D4838]">Voice assistant</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close voice assistant"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#5E6B5F] hover:bg-[#F3EDE2] hover:text-[#2D4838]"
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
                    ? 'border-[#2D4838] bg-[#D9E7DC]/60 text-[#2D4838]'
                    : 'border-[#2D4838]/12 bg-white text-[#5E6B5F] hover:bg-[#F3EDE2]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <p className="text-[11px] leading-snug text-[#5E6B5F]" aria-live="polite">
            {statusLine}
          </p>

          {transcript && (
            <p className="rounded-md bg-[#F3EDE2] px-2 py-1 text-[11px] italic text-[#2D4838]/80">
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
            <div className="rounded-md border border-[#E27D60]/40 bg-[#F7DCD1]/70 p-2 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#8A3D26]">{pending.prompt}</p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={confirmPending}
                  className="flex-1 rounded-md bg-[#2D4838] px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1E3227]"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={cancelPending}
                  className="flex-1 rounded-md border border-[#8A3D26]/25 bg-white px-2 py-1.5 text-[11px] font-semibold text-[#8A3D26] hover:bg-[#F7DCD1]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-1.5 border-t border-[#2D4838]/10 pt-1.5">
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              aria-pressed={muted}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-[#5E6B5F] hover:bg-[#F3EDE2] hover:text-[#2D4838]"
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
                className="inline-flex items-center gap-1 rounded-md border border-[#A83324]/40 bg-[#F9EAE4] px-2 py-1 text-[11px] font-semibold text-[#A83324] hover:bg-[#F7E4DC]"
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
            ? 'border-[#A83324]/50 bg-[#F9EAE4]'
            : 'border-[#2D4838]/20 bg-white/95 hover:bg-[#F3EDE2]'
        } ${supported ? '' : 'opacity-60'}`}
      >
        <span aria-hidden="true" className="text-base leading-none">
          🎤
        </span>
        {isListening && (
          <span className="absolute inset-0 animate-ping rounded-full border-2 border-[#A83324]/40" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

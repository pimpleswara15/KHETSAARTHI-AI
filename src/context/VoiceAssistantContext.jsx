import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useAppData } from './AppDataContext';
import { useTranslation } from '../hooks/useTranslation';
import { parseVoiceCommand, resolveRolePath, speechCodeFor, VOICE_LANGUAGES } from '../services/voiceIntents';

const VoiceAssistantContext = createContext(null);

function getRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

/**
 * One shared voice assistant for the whole application.
 *
 * A single SpeechRecognition instance is created on demand (never per page),
 * recognition is non-continuous and user-initiated, and every action runs
 * through the existing application APIs in AppDataContext so role checks,
 * validation and error handling stay exactly where they already are.
 */
export function VoiceAssistantProvider({ children }) {
  const navigate = useNavigate();
  const { language } = useTranslation();
  const { activeRole, isAuthenticated, isDemoMode } = useAuth();
  const { farmerCrops, updateCrop, deleteCrop } = useAppData();

  const [lang, setLang] = useState(language || 'en');
  const [status, setStatus] = useState('idle'); // idle | listening | unsupported | denied | error
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState(null); // { text, tone }
  const [pending, setPending] = useState(null); // confirmation request
  const [muted, setMuted] = useState(false);

  const recognitionRef = useRef(null);
  const gotResultRef = useRef(false);

  useEffect(() => {
    if (language && VOICE_LANGUAGES.some((l) => l.code === language)) {
      setLang(language);
    }
  }, [language]);

  const speak = useCallback(
    (text) => {
      if (muted || typeof window === 'undefined' || !window.speechSynthesis) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new window.SpeechSynthesisUtterance(text);
        utterance.lang = speechCodeFor(lang);
        window.speechSynthesis.speak(utterance);
      } catch {
        // Speech output is a convenience; visible feedback still appears.
      }
    },
    [lang, muted]
  );

  const report = useCallback(
    (text, tone = 'info') => {
      setFeedback({ text, tone });
      speak(text);
    },
    [speak]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors on browsers that already ended the session.
      }
    }
    setStatus((prev) => (prev === 'listening' ? 'idle' : prev));
  }, []);

  const runPending = useCallback(async () => {
    if (!pending) return;
    const current = pending;
    setPending(null);

    try {
      if (current.kind === 'delete-crop') {
        await deleteCrop(current.cropId);
        report(
          isDemoMode
            ? `${current.cropName} removed from the offline demo data.`
            : `${current.cropName} crop removed.`,
          'success'
        );
      } else if (current.kind === 'update-crop-price') {
        await updateCrop(current.cropId, { sellingPricePerKg: current.price });
        report(
          isDemoMode
            ? `${current.cropName} price set to ₹${current.price} per kg in demo data.`
            : `${current.cropName} price updated to ₹${current.price} per kg.`,
          'success'
        );
      }
    } catch (err) {
      report(err?.message || 'The action could not be completed.', 'error');
    }
  }, [pending, deleteCrop, updateCrop, report, isDemoMode]);

  const executeCommand = useCallback(
    (spoken) => {
      const role = activeRole || null;
      const result = parseVoiceCommand(spoken, { role, crops: farmerCrops || [] });

      if (result.type === 'confirm') {
        if (pending) {
          runPending();
        } else {
          report('There is nothing waiting for confirmation.', 'info');
        }
        return;
      }

      if (result.type === 'cancel') {
        if (pending) {
          setPending(null);
          report('Cancelled. Nothing was changed.', 'info');
        } else {
          report('Cancelled.', 'info');
        }
        return;
      }

      if (result.type === 'navigate') {
        navigate(result.path);
        // A login redirect is not a success: say why we are opening sign-in.
        report(
          result.message || `Opening ${result.label}.`,
          result.requiresAuth ? 'warn' : 'success'
        );
        return;
      }

      if (result.type === 'action') {
        if (result.action === 'delete-crop') {
          setPending({
            kind: 'delete-crop',
            cropId: result.crop.id,
            cropName: result.crop.cropName,
            prompt: `Delete the ${result.crop.cropName} crop lot? This cannot be undone.`,
          });
          report(`Delete ${result.crop.cropName}? Please confirm.`, 'warn');
          return;
        }

        if (result.action === 'update-crop-price') {
          setPending({
            kind: 'update-crop-price',
            cropId: result.crop.id,
            cropName: result.crop.cropName,
            price: result.price,
            prompt: `Set ${result.crop.cropName} price to ₹${result.price} per kg?`,
          });
          report(`Set ${result.crop.cropName} price to ${result.price} rupees. Please confirm.`, 'warn');
          return;
        }

        if (result.action === 'add-crop') {
          if (role !== 'farmer') {
            report('Only a farmer account can add crops.', 'error');
            return;
          }
          // Open the existing crops page with its add-crop form requested.
          navigate('/farmer/harvest?add=1');
          report('Opening the add crop form.', 'success');
          return;
        }

        if (result.action === 'update-profile') {
          const path = resolveRolePath('profile', role);
          if (!path) {
            report('I could not work out which profile to open. Please sign in again.', 'error');
            return;
          }
          navigate(path);
          report('Opening your profile.', 'success');
          return;
        }
      }

      report(result.message || 'I did not understand that command.', result.type === 'clarify' ? 'warn' : 'info');
    },
    [activeRole, farmerCrops, navigate, report, pending, runPending]
  );

  // The recognizer is created once and keeps its original handlers, so it must
  // call through a ref to always reach the current command executor (otherwise
  // a pending confirmation could be handled by a stale closure).
  const executeRef = useRef(executeCommand);
  useEffect(() => {
    executeRef.current = executeCommand;
  }, [executeCommand]);

  const startListening = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setStatus('unsupported');
      setFeedback({
        text: 'Voice input needs Chrome, Edge or another browser with the Web Speech API.',
        tone: 'error',
      });
      return;
    }

    setFeedback(null);
    setTranscript('');

    try {
      // Reuse a single recognition object: repeated taps never stack sessions.
      if (!recognitionRef.current) {
        const recognition = new Ctor();
        recognition.interimResults = false;
        recognition.continuous = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => setStatus('listening');

        recognition.onresult = (event) => {
          gotResultRef.current = true;
          const said = event.results?.[0]?.[0]?.transcript || '';
          setTranscript(said.trim());
          executeRef.current(said);
        };

        recognition.onerror = (event) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setStatus('denied');
            setFeedback({
              text: 'Microphone permission was blocked. Allow microphone access and try again.',
              tone: 'error',
            });
          } else if (event.error === 'no-speech') {
            setStatus('idle');
            setFeedback({ text: 'I did not hear anything. Tap the microphone and try again.', tone: 'warn' });
          } else if (event.error === 'aborted') {
            setStatus('idle');
          } else {
            setStatus('error');
            setFeedback({ text: `Voice recognition failed (${event.error}).`, tone: 'error' });
          }
        };

        recognition.onend = () => {
          setStatus((prev) => (prev === 'listening' ? 'idle' : prev));
          gotResultRef.current = false;
        };

        recognitionRef.current = recognition;
      }

      recognitionRef.current.lang = speechCodeFor(lang);
      recognitionRef.current.start();
    } catch {
      setStatus('error');
      setFeedback({ text: 'Voice recognition could not start. Please try again.', tone: 'error' });
    }
  }, [lang, executeCommand]);

  // Release the microphone when the app unmounts.
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore teardown errors.
        }
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const value = useMemo(
    () => ({
      supported: Boolean(getRecognitionCtor()),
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
      confirmPending: runPending,
      cancelPending: () => {
        setPending(null);
        setFeedback({ text: 'Cancelled. Nothing was changed.', tone: 'info' });
      },
      isListening: status === 'listening',
    }),
    [status, lang, transcript, feedback, pending, muted, startListening, stopListening, runPending]
  );

  return (
    <VoiceAssistantContext.Provider value={value}>{children}</VoiceAssistantContext.Provider>
  );
}

export function useVoiceAssistant() {
  const ctx = useContext(VoiceAssistantContext);
  if (!ctx) {
    throw new Error('useVoiceAssistant must be used inside a VoiceAssistantProvider');
  }
  return ctx;
}

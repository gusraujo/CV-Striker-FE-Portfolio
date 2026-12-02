'use client';

import { useEffect, useState } from 'react';
import {
  FEEDBACK_PULSE_EVENT,
  FeedbackRating,
  FeedbackRequest,
  canShowFeedbackPulse,
  consumeQueuedFeedbackRequest,
  feedbackSentiment,
  loadFeedbackPulseState,
  markFeedbackDismissed,
  markFeedbackPromptShown,
  markFeedbackSubmitted,
  resetFeedbackPulseState,
  saveFeedbackPulseState,
} from '@/lib/feedback-pulse';
import { track } from '@/lib/analytics';

type FeedbackStep = 'rating' | 'comment' | 'thanks';

const RATING_OPTIONS: { value: FeedbackRating; label: string; emoji: string; tone: string }[] = [
  { value: 1, label: 'Ruim', emoji: '😞', tone: 'hover:border-danger/40 hover:text-danger' },
  { value: 2, label: 'Regular', emoji: '😐', tone: 'hover:border-warning/50 hover:text-warning' },
  { value: 3, label: 'Boa', emoji: '😊', tone: 'hover:border-success/40 hover:text-success' },
];

const FEATURE_LABELS: Record<FeedbackRequest['feature'], string> = {
  resume_analysis: 'a analise',
  ai_rewrite: 'a melhoria com IA',
  translation: 'a traducao',
  job_search: 'a busca de vagas',
};

const FEEDBACK_FEATURES = Object.keys(FEATURE_LABELS) as FeedbackRequest['feature'][];

function debugRequestFromUrl(): FeedbackRequest | null {
  const feature = new URLSearchParams(window.location.search).get('feedbackPulse');
  if (!feature || !FEEDBACK_FEATURES.includes(feature as FeedbackRequest['feature'])) return null;

  resetFeedbackPulseState();

  return {
    feature: feature as FeedbackRequest['feature'],
    trigger: 'debug_query',
    metadata: { debug: true },
    queuedAt: Date.now(),
  };
}

function requestToProperties(request: FeedbackRequest) {
  return {
    feature: request.feature,
    trigger: request.trigger,
    queued_age_ms: Date.now() - request.queuedAt,
    ...request.metadata,
  };
}

export function FeedbackPulseHost() {
  const [request, setRequest] = useState<FeedbackRequest | null>(null);
  const [step, setStep] = useState<FeedbackStep>('rating');
  const [rating, setRating] = useState<FeedbackRating | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    function maybeShow(nextRequest: FeedbackRequest | null) {
      if (!nextRequest) return;

      const state = loadFeedbackPulseState();
      if (!canShowFeedbackPulse(state, nextRequest.feature)) return;

      const nextState = markFeedbackPromptShown(state, nextRequest.feature);
      saveFeedbackPulseState(nextState);

      setRequest(nextRequest);
      setStep('rating');
      setRating(null);
      setMessage('');

      track('feedback_prompt_shown', requestToProperties(nextRequest));
    }

    const timer = window.setTimeout(() => {
      maybeShow(debugRequestFromUrl() ?? consumeQueuedFeedbackRequest());
    }, 700);

    const handleRequest = (event: Event) => {
      const customEvent = event as CustomEvent<FeedbackRequest>;
      maybeShow(customEvent.detail);
    };

    window.addEventListener(FEEDBACK_PULSE_EVENT, handleRequest);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(FEEDBACK_PULSE_EVENT, handleRequest);
    };
  }, []);

  function dismiss() {
    if (!request) return;

    const state = markFeedbackDismissed(loadFeedbackPulseState());
    saveFeedbackPulseState(state);

    track('feedback_prompt_dismissed', requestToProperties(request));
    setRequest(null);
  }

  function chooseRating(nextRating: FeedbackRating) {
    setRating(nextRating);
    setStep('comment');
  }

  function submit() {
    if (!request || !rating) return;

    const trimmed = message.trim();
    const state = markFeedbackSubmitted(loadFeedbackPulseState(), request.feature);
    saveFeedbackPulseState(state);

    track('feedback_submitted', {
      ...requestToProperties(request),
      rating,
      sentiment: feedbackSentiment(rating),
      has_message: trimmed.length > 0,
      message_length: trimmed.length,
      message: trimmed || undefined,
    });

    setStep('thanks');
    window.setTimeout(() => setRequest(null), 1600);
  }

  if (!request) return null;

  return (
    <aside
      aria-live="polite"
      className="fixed bottom-5 right-5 z-40 w-[calc(100vw-2.5rem)] max-w-sm overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_18px_60px_rgba(36,22,75,0.18)]"
      style={{ animation: 'feedbackPulseIn 0.22s cubic-bezier(0.16,1,0.3,1) both' }}
    >
      <style>{`
        @keyframes feedbackPulseIn {
          from { opacity: 0; transform: translateY(12px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      <div className="p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-accent">
              Feedback rápido
            </p>
            <h2 className="mt-1 text-base font-black text-dark">
              {step === 'thanks'
                ? 'Obrigado pelo retorno'
                : `Como foi ${FEATURE_LABELS[request.feature]}?`}
            </h2>
          </div>
          {step !== 'thanks' && (
            <button
              type="button"
              onClick={dismiss}
              className="shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-muted hover:text-dark"
              aria-label="Fechar feedback"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M2 2l10 10M12 2L2 12" />
              </svg>
            </button>
          )}
        </div>

        {step === 'rating' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {RATING_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => chooseRating(option.value)}
                  className={`flex flex-col items-center gap-1 rounded-xl border border-border bg-surface-muted/55 px-3 py-2.5 text-xs font-black text-dark transition-all hover:-translate-y-0.5 ${option.tone}`}
                >
                  <span className="text-base leading-none">{option.emoji}</span>
                  {option.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={dismiss}
              className="w-full text-center text-[11px] font-semibold text-muted/60 transition-colors hover:text-muted"
            >
              Agora não
            </button>
          </div>
        )}

        {step === 'comment' && (
          <div className="space-y-3">
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Se quiser, conte rapidinho o que faltou ou o que funcionou bem."
              className="w-full resize-none rounded-xl border border-border bg-surface-muted/45 px-3 py-2.5 text-sm text-dark placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={dismiss}
                className="text-xs font-bold text-muted transition-colors hover:text-dark"
              >
                Pular
              </button>
              <button
                type="button"
                onClick={submit}
                className="rounded-xl bg-accent px-4 py-2 text-sm font-black text-white shadow-sm shadow-accent/20 transition-all hover:-translate-y-0.5 hover:bg-accent-hover"
              >
                Enviar
              </button>
            </div>
          </div>
        )}

        {step === 'thanks' && (
          <p className="text-sm font-semibold leading-relaxed text-muted">
            Isso ajuda a gente a melhorar o CV Striker onde mais importa.
          </p>
        )}
      </div>
    </aside>
  );
}

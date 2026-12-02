export type FeedbackFeature = 'resume_analysis' | 'ai_rewrite' | 'translation' | 'job_search';

export type FeedbackRating = 1 | 2 | 3;

export type FeedbackRequestMetadata = Record<string, string | number | boolean | null | undefined>;

export type FeedbackRequest = {
  feature: FeedbackFeature;
  trigger: string;
  metadata?: FeedbackRequestMetadata;
  queuedAt: number;
};

export type FeedbackPulseState = {
  globalLastPromptAt?: number;
  pauseUntil?: number;
  dismissalsInRow: number;
  featureLastPromptAt: Partial<Record<FeedbackFeature, number>>;
  featureLastSubmittedAt: Partial<Record<FeedbackFeature, number>>;
};

export const FEEDBACK_PULSE_EVENT = 'cvstriker:feedback-pulse:requested';

const STATE_KEY = 'cvstriker:feedback-pulse:v1';
const REQUEST_KEY = 'cvstriker:feedback-pulse:request';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const GLOBAL_COOLDOWN_MS = 7 * ONE_DAY_MS;
const FEATURE_COOLDOWN_MS = 30 * ONE_DAY_MS;

export const DEFAULT_FEEDBACK_STATE: FeedbackPulseState = {
  dismissalsInRow: 0,
  featureLastPromptAt: {},
  featureLastSubmittedAt: {},
};

export function canShowFeedbackPulse(
  state: FeedbackPulseState,
  feature: FeedbackFeature,
  now = Date.now(),
): boolean {
  if (state.pauseUntil && state.pauseUntil > now) return false;

  if (state.globalLastPromptAt && now - state.globalLastPromptAt < GLOBAL_COOLDOWN_MS) {
    return false;
  }

  const featureLastPromptAt = state.featureLastPromptAt[feature];
  if (featureLastPromptAt && now - featureLastPromptAt < FEATURE_COOLDOWN_MS) {
    return false;
  }

  const featureLastSubmittedAt = state.featureLastSubmittedAt[feature];
  if (featureLastSubmittedAt && now - featureLastSubmittedAt < FEATURE_COOLDOWN_MS) {
    return false;
  }

  return true;
}

export function markFeedbackPromptShown(
  state: FeedbackPulseState,
  feature: FeedbackFeature,
  now = Date.now(),
): FeedbackPulseState {
  return {
    ...state,
    globalLastPromptAt: now,
    featureLastPromptAt: {
      ...state.featureLastPromptAt,
      [feature]: now,
    },
  };
}

export function markFeedbackDismissed(
  state: FeedbackPulseState,
  now = Date.now(),
): FeedbackPulseState {
  const dismissalsInRow = state.dismissalsInRow + 1;

  return {
    ...state,
    dismissalsInRow,
    pauseUntil: dismissalsInRow >= 2 ? now + FEATURE_COOLDOWN_MS : state.pauseUntil,
  };
}

export function markFeedbackSubmitted(
  state: FeedbackPulseState,
  feature: FeedbackFeature,
  now = Date.now(),
): FeedbackPulseState {
  return {
    ...state,
    dismissalsInRow: 0,
    pauseUntil: undefined,
    featureLastSubmittedAt: {
      ...state.featureLastSubmittedAt,
      [feature]: now,
    },
  };
}

export function loadFeedbackPulseState(): FeedbackPulseState {
  if (typeof window === 'undefined') return DEFAULT_FEEDBACK_STATE;

  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) return DEFAULT_FEEDBACK_STATE;
    const parsed = JSON.parse(raw) as Partial<FeedbackPulseState>;

    return {
      ...DEFAULT_FEEDBACK_STATE,
      ...parsed,
      featureLastPromptAt: parsed.featureLastPromptAt ?? {},
      featureLastSubmittedAt: parsed.featureLastSubmittedAt ?? {},
    };
  } catch {
    return DEFAULT_FEEDBACK_STATE;
  }
}

export function saveFeedbackPulseState(state: FeedbackPulseState): void {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Feedback should never break the product flow.
  }
}

export function resetFeedbackPulseState(): void {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.removeItem(STATE_KEY);
    window.sessionStorage.removeItem(REQUEST_KEY);
  } catch {
    // Feedback state reset is only a validation helper.
  }
}

export function requestFeedbackPulse(
  feature: FeedbackFeature,
  metadata?: FeedbackRequestMetadata,
  trigger = 'after_success',
): void {
  if (typeof window === 'undefined') return;

  const request: FeedbackRequest = {
    feature,
    trigger,
    metadata,
    queuedAt: Date.now(),
  };

  try {
    window.sessionStorage.setItem(REQUEST_KEY, JSON.stringify(request));
  } catch {
    // The custom event still lets the current page show the prompt.
  }

  window.dispatchEvent(new CustomEvent<FeedbackRequest>(FEEDBACK_PULSE_EVENT, { detail: request }));
}

export function consumeQueuedFeedbackRequest(): FeedbackRequest | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.sessionStorage.getItem(REQUEST_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(REQUEST_KEY);
    return JSON.parse(raw) as FeedbackRequest;
  } catch {
    return null;
  }
}

export function feedbackSentiment(rating: FeedbackRating): 'negative' | 'neutral' | 'positive' {
  if (rating === 1) return 'negative';
  if (rating === 2) return 'neutral';
  return 'positive';
}

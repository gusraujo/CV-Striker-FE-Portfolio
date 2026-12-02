import { describe, expect, it } from 'vitest';

import {
  DEFAULT_FEEDBACK_STATE,
  canShowFeedbackPulse,
  markFeedbackDismissed,
  markFeedbackPromptShown,
  markFeedbackSubmitted,
} from '@/lib/feedback-pulse';

const NOW = new Date('2026-05-07T12:00:00.000Z').getTime();
const DAY_MS = 24 * 60 * 60 * 1000;

describe('feedback pulse eligibility', () => {
  it('allows a prompt when the user has no prior feedback state', () => {
    expect(canShowFeedbackPulse(DEFAULT_FEEDBACK_STATE, 'resume_analysis', NOW)).toBe(true);
  });

  it('blocks prompts during the global weekly cooldown', () => {
    const state = markFeedbackPromptShown(DEFAULT_FEEDBACK_STATE, 'resume_analysis', NOW);

    expect(canShowFeedbackPulse(state, 'job_search', NOW + 6 * DAY_MS)).toBe(false);
    expect(canShowFeedbackPulse(state, 'job_search', NOW + 8 * DAY_MS)).toBe(true);
  });

  it('blocks the same feature for thirty days after being shown', () => {
    const state = markFeedbackPromptShown(DEFAULT_FEEDBACK_STATE, 'translation', NOW);

    expect(canShowFeedbackPulse(state, 'translation', NOW + 29 * DAY_MS)).toBe(false);
    expect(canShowFeedbackPulse(state, 'translation', NOW + 31 * DAY_MS)).toBe(true);
  });

  it('pauses all prompts for thirty days after two dismissals in a row', () => {
    const once = markFeedbackDismissed(DEFAULT_FEEDBACK_STATE, NOW);
    const twice = markFeedbackDismissed(once, NOW + DAY_MS);

    expect(canShowFeedbackPulse(twice, 'job_search', NOW + 10 * DAY_MS)).toBe(false);
    expect(canShowFeedbackPulse(twice, 'job_search', NOW + 32 * DAY_MS)).toBe(true);
  });

  it('resets dismissal streak after a submitted rating', () => {
    const dismissed = markFeedbackDismissed(DEFAULT_FEEDBACK_STATE, NOW);
    const submitted = markFeedbackSubmitted(dismissed, 'ai_rewrite', NOW + DAY_MS);

    expect(submitted.dismissalsInRow).toBe(0);
    expect(submitted.pauseUntil).toBeUndefined();
    expect(submitted.featureLastSubmittedAt.ai_rewrite).toBe(NOW + DAY_MS);
  });
});

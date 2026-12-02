import posthog from 'posthog-js';

// Wrapper fino sobre posthog.capture.
// Seguro de chamar antes da inicialização — posthog enfileira eventos.
// Quando o PostHogProvider for configurado com uma API key real, os eventos
// passarão a ser enviados automaticamente.

type EventProperties = Record<string, string | number | boolean | null | undefined>;

export const EVENTS = [
  'dashboard_next_action_clicked',
  'job_search_started',
  'job_saved',
  'job_unsaved',
  'job_opened',
  'resume_builder_opened_from_analysis',
  'linkedin_action_clicked',
  'checklist_action_clicked',
  'history_stats_visible',
  'streak_displayed',
  'profile_completion_cta_clicked',
  'milestone_banner_shown',
  'milestone_banner_dismissed',
  'feedback_prompt_shown',
  'feedback_prompt_dismissed',
  'feedback_submitted',
  // ── Biblioteca de Currículos ─────────────────────────────────────────────
  'cv_library_opened',
  'cv_profile_created',
  'cv_profile_duplicated',
  'cv_profile_archived',
  'cv_ranking_modal_opened',
  'cv_ranking_accepted',
  'cv_ranking_overridden',
  'cv_ranking_why_expanded',
  'cv_ranking_timeout_fallback',
  // ── Tradução de currículos ───────────────────────────────────────────────
  'cv_translation_started',
  'cv_translation_completed',
  'cv_translation_failed',
  'translated_cv_used_in_analysis',
] as const;

export type AnalyticsEvent = (typeof EVENTS)[number];

export function track(event: AnalyticsEvent, properties?: EventProperties): void {
  try {
    posthog.capture(event, properties);
  } catch {
    // posthog não inicializado — silencioso em produção
  }
}

'use client';

import { useState } from 'react';
import { MatchPreviewResponse, MatchRecordResponse, PlanLimitError, AnalysisInProgressError } from '@/lib/types';
import { postMatch } from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';

interface UseMatchResult {
  loading: boolean;
  error: string | null;
  limitReached: boolean;
  analysisInProgress: boolean;
  record: MatchRecordResponse | null;
  analyze: (resumeId: string, jobDescription: string, preAnalysis?: MatchPreviewResponse | null, cvProfileId?: string | null) => Promise<MatchRecordResponse | null>;
  reset: () => void;
}

export function useMatch(): UseMatchResult {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [analysisInProgress, setAnalysisInProgress] = useState(false);
  const [record, setRecord] = useState<MatchRecordResponse | null>(null);

  const analyze = async (resumeId: string, jobDescription: string, preAnalysis?: MatchPreviewResponse | null, cvProfileId?: string | null): Promise<MatchRecordResponse | null> => {
    setLoading(true);
    setError(null);
    setLimitReached(false);
    setAnalysisInProgress(false);
    setRecord(null);
    try {
      const data = await postMatch(resumeId, jobDescription, preAnalysis, cvProfileId);
      setRecord(data);
      return data;
    } catch (err) {
      if (err instanceof PlanLimitError) {
        setLimitReached(true);
      } else if (err instanceof AnalysisInProgressError) {
        setAnalysisInProgress(true);
        setError(getSafeErrorMessage(err, 'Já existe uma análise em andamento. Aguarde um momento.'));
      } else {
        setError(getSafeErrorMessage(err, 'Ocorreu um erro inesperado. Tente novamente.'));
      }
      return null;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setRecord(null);
    setError(null);
    setLimitReached(false);
    setAnalysisInProgress(false);
  };

  return { loading, error, limitReached, analysisInProgress, record, analyze, reset };
}

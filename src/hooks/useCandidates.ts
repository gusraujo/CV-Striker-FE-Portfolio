'use client';

import { useState, useCallback } from 'react';
import { Candidate } from '@/lib/types';
import { getMyCandidates, deleteMyCandidate } from '@/lib/api';
import { getSafeErrorMessage } from '@/lib/error-messages';

interface UseCandidatesResult {
  candidates: Candidate[];
  loading: boolean;
  error: string | null;
  fetchAll: () => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export function useCandidates(): UseCandidatesResult {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getMyCandidates();
      setCandidates(data);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível carregar os candidatos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const remove = useCallback(async (id: string) => {
    try {
      await deleteMyCandidate(id);
      setCandidates((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Não foi possível excluir o candidato.'));
    }
  }, []);

  return { candidates, loading, error, fetchAll, remove };
}

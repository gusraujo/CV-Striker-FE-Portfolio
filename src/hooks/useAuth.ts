'use client';

import { useAuthContext } from '@/context/auth';

export function useAuth() {
  const { user, isReady, login, logout, refreshProfile } = useAuthContext();

  return {
    user,
    isReady,
    login,
    logout,
    refreshProfile,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
    hasCandidateProfile: user?.hasProfile ?? false,
  };
}

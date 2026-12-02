'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { AuthUser } from '@/lib/types';
import { decodeJwt } from '@/lib/utils/jwt';
import { setCookie, getCookie, deleteCookie } from '@/lib/utils/cookies';
import { getMyProfile, getMyCandidate, ApiError } from '@/lib/api';

interface AuthContextValue {
  user: AuthUser | null;
  isReady: boolean;
  login: (token: string) => Promise<AuthUser | null>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function buildUserFromToken(token: string): Omit<AuthUser, 'hasProfile'> | null {
  const payload = decodeJwt(token);
  if (!payload) return null;
  const id = (payload.sub as string) ?? '';
  const email = (payload.email as string) ?? '';
  const role = (payload.role as 'USER' | 'ADMIN') ?? 'USER';
  if (!id || !email) return null;
  return { id, email, role };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  const resolveProfile = useCallback(async (base: Omit<AuthUser, 'hasProfile'>): Promise<boolean | null> => {
    if (base.role === 'ADMIN') return false;
    try {
      await getMyProfile();
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        // Pode ser 404 por "usuário sem perfil" OU por "endpoint ainda não deployado".
        // Fallback: verificar endpoint legado para não quebrar usuários existentes.
        try {
          await getMyCandidate();
          return true;
        } catch {
          return false;
        }
      }
      return null; // erro de rede/500 — manter estado atual
    }
  }, []);

  const initFromToken = useCallback(async (token: string): Promise<AuthUser | null> => {
    const base = buildUserFromToken(token);
    if (!base) {
      deleteCookie('auth_token');
      setUser(null);
      setIsReady(true);
      return null;
    }
    const result = await resolveProfile(base);
    // null = erro de rede/servidor/token expirado → assume que tem perfil para não mandar ao onboarding incorretamente
    // false = 404 confirmado = usuário novo sem perfil → onboarding correto
    const hasProfile = result ?? true;
    const resolved: AuthUser = { ...base, hasProfile };
    setUser(resolved);
    setIsReady(true);
    return resolved;
  }, [resolveProfile]);

  useEffect(() => {
    const token = getCookie('auth_token');
    if (token) {
      initFromToken(token);
    } else {
      setIsReady(true);
    }
  }, [initFromToken]);

  const login = useCallback(async (token: string): Promise<AuthUser | null> => {
    setCookie('auth_token', token);
    return initFromToken(token);
  }, [initFromToken]);

  const logout = useCallback(() => {
    deleteCookie('auth_token');
    setUser(null);
    window.location.href = '/login';
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const result = await resolveProfile(user);
    if (result !== null) {
      setUser((prev) => prev ? { ...prev, hasProfile: result } : prev);
    }
  }, [user, resolveProfile]);

  return (
    <AuthContext.Provider value={{ user, isReady, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used inside AuthProvider');
  return ctx;
}

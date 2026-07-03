import { AuthTokenResponse } from '@oche/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { queryClient } from '@/lib/query';
import { DEMO_VENUES, clearAuthSession, getApiKey, getOwnerId, setAuthSession } from '@/lib/auth-store';

const BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8787';

type AuthContextValue = {
  ready: boolean;
  ownerId: string | null;
  apiKey: string;
  switchVenue: (key: string) => Promise<void>;
  refreshToken: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function exchangeToken(apiKey: string): Promise<{ token: string; ownerId: string }> {
  const res = await fetch(`${BASE}/auth/token`, {
    method: 'POST',
    headers: { 'x-oche-owner': apiKey },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({ error: res.statusText }))) as { error: string };
    throw new Error(body.error);
  }
  const parsed = AuthTokenResponse.safeParse(await res.json());
  if (!parsed.success) throw new Error('Invalid auth response');
  return { token: parsed.data.token, ownerId: parsed.data.ownerId };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [ownerId, setOwnerId] = useState<string | null>(getOwnerId());
  const [apiKey, setApiKeyState] = useState(getApiKey());

  const applySession = useCallback(async (key: string) => {
    const session = await exchangeToken(key);
    setAuthSession({ ...session, apiKey: key });
    setOwnerId(session.ownerId);
    setApiKeyState(key);
    await queryClient.invalidateQueries();
  }, []);

  const refreshToken = useCallback(async () => {
    await applySession(getApiKey());
  }, [applySession]);

  const switchVenue = useCallback(
    async (key: string) => {
      clearAuthSession();
      await applySession(key);
    },
    [applySession],
  );

  useEffect(() => {
    let cancelled = false;
    applySession(getApiKey())
      .catch(() => {
        /* JWT optional — API key header still works for fetch */
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [applySession]);

  const value = useMemo(
    () => ({ ready, ownerId, apiKey, switchVenue, refreshToken }),
    [ready, ownerId, apiKey, switchVenue, refreshToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export { DEMO_VENUES };

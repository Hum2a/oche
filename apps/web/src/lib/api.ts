import type {
  ApiKeySummary,
  CreateApiKeyInput,
  CreateApiKeyResponse,
  CreateSessionInput,
  PatchSessionInput,
  Session,
  SessionSummary,
} from '@oche/shared';
import { getAuthHeaders, getApiKey, getToken } from './auth-store';

const BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8787';

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...getAuthHeaders(), ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({ error: res.statusText }))) as { error: string };
    throw new Error(body.error);
  }
  return res.json() as Promise<T>;
}

export type ListSessionsOptions = {
  cursor?: string;
  limit?: number;
  status?: 'active' | 'completed';
};

export const api = {
  listSessions: (opts?: ListSessionsOptions) => {
    const params = new URLSearchParams();
    if (opts?.cursor) params.set('cursor', opts.cursor);
    if (opts?.limit) params.set('limit', String(opts.limit));
    if (opts?.status) params.set('status', opts.status);
    const qs = params.toString();
    return req<{ data: SessionSummary[]; nextCursor: string | null }>(`/sessions${qs ? `?${qs}` : ''}`);
  },
  getSession: (id: string) => req<Session>(`/sessions/${id}`),
  createSession: (body: CreateSessionInput) =>
    req<Session>('/sessions', { method: 'POST', body: JSON.stringify(body) }),
  patchSession: (id: string, body: PatchSessionInput) =>
    req<{ ok: true }>(`/sessions/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  patchScores: (id: string, scores: Array<{ playerId: string; delta?: number; set?: number }>) =>
    api.patchSession(id, { scores }),
  listApiKeys: () => req<{ data: ApiKeySummary[] }>('/auth/keys'),
  createApiKey: (body: CreateApiKeyInput) =>
    req<CreateApiKeyResponse>('/auth/keys', { method: 'POST', body: JSON.stringify(body) }),
  revokeApiKey: (id: string) => req<{ ok: true }>(`/auth/keys/${id}`, { method: 'DELETE' }),
  wsUrl: (id: string) => {
    const token = getToken();
    const wsBase = `${BASE.replace(/^http/, 'ws')}/sessions/${id}/live`;
    if (token) return `${wsBase}?token=${encodeURIComponent(token)}`;
    return `${wsBase}?key=${encodeURIComponent(getApiKey())}`;
  },
};

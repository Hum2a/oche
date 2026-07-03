import type { CreateSessionInput, PatchSessionInput, Session, SessionSummary } from '@oche/shared';

const BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8787';

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', 'x-oche-owner': 'demo-key-a', ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({ error: res.statusText }))) as { error: string };
    throw new Error(body.error);
  }
  return res.json() as Promise<T>;
}

export type ListSessionsOptions = { cursor?: string; limit?: number };

export const api = {
  listSessions: (opts?: ListSessionsOptions) => {
    const params = new URLSearchParams();
    if (opts?.cursor) params.set('cursor', opts.cursor);
    if (opts?.limit) params.set('limit', String(opts.limit));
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
  wsUrl: (id: string) => `${BASE.replace(/^http/, 'ws')}/sessions/${id}/live?key=demo-key-a`,
};

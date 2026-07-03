import type { CreateSessionInput, Session, SessionSummary } from '@oche/shared';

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

export const api = {
  listSessions: () => req<{ data: SessionSummary[]; nextCursor: string | null }>('/sessions'),
  getSession: (id: string) => req<Session>(`/sessions/${id}`),
  createSession: (body: CreateSessionInput) =>
    req<Session>('/sessions', { method: 'POST', body: JSON.stringify(body) }),
  patchScores: (id: string, scores: Array<{ playerId: string; delta?: number; set?: number }>) =>
    req<{ ok: true }>(`/sessions/${id}`, { method: 'PATCH', body: JSON.stringify({ scores }) }),
  wsUrl: (id: string) => `${BASE.replace(/^http/, 'ws')}/sessions/${id}/live?key=demo-key-a`,
};

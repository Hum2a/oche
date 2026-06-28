/**
 * SessionRoom — SQLite-backed Durable Object (free-tier) with hibernatable WebSockets.
 * One instance per session id. Broadcasts typed score/status messages; supports simulate mode.
 */
import type { DurableObjectState } from '@cloudflare/workers-types';
import { WsServerMessage } from '@oche/shared';
import type { Env } from './env.js';

export class SessionRoom {
  constructor(
    private ctx: DurableObjectState,
    private env: Env,
  ) {}

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);

    if (req.method === 'POST' && url.pathname === '/broadcast') {
      const raw = await req.json().catch(() => null);
      const parsed = WsServerMessage.safeParse(raw);
      if (!parsed.success) return Response.json({ error: 'Invalid broadcast payload' }, { status: 422 });
      await this.broadcast(parsed.data);
      return Response.json({ ok: true });
    }

    if (req.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async broadcast(message: WsServerMessage): Promise<void> {
    const payload = JSON.stringify(message);
    for (const ws of this.ctx.getWebSockets()) ws.send(payload);
  }

  async webSocketMessage(_ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== 'string') return;
    try {
      const msg = JSON.parse(raw) as { type: string; enabled?: boolean };
      if (msg.type === 'simulate') {
        if (msg.enabled) await this.ctx.storage.setAlarm(Date.now() + 1500);
        else await this.ctx.storage.deleteAlarm();
      }
    } catch {
      /* ignore malformed client frames */
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    try {
      ws.close();
    } catch {
      /* already closing */
    }
  }

  /** Simulate-mode tick: emit a random score bump and re-arm. */
  async alarm(): Promise<void> {
    const delta = 1 + Math.floor(Math.random() * 60);
    await this.broadcast({
      type: 'score',
      playerId: '00000000-0000-0000-0000-000000000000',
      newScore: delta,
      delta,
    });
    if (this.ctx.getWebSockets().length > 0) {
      await this.ctx.storage.setAlarm(Date.now() + 1500);
    }
  }
}

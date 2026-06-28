import { describe, expect, it } from 'vitest';
import type { WsServerMessage } from '@oche/shared';
import { SessionRoom } from '../session-room.js';

describe('SessionRoom', () => {
  it('accepts POST /broadcast and fans out to websockets', async () => {
    const sent: string[] = [];
    const ws = { send: (msg: string) => sent.push(msg) } as unknown as WebSocket;
    const ctx = {
      getWebSockets: () => [ws],
      acceptWebSocket: () => {},
      storage: { setAlarm: async () => {}, deleteAlarm: async () => {} },
    };

    const room = new SessionRoom(ctx as never, {} as never);
    const message: WsServerMessage = {
      type: 'score',
      playerId: '11111111-1111-1111-1111-111111111111',
      newScore: 50,
      delta: 10,
    };

    const res = await room.fetch(
      new Request('https://session-room/broadcast', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(message),
      }),
    );

    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(JSON.parse(sent[0]!)).toEqual(message);
  });
});

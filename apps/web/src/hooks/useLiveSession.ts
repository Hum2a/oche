import { WsServerMessage } from '@oche/shared';
import { useEffect, useRef } from 'react';
import { api } from '@/lib/api';

/**
 * Subscribe to a session's live updates via WebSocket, with auto-reconnect.
 * Falls back to TanStack Query polling if the socket can't connect (handled by caller).
 */
export function useLiveSession(sessionId: string, onMessage: (m: WsServerMessage) => void) {
  const onMsg = useRef(onMessage);
  onMsg.current = onMessage;

  useEffect(() => {
    let ws: WebSocket | null = null;
    let closed = false;
    let retry = 0;

    const connect = () => {
      ws = new WebSocket(api.wsUrl(sessionId));
      ws.onopen = () => (retry = 0);
      ws.onmessage = (e) => {
        const parsed = WsServerMessage.safeParse(JSON.parse(e.data));
        if (parsed.success) onMsg.current(parsed.data);
      };
      ws.onclose = () => {
        if (closed) return;
        retry = Math.min(retry + 1, 5);
        setTimeout(connect, retry * 1000); // backoff; caller polls in the meantime
      };
    };
    connect();
    return () => {
      closed = true;
      ws?.close();
    };
  }, [sessionId]);
}

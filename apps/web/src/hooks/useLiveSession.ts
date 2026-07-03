import { WsServerMessage, type WsServerMessage as WsMessage } from '@oche/shared';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

/**
 * Subscribe to a session's live updates via WebSocket, with auto-reconnect.
 * Returns `connected` so callers can enable TanStack Query polling as a fallback
 * when the socket is down (see docs/PERFORMANCE.md).
 */
export function useLiveSession(sessionId: string, onMessage: (m: WsMessage) => void) {
  const onMsg = useRef(onMessage);
  onMsg.current = onMessage;
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!sessionId) return;

    let ws: WebSocket | null = null;
    let closed = false;
    let retry = 0;

    const connect = () => {
      ws = new WebSocket(api.wsUrl(sessionId));
      ws.onopen = () => {
        retry = 0;
        setConnected(true);
      };
      ws.onmessage = (e) => {
        const parsed = WsServerMessage.safeParse(JSON.parse(String(e.data)));
        if (parsed.success) onMsg.current(parsed.data);
      };
      ws.onclose = () => {
        setConnected(false);
        if (closed) return;
        retry = Math.min(retry + 1, 5);
        setTimeout(connect, retry * 1000);
      };
      ws.onerror = () => ws?.close();
    };

    connect();
    return () => {
      closed = true;
      setConnected(false);
      ws?.close();
    };
  }, [sessionId]);

  return { connected };
}

# Realtime / WebSocket lifecycle

```mermaid
stateDiagram-v2
  [*] --> Connecting
  Connecting --> Open: 101 upgrade via Worker → DO.acceptWebSocket
  Open --> Open: score/status broadcast
  Open --> Simulating: client {type:'simulate', enabled:true}
  Simulating --> Open: alarm tick → random score broadcast
  Open --> Closed: socket close / hibernate
  Closed --> Connecting: backoff reconnect (≤5)
  Closed --> Polling: fallback (TanStack Query interval)
  Polling --> Connecting: retry
```

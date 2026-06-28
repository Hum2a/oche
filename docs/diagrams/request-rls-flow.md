# Score-edit request + RLS enforcement

```mermaid
sequenceDiagram
  actor U as User
  participant W as Web (SPA)
  participant A as API (Hono Worker)
  participant DB as Neon (RLS)
  participant DO as SessionRoom (DO)

  U->>W: tap +1 on a player
  W->>W: optimistic score update
  W->>A: PATCH /sessions/:id { scores:[…] }
  A->>A: Zod validate (strict)
  A->>A: resolve principal (owner_id)
  A->>DB: BEGIN; set_config('app.current_owner', owner, true)
  A->>DB: UPDATE players … ; INSERT score_events …
  Note over DB: RLS policies filter by app.current_owner<br/>cross-owner writes affect 0 rows
  DB-->>A: committed
  A->>DO: broadcast({type:'score', …})
  DO-->>W: live message (this + other tabs)
  W->>W: reconcile from server truth
```

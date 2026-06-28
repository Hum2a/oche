# System architecture

```mermaid
flowchart TB
  subgraph Client
    SPA["React SPA<br/>(Cloudflare Pages)"]
  end
  subgraph Edge["Cloudflare Worker — Hono API"]
    MW["Validation · CORS · headers · rate limit"]
    PR["Resolve principal"]
    TX["withPrincipal() transaction<br/>SET LOCAL app.current_owner"]
    DO["SESSION_ROOM<br/>SQLite Durable Object"]
  end
  HD["Hyperdrive<br/>(pool + cache)"]
  NEON[("Neon Postgres<br/>RLS on every table")]
  R2[("R2 media<br/>posters · video")]

  SPA -- "REST" --> MW --> PR --> TX --> HD --> NEON
  SPA -- "WebSocket /live" --> DO
  TX -- "broadcast score" --> DO
  DO -- "live messages" --> SPA
  SPA -- "img/video (byte-range, signed)" --> R2
```

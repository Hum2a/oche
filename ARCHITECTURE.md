# Architecture

## Shape

```
Browser (React SPA, Cloudflare Pages)
   │  REST + WebSocket
   ▼
Hono API (Cloudflare Worker)
   ├── resolve principal ──► withPrincipal() transaction (SET LOCAL app.current_owner)
   │        │
   │        ▼
   │   Hyperdrive ──► Neon Postgres (RLS on every table)
   │
   ├── SESSION_ROOM (SQLite Durable Object) ── hibernatable WebSockets, simulate alarm
   └── MEDIA (R2 bucket) ── posters, video (byte-range), signed URLs
```

## Key decisions (see docs/adr)

- **SPA over SSR** — the dashboard is an authenticated, highly interactive tool; a Vite SPA keeps the model simple and the bundle small. The README's perf section explains the SSR trade-offs.
- **Neon + Hyperdrive over D1** — relational SQL is the role's signal; Hyperdrive gives pooling + caching from the edge for free; Neon branching gives clean staging/prod isolation.
- **RLS everywhere** — defence-in-depth: even an application bug can't cross owner boundaries. The GUC model is the take-home stand-in; JWT (`auth.user_id()`) is the production form.
- **SQLite Durable Object** — the idiomatic Cloudflare real-time primitive, free-tier eligible, with WebSocket hibernation so idle rooms cost nothing.
- **Tailwind v4 + shadcn** — fast, accessible (Radix), brandable via one token layer.

## Data flow: a score edit

1. User taps `+` → optimistic update in TanStack Query.
2. `PATCH /sessions/:id` → Zod validate → `withPrincipal()` transaction → update player + append `score_event`.
3. Worker calls the session's Durable Object → `broadcast({type:'score'})`.
4. Every connected client (incl. other tabs) receives the message and reconciles.

## Environments

`develop` → staging, `main`/tag → production. Each environment has its own Neon branch, Worker env, R2 bucket and secrets. See docs/ENVIRONMENTS.md.

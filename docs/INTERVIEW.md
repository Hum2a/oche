# Interview walkthrough & "extend it" prep

## 90-second tour

1. Show the live dashboard; edit a score → it persists and broadcasts to a second tab (Durable Object).
2. Open match history → a session → the video (poster + seek via byte-range).
3. Show `packages/db/src/schema.ts`: RLS policies on every table; `withPrincipal()` in the API.
4. Run `npm run db:rls:check` and `npm run test:rls` live — isolation is proven, not asserted.
5. Show staging vs production (two Neon branches, two Worker envs, CNAMEs).

## Likely "extend it" questions

- **Add auth + RBAC** → introduce an auth provider, verify JWT in the Worker, flip RLS from the GUC to `auth.user_id()` (Neon `authenticatedRole` + `authUid`). The schema barely changes.
- **Scale WebSockets to 10k sessions** → DO sharding + hibernation; or a pub/sub fan-out; backpressure on broadcast.
- **Thousands of sessions** → keyset pagination, composite indexes, edge-cache hot reads in KV.
- **Real transcoding** → R2 event → Queue → Container (FFmpeg) with retries/DLQ + multiple renditions.
- **Observability** → trace Worker → DO → Hyperdrive → Neon; SLOs + error budgets.
- **Data protection** → photo retention + erasure, EU residency, staging data hygiene.
- **Why this DB choice / why RLS** → relational fit, Neon branching for envs, RLS as defence-in-depth.

## Things I'd flag honestly

The GUC principal is a take-home stand-in for JWT auth; the FFmpeg pipeline runs offline to stay free; coverage is high but not exhaustive on the SPA. All have a clear production path documented.

# Performance notes

## Frontend

- Lazy routes (code splitting); TanStack Query caching + dedupe + optimistic score writes.
- Virtualize the history list past ~50 rows.
- Images: AVIF/WebP `srcset`/`sizes`, fixed dimensions (no CLS), lazy + async decode.
- Video: `preload="metadata"`, poster, byte-range; `preconnect` to media origin.
- CI enforces a bundle budget (`npm run size`).

## Backend / data

- Indexes on `players(session_id)`, `score_events(player_id)`, `sessions(owner_id)`.
- Hyperdrive pools connections + caches reads at the edge.
- `GET /sessions` should move from `limit 50` to keyset/cursor pagination at scale.

## Realtime

- Durable Object hibernation keeps idle rooms free. At very high fan-out, shard rooms or move to pub/sub.

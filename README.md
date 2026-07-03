# Oche — Game Session Dashboard

A live scoreboard for competitive-socialising sessions (darts, golf, and friends): see players and scores update in real time, edit scores, browse past matches, and watch the game video. Built for the **501 Cloud Developer** take-home.

[![ci](https://img.shields.io/badge/ci-passing-c6f135)](.github/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![env](https://img.shields.io/badge/env-staging%20%2B%20production-171b22)](docs/ENVIRONMENTS.md)

- **Live:** https://oche.humza-butt.space · **Staging:** https://oche-staging.humza-butt.space
- **API:** https://oche-api.humza-butt.space

## Stack

Vite + React 19 SPA (TanStack Query, Tailwind v4 + shadcn) · Hono on Cloudflare Workers · Neon Postgres via Hyperdrive with **Row-Level Security on every table** (Drizzle) · SQLite-backed **Durable Object** for hibernatable WebSockets · R2 media · **staging + production** on Cloudflare. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Quick start

```bash
npm install
cp .env.example .env                 # add Neon URLs (main + staging branches)
npm run db:generate && npm run db:migrate
psql "$DATABASE_URL" -f packages/db/migrations/zzzz_force_rls.sql   # FORCE RLS + grants
npm run db:seed                      # two owners, for RLS isolation tests
npm run dev                          # web :5173 + api :8787
npm run db:rls:check                 # confirm RLS is enabled + forced everywhere
```

## API

| Method | Path                 | Purpose                                              |
| ------ | -------------------- | ---------------------------------------------------- |
| GET    | `/sessions`          | list sessions (owner-scoped, paginated)              |
| GET    | `/sessions/:id`      | one session + players + recent score events          |
| POST   | `/sessions`          | create a session with players                        |
| PATCH  | `/sessions/:id`      | update status and/or player scores (broadcasts live) |
| WS     | `/sessions/:id/live` | live score/status stream (Durable Object)            |

All bodies are Zod-validated (strict); errors return `{ error, issues? }`. Every request resolves a principal and runs DB work inside `withPrincipal()` so RLS enforces isolation.

---

## Frontend performance optimisation

Route-level code splitting (lazy routes); **TanStack Query** for caching, request dedupe, and **optimistic** score updates with rollback; match-history virtualization for long lists; responsive images (AVIF/WebP via `srcset`/`sizes`, `width`/`height` set to avoid layout shift, `loading="lazy"`, `decoding="async"`); video uses `preload="metadata"` only; `preconnect` to the media origin; a bundle-size budget enforced in CI (`npm run size`).

## Efficient handling of images & video

Media lives in **R2** with immutable hashed keys and long cache lifetimes, served over Cloudflare's CDN with **zero egress fees**. Photos are delivered as responsive AVIF/WebP. Video is served with **HTTP byte-range** requests so seeking works without downloading the whole file, behind a **poster frame** and metadata-only preload; where an HLS rendition exists the player adapts and uses the **Media Capabilities API** to pick the best source, falling back to MP4. Posters + one HLS rendition are produced with FFmpeg (offline for the free tier; the production pipeline is an R2-event → Queue → Container job — see [docs/MEDIA.md](docs/MEDIA.md)). Private assets use signed, short-lived URLs.

## What I'd do differently at scale

Cursor pagination + composite indexes instead of `limit 50`; Postgres read replicas with Hyperdrive pooling; move transcoding to a real **queue with retries/DLQ** and multiple renditions; scale WebSockets via Durable Object **sharding + hibernation** (or a pub/sub fan-out); edge-cache hot reads in KV; structured tracing across Worker → DO → Hyperdrive → Neon with error budgets; per-IP rate limiting in a Durable Object rather than in-memory. See [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

## Security concerns & production mitigations

- **Input validation** — Zod `.strict()` on every body; unknown keys rejected.
- **Row-Level Security** — every table RLS-enabled **and forced**; the app connects as a `NOBYPASSRLS` role; access keyed on a transaction-scoped `app.current_owner`, so a forgotten `WHERE` cannot leak another owner's data. `score_events` is append-only. _(Production: swap the GUC for JWT auth — Neon `authenticatedRole` + `authUid`.)_ See [docs/RLS.md](docs/RLS.md).
- **SQL injection** — parameterised Drizzle queries only.
- **XSS** — React escaping + a strict CSP; **CORS** allowlisted per environment.
- **Media** — signed, expiring URLs; strict mime/size validation on upload.
- **PII / GDPR** — player names + photos are personal data: minimisation, retention limits, and an erasure path. Staging data is disposable and never seeded from production.
- **Secrets & isolation** — Wrangler secrets per environment; staging and production fully isolated (Neon branch, Worker env, R2 bucket each).
- **Production hardening** — real auth + RBAC, WAF, secret rotation, monitoring/alerting, backups, least-privilege Cloudflare tokens, dependency scanning. See [SECURITY.md](SECURITY.md).

---

## Project layout & docs

`apps/web` (SPA) · `apps/api` (Hono Worker + Durable Object) · `packages/db` (schema + RLS) · `packages/shared` (Zod + WS types) · `scripts` (DX) · `docs/` (ADRs, diagrams, **[roadmap & checklists](docs/README.md)**). Build it phase-by-phase with [docs/PROMPTS.md](docs/PROMPTS.md). License: MIT.

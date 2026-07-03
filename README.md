# Oche — Game Session Dashboard

A live scoreboard for competitive-socialising sessions (darts, golf, and friends): see players and scores update in real time, edit scores, browse past matches, and watch the game video. Built for the **501 Cloud Developer** take-home.

[![CI](https://github.com/humza-butt/oche/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/humza-butt/oche/actions/workflows/ci.yml)
[![CodeQL](https://github.com/humza-butt/oche/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/humza-butt/oche/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Neon Postgres](https://img.shields.io/badge/Neon-Postgres-00E599?logo=postgresql&logoColor=white)](https://neon.tech/)

|                  |                                                                                                      |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| **Live app**     | https://oche.humza-butt.space                                                                        |
| **Staging**      | https://oche-staging.humza-butt.space                                                                |
| **API**          | https://oche-api.humza-butt.space · [OpenAPI `/docs`](https://oche.humza-butt.space/docs/)           |
| **Contributing** | [CONTRIBUTING.md](CONTRIBUTING.md) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) |

## Stack

Vite + React 19 SPA (TanStack Query, Tailwind v4 + shadcn) · Hono on Cloudflare Workers · Neon Postgres via Hyperdrive with **Row-Level Security on every table** (Drizzle) · SQLite-backed **Durable Object** for hibernatable WebSockets · R2 media · **staging + production** on Cloudflare. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Quick start

Works on **macOS, Linux, and Windows** (PowerShell). No `cp` or `psql` required — use the npm scripts.

```bash
npm run setup                  # install + .env / .dev.vars templates
# Fill DATABASE_URL (+ DATABASE_URL_STAGING for deploy) in .env, then:
npm run setup:dev-vars:sync    # sync secrets into apps/api/.dev.vars
npm run db:prepare             # migrate + force-rls + seed (one command)
npm run dev                    # web :5173 + api :8787
npm run check                  # typecheck + lint + unit tests + bundle budget
npm run db:rls:check           # confirm RLS is enabled + forced everywhere
```

**First deploy to staging (full pipeline):**

```bash
npm run deploy:staging:full    # migrate + force-rls + rls check + seed + deploy
```

See [docs/ENVIRONMENTS.md](docs/ENVIRONMENTS.md) for staging vs production URLs and secrets.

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

Route-level code splitting (lazy routes); **TanStack Query** for caching, request dedupe, and **optimistic** score updates with rollback; **virtualised** history list (`@tanstack/react-virtual`) with cursor pagination; player avatars use **`srcset`** where the CDN supports it; fixed `width`/`height` to avoid layout shift; `loading="lazy"` + `decoding="async"`; video uses `preload="metadata"` only; a bundle-size budget enforced in CI (`npm run size`).

## Efficient handling of images & video

Media lives in **R2** with immutable hashed keys and long cache lifetimes, served over Cloudflare's CDN with **zero egress fees**. Player photos use responsive **`srcset`** (ui-avatars / R2); video is served with **HTTP byte-range** requests so seeking works without downloading the whole file, behind a **poster frame** and metadata-only preload; optional **HLS** when `hls_url` is set (offline FFmpeg script). Private R2 assets use signed, short-lived URLs.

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

`apps/web` (SPA) · `apps/api` (Hono Worker + Durable Object) · `packages/db` (schema + RLS) · `packages/shared` (Zod + WS types) · `scripts` (DX) · `docs/` (ADRs, diagrams, **[roadmap & checklists](docs/README.md)**). Build it phase-by-phase with [docs/PROMPTS.md](docs/PROMPTS.md).

**Community:** [CONTRIBUTING.md](CONTRIBUTING.md) · [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) · [.github/SUPPORT.md](.github/SUPPORT.md) · [SECURITY.md](SECURITY.md)

License: [MIT](LICENSE).

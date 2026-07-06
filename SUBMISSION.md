# Submission - Oche (501 Cloud Developer take-home)

**Candidate:** Humza Butt  
**Role:** Cloud Developer · 501 Entertainment Limited  
**Project:** Oche - a Game Session Dashboard for venue live scores, match history, and game video.

---

## For reviewers (start here)

1. **Live app** → [https://oche.humza-butt.space](https://oche.humza-butt.space) (staging: [https://oche-staging.humza-butt.space](https://oche-staging.humza-butt.space))
2. **2-minute demo** → follow the path in [Live demo](#live-demo) below
3. **Brief coverage** → [Homework requirements](#homework-requirements---coverage)
4. **Graded README topics** → [README graded answers](#readme-graded-answers-required-written-sections) (full text in [README.md](README.md))
5. **Run locally** → [Run locally](#run-locally-reviewer-quick-start)
6. **Interview prep** → [docs/INTERVIEW.md](docs/INTERVIEW.md)

---



## What this is

Oche is a React dashboard for competitive-socialising game sessions (darts, golf, and similar): operators see **session ID**, **players with photos and scores**, and **active/completed status**; they can **edit scores** and watch updates arrive in **real time**; they can browse **match history**, open a session, and **play back the game video**. A Hono REST API backs the SPA; data lives in **Neon Postgres** with **row-level security** on every table. The stack runs on **Cloudflare** (Workers, Pages, R2, Durable Objects) with **isolated staging and production** environments.

It maps directly to the homework brief and is designed to be **walked through and extended** in a follow-up interview.

---



## Live demo


| Environment        | URL                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------- |
| **Production app** | [https://oche.humza-butt.space](https://oche.humza-butt.space)                         |
| **Staging app**    | [https://oche-staging.humza-butt.space](https://oche-staging.humza-butt.space)         |
| **Production API** | [https://oche-api.humza-butt.space](https://oche-api.humza-butt.space)                 |
| **Staging API**    | [https://oche-api-staging.humza-butt.space](https://oche-api-staging.humza-butt.space) |
| **OpenAPI docs**   | [https://oche.humza-butt.space/docs/](https://oche.humza-butt.space/docs/)             |
| **Repository**     | [https://github.com/Hum2a/oche](https://github.com/Hum2a/oche)                         |


**Quick demo path (~2 min):** open production → edit a score → expand **Live analytics** → **Share board** (full URL for a second device) → second tab for WebSocket sync → **End session** → completion panel + final analytics → `/history` → use **filters/search** on tagged session cards → session detail → **Back**, video + timeline seek → **Export scorecard** (preview modal) → switch **Venue A/B** (full-screen transition, owner-scoped data).

---



## Homework requirements - coverage



### Session overview ✓


| Requirement                 | Implementation                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| Session ID                  | `SessionId` component - truncated UUID + copy (raw match ref; distinct from **Share board** link) |
| Players (names + scores)    | Live dashboard (`Overview.tsx`) with +/- score controls                                           |
| Player photo                | `PlayerAvatar` with responsive `srcset`; seed + upload paths                                      |
| Status (active / completed) | Badge on overview; end-session flow marks completed                                               |
| Clean, responsive UI        | Tailwind v4, mobile-friendly header + nav                                                         |
| Update player scores        | `PATCH /sessions/:id` + optimistic UI with rollback                                               |
| Real-time updates           | WebSocket via SQLite Durable Object; 5 s polling fallback                                         |




### Match history ✓


| Requirement            | Implementation                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| List previous sessions | `/history` with cursor pagination, virtualised list, **filter panel** (status, format, video, players, dates, sort), and title search |
| Session cards          | `HistorySessionCard` - metadata tags, game-format colour accents, live pulse badge                                                    |
| Click → load session   | `/history/:id` → `SessionDetail.tsx` with **Back** (history-aware)                                                                    |
| Plays video of game    | `<video>` with MP4 byte-range seek; optional HLS source; timeline click seeks proportionally                                          |
| Export scorecard       | Preview modal (`ScorecardPreviewModal`) then print/save PDF - no surprise new tab                                                     |




### API ✓


| Method | Path            | Purpose                                                               |
| ------ | --------------- | --------------------------------------------------------------------- |
| GET    | `/sessions`     | List sessions (owner-scoped, paginated; optional `?status=completed`) |
| GET    | `/sessions/:id` | One session + players + score events                                  |
| POST   | `/sessions`     | Create session with players                                           |
| PATCH  | `/sessions/:id` | Update scores and/or status; broadcasts live                          |


All bodies validated with Zod (strict). Every DB call runs inside `withPrincipal()` so RLS enforces per-owner isolation.

### Database ✓

Neon Postgres · Drizzle ORM · versioned migrations · seed script · RLS enabled and **forced** on every table (`npm run db:rls:check`, `npm run test:rls`).

---



## README graded answers

The brief asks for short explanations on five topics. Each is in [README.md](README.md) with deeper detail in `docs/`.


| Topic                      | Summary                                                                                                                                      | Read more                                                         |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **Frontend performance**   | Lazy routes, TanStack Query (cache, dedupe, optimistic updates), virtualised history, lazy images with fixed dimensions, bundle budget in CI | [PERFORMANCE.md](docs/PERFORMANCE.md)                             |
| **Images & video**         | R2 + CDN, signed URLs, responsive `srcset`, byte-range video seek, poster + metadata preload, offline FFmpeg transcode script                | [MEDIA.md](docs/MEDIA.md)                                         |
| **At scale**               | Keyset pagination, read replicas via Hyperdrive, queue-based transcoding, DO sharding/hibernation, KV edge cache, structured tracing         | [PERFORMANCE.md](docs/PERFORMANCE.md) · [SCALE.md](docs/SCALE.md) |
| **Security concerns**      | Input validation, RLS, XSS/CORS/CSP, signed media, PII/GDPR, secret isolation                                                                | [SECURITY.md](SECURITY.md) · [RLS.md](docs/RLS.md)                |
| **Production mitigations** | JWT auth path, WAF, rotation, monitoring, backups, least-privilege tokens, dependency scanning                                               | [SECURITY.md](SECURITY.md) · [AUTH.md](docs/AUTH.md)              |


---



## Alignment with the Cloud Developer role

501’s job spec emphasises web mastery, media formats, security, SQL, and cloud - not just the homework bullets.


| Skill area                      | How Oche demonstrates it                                                                                         |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **React / modern JS**           | React 19 SPA, TanStack Query, Router, optimistic UI, PWA + offline cache                                         |
| **REST APIs**                   | Hono on Workers, OpenAPI 3.1, Zod strict validation, consistent error shape                                      |
| **Relational SQL**              | Postgres schema, migrations, indexes, append-only `score_events`, RLS policies                                   |
| **Cloud infrastructure**        | Cloudflare Workers + Pages + R2 + Hyperdrive; Neon branching for env isolation; CI/CD on GitHub Actions          |
| **Know your formats**           | R2 media pipeline, signed URLs, byte-range MP4, HLS schema + transcode script, Media Capabilities source ranking |
| **Security-minded**             | RLS on every table (proven by tests), no stack traces to clients, staging/prod secret isolation                  |
| **Communicative / trustworthy** | ADRs, diagrams, runbooks, honest gap list - see [03-known-gaps.md](docs/checklists/03-known-gaps.md)             |


---



## Notable extras (beyond the brief)


| Extra                            | Why it matters for 501                                                                               |
| -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **RLS + isolation tests**        | Multi-venue / multi-operator data separation - defence in depth beyond app filters                   |
| **Durable Object WebSockets**    | Real-time scores at the edge without a separate socket server                                        |
| **Staging + production**         | Same pipeline reviewers expect in a cloud role; no “works on my machine”                             |
| **R2 upload from UI**            | Operator workflow: attach photos/video to a session without a separate tool                          |
| **Create session + end session** | Full session lifecycle, not just read-only demo data                                                 |
| **OpenAPI +** `/docs`            | API discoverability for Hub integrations                                                             |
| **Playwright e2e + axe a11y**    | Quality signal for customer-facing UI                                                                |
| **PWA + offline history**        | Venue Wi-Fi drops; read-only cache keeps history usable                                              |
| **Live progress + analytics**    | Checkout bars, SVG charts, witty remarks; final report on session end                                |
| **Operator UX (Tier 8)**         | Post-session CTA, share link vs match ref, keyboard shortcuts, append-only undo, timeline video seek |
| **History discovery**            | Collapsible filter panel, client-side refine on loaded rows, tagged cards with game-format gradients |
| **Multi-venue demo**             | Owner switcher with full-screen transition, query cache reset, owner-scoped React Query keys         |
| **Analytics seed + charts**      | Rich interleaved score events in seed; SVG race chart path animation fix                             |


Full tier list: [docs/ROADMAP.md](docs/ROADMAP.md) · [docs/EXTRAS.md](docs/EXTRAS.md).

---



## Run locally (reviewer quick start)

```bash
npm run setup
# Fill DATABASE_URL in .env, then:
npm run setup:dev-vars:sync   # merges apps/api/.dev.vars.example (JWT + media signing for local venue switch)
npm run db:prepare
npm run dev          # web :5173 · api :8787
npm run check        # typecheck · lint · unit tests · bundle budget
```

API smoke test: `curl -H "x-oche-owner: demo-key-a" http://localhost:8787/sessions`

**Demo venues:** header **Venue A / B** switcher - each owner sees isolated sessions (RLS). Switching clears stale cache and navigates off venue-specific routes.

Windows-friendly - no manual `cp` or `psql` required. See [README.md](README.md).

---



## Honest limitations


| Topic          | Take-home choice                                                                                                              | Production path                                                  |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Auth           | Demo API key in SPA + `x-oche-owner` header; JWT via `/auth/token` when `OCHE_JWT_SECRET` set (falls back to API key locally) | JWT (or venue SSO) + Neon `authenticatedRole` / RLS `auth.uid()` |
| WebSocket auth | `?key=` query param (browser limitation)                                                                                      | Cookie session or subprotocol                                    |
| Transcoding    | Offline FFmpeg script; seed uses MP4                                                                                          | R2 event → Queue → Container worker with retries/DLQ             |
| Rate limiting  | In-memory per isolate                                                                                                         | Durable Object or Cloudflare rate limit rules                    |


Details: [docs/checklists/03-known-gaps.md](docs/checklists/03-known-gaps.md) · [docs/INTERVIEW.md](docs/INTERVIEW.md).

---



## Documentation index


| Doc                                                                            | Purpose                                         |
| ------------------------------------------------------------------------------ | ----------------------------------------------- |
| [README.md](README.md)                                                         | Stack, quick start, **graded README answers**   |
| [ARCHITECTURE.md](ARCHITECTURE.md)                                             | System overview                                 |
| [docs/README.md](docs/README.md)                                               | Full docs hub                                   |
| [docs/HOMEWORK-SPEC.md](docs/HOMEWORK-SPEC.md)                                 | Spec ↔ implementation mapping                   |
| [docs/INTERVIEW.md](docs/INTERVIEW.md)                                         | 90 s walkthrough + likely “extend it” questions |
| [docs/RELEASE.md](docs/RELEASE.md)                                             | First release tag (`npm run release:initial`)   |
| [docs/checklists/01-homework-rubric.md](docs/checklists/01-homework-rubric.md) | Rubric tick-list                                |
| [docs/checklists/02-pre-submission.md](docs/checklists/02-pre-submission.md)   | Deploy verification                             |


---


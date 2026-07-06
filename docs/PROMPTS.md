# Oche - Game Session Dashboard · Cloud Developer Build Kit

A phased Cursor prompt kit for the 501 Cloud Developer homework: a **React Game Session Dashboard** + REST API + Postgres, on Cloudflare, with **staging + production** environments, **RLS-hardened** migrations, a full Cursor/agent rule set, an extensive npm script deck, heaps of tests, and extensive docs. Project name: **Oche** (the darts throwing line). Hosted at **oche.humza-butt.space**.

> **How to use:** paste each phase into Cursor (Agent/Composer) in order. Each phase has a **Goal**, the **Prompt**, and a **Done** check. Run `npm run check` between phases.

---

## Read first - maximalist build, used wisely

You've opted for the comprehensive version. It's a strong signal for a Security-minded / cloud role **only if** two things hold:

1. **Core before polish.** Get Phases 0–8 working and deployed to staging before you invest in Phases 9–13. A dashboard that loads sessions, edits scores live, and plays a video beats a beautiful repo that doesn't run.
2. **Defend every file.** They explicitly said you'll _walk through and extend_ this. Don't add anything - a rule file, a policy, a script - you can't explain in the interview. Unexplained complexity reads worse than tasteful restraint.

Everything below maps to a rubric item, a README section they grade, or a security/ops signal you can speak to.

---

## Stack at a glance (locked)

| Layer        | Choice                                                                                               |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| Monorepo     | **npm workspaces** (no pnpm/yarn)                                                                    |
| Frontend     | **Vite + React 19 + TypeScript** SPA, React Router, **TanStack Query**                               |
| Styling      | **Tailwind v4** (`@tailwindcss/vite`) + **shadcn/ui** (Radix, accessible); tokens in one `index.css` |
| API          | **Hono** on Cloudflare **Workers**, Zod-validated, typed error envelope                              |
| Database     | **Neon Postgres** via **Hyperdrive**, **Drizzle ORM** + migrations, **RLS on every table**           |
| Real-time    | Cloudflare **Durable Object** (SQLite-backed, hibernatable WebSockets) + simulate mode               |
| Media        | Cloudflare **R2**, responsive AVIF/WebP, `<video>` poster + byte-range                               |
| Bonus media  | **FFmpeg** poster + HLS. Free: offline → R2. Paid: Container + Queues. See Phase 8b                  |
| Environments | **staging** + **production** (Neon branches · Wrangler envs · separate Pages/Workers)                |
| Domain       | `oche.humza-butt.space` (prod) · `oche-staging.humza-butt.space`, via CNAME                          |
| Quality      | TS strict, ESLint/Prettier, Vitest (heaps), Playwright, axe, high coverage, CI gates                 |

**Repo layout:**

```
oche/
├── apps/
│   ├── web/                 Vite + React SPA
│   └── api/                 Hono Worker (REST + SQLite Durable Object)
├── packages/
│   ├── db/                  Drizzle schema + RLS policies, migrations, seed (Neon)
│   ├── shared/              Zod schemas + shared TS types + WS message types
│   └── config/              shared eslint/tsconfig/tailwind presets
├── services/
│   └── transcoder/          (optional) FFmpeg - offline script or paid Container
├── infra/                   wrangler.toml (envs), hyperdrive/R2/DO bindings, DNS notes
├── scripts/                 loc.mjs · rules-sync.mjs · doctor.mjs · stats.mjs · rls-check.mjs · banner.mjs
├── .cursor/rules/           00…130 .mdc  (mirrored to .claude/rules + .agents/rules)
├── .claude/rules/  .agents/rules/        generated mirrors
├── .github/workflows/       ci.yml · deploy-staging.yml · deploy-production.yml · release.yml
├── docs/                    adr/ · diagrams/ · the docs hub (see Phase 10)
├── AGENTS.md · CLAUDE.md · README.md · ARCHITECTURE.md · SECURITY.md · SUBMISSION.md
├── package.json (workspaces) · tsconfig.base.json · .nvmrc · .editorconfig
```

---

## Environments & domains

Two long-lived environments, fully isolated so a staging mistake can never touch prod.

|              | Staging                             | Production                  |
| ------------ | ----------------------------------- | --------------------------- |
| Git branch   | `develop`                           | `main` (deploy on tag `v*`) |
| Neon         | `staging` branch                    | `main`/`production` branch  |
| Worker (API) | `[env.staging]`                     | `[env.production]`          |
| Hyperdrive   | config → staging Neon               | config → prod Neon          |
| R2           | `oche-media-staging`                | `oche-media`                |
| App URL      | `oche-staging.humza-butt.space`     | `oche.humza-butt.space`     |
| API URL      | `oche-api-staging.humza-butt.space` | `oche-api.humza-butt.space` |

**DNS (CNAME on the `humza-butt.space` Cloudflare zone):** each hostname is a single-level subdomain of the apex, so it's covered by the free Universal SSL `*.humza-butt.space` cert (deeper nesting like `api.oche.…` would need paid Advanced Certificate Manager - avoid it).

```
oche                 CNAME  oche.pages.dev            (prod SPA, proxied)
oche-api             CNAME  oche-api.<acct>.workers.dev (prod API, proxied)
oche-staging         CNAME  oche-staging.pages.dev    (staging SPA, proxied)
oche-api-staging     CNAME  oche-api-staging.<acct>.workers.dev (staging API, proxied)
```

Add each as a **custom domain** in the respective Pages/Workers project so Cloudflare provisions the edge cert automatically.

---

## Cost & free tier (verified current)

**Everything except the optional FFmpeg Container runs on free tiers - target spend £0.** Your custom domain is free because the `humza-butt.space` zone is already on Cloudflare; you're only adding CNAME records and per-project custom domains.

| Component                          | Free? | Note                                                                       |
| ---------------------------------- | ----- | -------------------------------------------------------------------------- |
| Pages (×2 envs), Workers (×2 envs) | ✅    | Free tiers; `*.pages.dev` / `*.workers.dev` + your CNAMEs                  |
| Hyperdrive                         | ✅    | On the free Workers plan (limited daily usage; pooling + caching included) |
| Durable Object (`SessionRoom`)     | ✅    | Free **only with SQLite backend** (`new_sqlite_classes`)                   |
| Neon (main + staging branches)     | ✅    | Free project tier; branching is free                                       |
| R2 (×2 buckets)                    | ✅    | 10 GB + zero egress; may need a card to _activate_                         |
| **Containers + Queues (Phase 8b)** | ❌    | Workers Paid ($5/mo). Use the free offline FFmpeg path instead.            |

---

## Data contract (use verbatim across phases)

RLS needs an ownership column. `owner_id` models the principal (a venue/operator account) that owns a session; players + score_events inherit ownership through their session.

```
sessions
  id            uuid pk default gen_random_uuid()
  owner_id      uuid not null                      -- RLS principal (venue/operator)
  status        text not null check in ('active','completed')
  title         text not null
  video_url     text          -- R2 key of game video
  video_poster  text          -- poster frame
  hls_url       text          -- optional adaptive playlist
  created_at    timestamptz not null default now()
  updated_at    timestamptz not null default now()

players
  id            uuid pk default gen_random_uuid()
  session_id    uuid not null references sessions(id) on delete cascade
  name          text not null
  score         integer not null default 0
  photo_url     text
  position      integer not null default 0
  -- index (session_id)

score_events
  id            uuid pk default gen_random_uuid()
  player_id     uuid not null references players(id) on delete cascade
  delta         integer not null
  new_score     integer not null
  created_at    timestamptz not null default now()
```

**REST contract:** `GET /sessions` (paginated), `GET /sessions/:id` (session + players + recent score_events), `POST /sessions` (session + players, transactional), `PATCH /sessions/:id` (status and/or player score changes; writes score_events; notifies the Durable Object). Plus `WS /sessions/:id/live`. All bodies Zod-validated (strict, unknown keys rejected); errors return `{ error, issues? }`, never a stack trace.

**RLS model (summary):** every table `ENABLE` + `FORCE ROW LEVEL SECURITY`; the Worker connects as a least-privileged role (never the Neon owner, which bypasses RLS); each request opens a transaction and `SET LOCAL app.current_owner = <principal>`; policies restrict rows to `owner_id = current_setting('app.current_owner')::uuid`. Production upgrade: swap the GUC for JWT-based `auth.user_id()` via Neon's `authenticatedRole` + `authUid()`.

---

## Cursor / agent rule set (full)

Implemented in Phase 1 as `.cursor/rules/NN-*.mdc`, mirrored to `.claude/rules/` and `.agents/rules/` by `npm run rules:sync`:

```
00-project.mdc        (alwaysApply) purpose, stack, env model, golden rules, "core before polish"
10-typescript.mdc     strict TS, no any, named exports, consistent-type-imports, JSDoc on public API
20-frontend-react.mdc Vite/React 19, TanStack Query for all server state, optimistic score updates, code-split
30-styling.mdc        Tailwind v4 + shadcn only; tokens in index.css; no ad-hoc CSS; deliberate (not default) look
40-api-hono.mdc       every route Zod-validated (strict), typed error envelope, no secrets/stack traces leaked
50-database-rls.mdc   Drizzle; EVERY table enableRLS + FORCE + policies; app uses least-priv role; migrations reviewed
60-realtime-do.mdc    SQLite-backed DO, hibernatable WS, typed messages from packages/shared, reconnect + fallback
70-security.mdc       input validation, RLS backstop, signed R2 URLs, security headers/CSP, secrets, PII/GDPR
80-testing.mdc        heaps of unit tests; every branch/error path; coverage thresholds; deterministic; naming
90-accessibility.mdc  semantic HTML, keyboard, focus, live regions, prefers-reduced-motion, axe = 0
100-media.mdc         responsive AVIF/WebP, srcset/sizes, lazy/async, byte-range video, posters, formats
110-docs.mdc          keep README's 5 graded sections current; ADRs for decisions; doc every public surface
120-git.mdc           conventional commits; develop=staging, main=prod, tag v* releases; small PRs
130-environments.mdc  never mix staging/prod secrets; wrangler envs; Neon branch per env; no prod data in tests
```

---

## npm script catalogue (all of them)

Scaffolded as placeholders in Phase 0, fully implemented across the build (custom ones in Phase 11). Workspace-aware (`-w apps/web`, `--workspaces --if-present`).

**Run / dev**

```
dev            run web + api together (concurrently)
dev:web        vite dev server (SPA)
dev:api        wrangler dev (API + DO), local
preview        preview built SPA
```

**Build**

```
build          build all workspaces
build:web      build SPA
build:api      build/bundle Worker
build:shared   build shared types
```

**Quality**

```
typecheck      tsc --noEmit across workspaces
lint           eslint
lint:fix       eslint --fix
format         prettier --write
format:check   prettier --check
check          typecheck + lint + format:check + test:unit + size  (the "everything" gate)
```

**Test**

```
test           default (unit)
test:unit      Vitest unit
test:unit:watch
test:integration   API ↔ Neon test branch
test:rls       assert RLS isolation (a principal cannot read another's rows)
test:contracts MSW/OpenAPI contract tests
test:e2e       Playwright
test:a11y      axe (zero violations)
test:visual    Playwright screenshot regression
coverage       coverage report w/ thresholds
test:ci        typecheck → unit+coverage → rls → a11y → e2e → visual
```

**Database / migrations**

```
db:generate        drizzle-kit generate (schema → SQL incl. RLS policies)
db:migrate         apply to the env in DATABASE_URL
db:migrate:staging apply to Neon staging branch
db:migrate:prod    apply to Neon prod branch
db:studio          drizzle studio
db:seed            seed current env (idempotent; demo owners A + B only)
db:seed:staging    seed staging
db:seed:prod       seed production (demo owners only - does not wipe other owners)
db:reset           drop + recreate + migrate + seed (local/staging only; guarded against prod)
db:rls:check       fail if any table lacks RLS enabled+forced, or app role can bypass
```

**Deploy / infra**

```
deploy:staging     migrate:staging → deploy web+api to staging
deploy:prod        migrate:prod → deploy web+api to production
deploy:preview     PR preview deploy
neon:branch        create/refresh the staging Neon branch
hyperdrive:setup   create Hyperdrive configs (staging+prod)
r2:setup           create R2 buckets (staging+prod)
secrets:put        push Worker secrets per env
env:pull           pull env/bindings for local dev
```

**Release**

```
changeset          add a changeset
version            apply version bump + changelog
release            build + version + tag
release:patch | release:minor | release:major
```

**DX / meta (the "useful + cool" deck)**

```
loc            lines-of-code report (cloc/scc) by language + tests vs src ratio
stats          pretty repo stats: files, LOC, test count, bundle size, last commit
rules:sync     mirror .cursor/rules → .claude/rules + .agents/rules (single source of truth)
rules:check    fail if mirrors are stale vs .cursor/rules
docs:api       TypeDoc → docs/api
size           built Worker + SPA bundle size vs budget (gzip/brotli)
doctor         env doctor: Node matches .nvmrc, wrangler auth, neon reachable, R2/Hyperdrive bindings
clean          remove dist/coverage/playwright artifacts
reset          clean + reinstall
banner         print a gradient ASCII "OCHE" banner + version
ship-it        run `check`; on full green print a celebratory ASCII bullseye
postinstall    print banner once (guarded off in CI)
```

---

## Phase 0 - Monorepo scaffold & tooling

**Goal:** A clean npm-workspaces monorepo that installs, type-checks, lints, builds, and renders a styled shadcn Button - with every script present as a placeholder and both env config files stubbed.

**Prompt:**

```
Scaffold an npm-workspaces TypeScript monorepo named "oche" (no pnpm/yarn - use a "workspaces" array
in the root package.json covering apps/*, packages/*, services/*).
- tsconfig.base.json (strict, ES2022, moduleResolution "bundler") extended by each package; packages/config
  holds shared eslint + tsconfig + tailwind presets.
- Root flat ESLint + Prettier + .editorconfig + .gitignore + .nvmrc (Node 20) + .npmrc.
- apps/web: Vite + React 19 + TS. Add react-router-dom, @tanstack/react-query. Configure Tailwind v4 via
  @tailwindcss/vite, add the "@/*" alias in tsconfig.json + tsconfig.app.json + vite.config.ts, create
  src/index.css with the Tailwind import + theme-token layer, then `npx shadcn@latest init` (neutral,
  new-york) and add a Button to prove rendering.
- apps/api: Hono on Cloudflare Workers (wrangler) with placeholder GET /health.
- packages/db: drizzle-orm + drizzle-kit + @neondatabase/serverless. Empty schema + drizzle.config.ts that
  reads DATABASE_URL (so staging/prod just swap the env var).
- packages/shared: Zod schemas + inferred types + WS message types (stubs).
- infra/wrangler.toml: define [env.staging] and [env.production] for the API worker, each with commented
  placeholders for Hyperdrive, R2 bucket, and a SQLite Durable Object binding (new_sqlite_classes).
- .env.example listing every var (DATABASE_URL, DATABASE_URL_STAGING/PROD, R2 vars, APP_ORIGIN per env, etc.).
- Root package.json: add the FULL script catalogue from the kit as placeholders (custom ones can echo "TODO").
- LICENSE = MIT + a one-line copyright header constant applied to source files.
Ensure `npm install`, `npm run typecheck`, `npm run lint`, `npm run build` pass and the Button renders styled.
```

**Done:** install/typecheck/lint/build green; shadcn Button styled; `apps/api` serves `/health` via `wrangler dev`; every catalogue script exists (placeholder ok).

---

## Phase 1 - Cursor/agent rules + AGENTS/CLAUDE + sync

**Goal:** The full numbered rule set, plus a one-source-of-truth sync to `.claude` and `.agents`.

**Prompt:**

```
Create the complete Cursor rule set in .cursor/rules/ as NN-name.mdc files with proper frontmatter
(description, globs, alwaysApply where right), exactly per the kit's rule list: 00-project, 10-typescript,
20-frontend-react, 30-styling, 40-api-hono, 50-database-rls, 60-realtime-do, 70-security, 80-testing,
90-accessibility, 100-media, 110-docs, 120-git, 130-environments. Each rule should be concrete and specific
to THIS project (cite our stack, the data contract, the env model), not generic boilerplate.

Create AGENTS.md and CLAUDE.md at the root: purpose, stack, env model, "how to run" (the npm scripts),
the definition of done for a change, and the rule that RLS + the canary-free MIT licence + staging/prod
isolation are non-negotiable.

Implement scripts/rules-sync.mjs (`npm run rules:sync`): copy .cursor/rules/*.mdc into .claude/rules/ and
.agents/rules/ (transforming frontmatter if needed), so .cursor is the single source of truth. Add
`npm run rules:check` that fails CI if the mirrors are out of date. Run rules:sync once to generate mirrors.
```

**Done:** 14 `.mdc` rules exist and are project-specific; `AGENTS.md` + `CLAUDE.md` present; `rules:sync` produces `.claude/rules` + `.agents/rules`; `rules:check` passes.

---

## Phase 2 - Database: schema, RLS, migrations, seed (Neon + Hyperdrive + Drizzle)

**Goal:** A relational schema where **every table is RLS-protected**, with migrations that encode the policies, and seed data for staging.

**Prompt:**

```
In packages/db implement the Drizzle schema per the data contract (sessions, players, score_events) with FKs,
the status check, owner_id on sessions, and an index on players(session_id).

RLS - apply to EVERY table:
- Call .enableRLS() on each table and define policies with Drizzle's pgPolicy / crudPolicy (from
  drizzle-orm/neon) so db:generate emits them into the migration SQL.
- Ownership model for the take-home: a least-privileged app role (e.g. pgRole('oche_app')) and policies that
  allow access only where the row's owner_id equals current_setting('app.current_owner', true)::uuid. For
  players/score_events (no owner_id), policy via a subquery to the parent session's owner_id.
- Add a raw-SQL migration step that runs `ALTER TABLE <t> FORCE ROW LEVEL SECURITY;` on all tables so even
  the table owner is subject to policies.
- Document in code comments the PRODUCTION upgrade: replace the GUC with JWT auth - Neon authenticatedRole +
  authUid(sessions.owner_id) so auth.user_id() from the JWT drives access (Neon RLS / Data API).

Tooling:
- drizzle.config.ts reads DATABASE_URL; the Worker connects THROUGH Hyperdrive at runtime (Neon direct URL
  for migrations/seed). Provide a db helper that, per request, opens a transaction and SET LOCAL
  app.current_owner before queries.
- Scripts: db:generate, db:migrate, db:migrate:staging, db:migrate:prod, db:seed, db:seed:staging, db:seed:prod, db:reset
  (guarded so it refuses if the target looks like prod), and db:rls:check (query pg_class: fail if any table
  has relrowsecurity=false or relforcerowsecurity=false; assert the app role is NOT a bypassrls role).
- Seed: ~6 sessions across 2 owner_ids (to prove isolation), mixed active/completed, 2–4 players each with
  names/scores/placeholder photo_url, sample video_url + poster for completed, some score_events. Idempotent.

packages/shared: Zod schemas for Session, Player, ScoreEvent, CreateSessionInput, PatchSessionInput, response
envelopes, and WS message types - kept in agreement with the Drizzle types.
Write packages/db/README.md covering the Neon branch setup (main + staging), Hyperdrive, and the RLS model.
```

**Done:** `db:generate` emits schema + RLS policies; `db:migrate:staging` applies to the Neon staging branch; `db:rls:check` passes (RLS enabled+forced everywhere, app role can't bypass); seed creates two owners whose data is mutually isolated.

---

## Phase 3 - REST API (Hono Worker)

**Goal:** The four endpoints, validated, secure, owner-scoped via RLS.

**Prompt:**

```
In apps/api implement the Hono REST API over the Drizzle/Neon-via-Hyperdrive layer:
- Resolve the request principal (for the take-home, from a signed header/API key → owner_id; documented as a
  stand-in for JWT auth) and run every DB call inside a transaction that SET LOCAL app.current_owner, so RLS
  enforces isolation even if a query forgets a WHERE owner_id.
- GET /sessions: pagination (cursor or page+limit), returns sessions + player count + status; cache headers.
- GET /sessions/:id: session + ordered players + recent score_events; 404 (typed) if not found/visible.
- POST /sessions: Zod-validate CreateSessionInput; insert session + players transactionally; return created.
- PATCH /sessions/:id: Zod-validate; update status and/or an array of player score changes; write score_events;
  bump updated_at; on score change notify the SessionRoom DO (Phase 4) to broadcast.
- Central error handling (typed envelope, no stack traces). Security middleware: CORS allowlist (per-env
  APP_ORIGIN), security headers/CSP, request-size limits, a simple rate limiter, strict Zod (reject unknown).
- Self-documenting via hono/zod-openapi → serve /openapi.json.
- Vitest unit tests per handler: happy path, each validation failure, 404, and an RLS-denied case.
```

**Done:** all four endpoints work against seeded staging data; cross-owner access returns nothing/404 by RLS; invalid input → typed 4xx; OpenAPI served; handler tests green.

---

## Phase 4 - Real-time via SQLite Durable Object

**Goal:** Live updates the idiomatic, free-tier Cloudflare way.

**Prompt:**

```
Implement a Durable Object `SessionRoom` in apps/api using HIBERNATABLE WebSockets:
- Declare it with the SQLite storage backend (new_sqlite_classes migration) - required for the free plan.
- Clients connect to WS /sessions/:id/live; the Worker authorises the principal, then routes to the DO keyed
  by session id.
- On a score PATCH, the API tells that SessionRoom to broadcast a typed message
  { type:'score', playerId, newScore, delta } (types from packages/shared) to all connected clients.
- "simulate" mode: an alarm/interval that periodically applies small random score changes to an active
  session and broadcasts them, so reviewers SEE live updates with no manual editing. Togglable.
- Broadcast status changes too. Keep messages small + typed.
- Document the POLLING fallback (GET /sessions/:id via TanStack Query interval) for the README.
Add a Playwright test: a score change in one tab appears live in a second tab.
```

**Done:** two tabs on a session see live updates; simulate mode animates an active session; messages typed; fallback documented.

---

## Phase 5 - React SPA shell

**Goal:** Routing, data layer, layout, theme.

**Prompt:**

```
Build apps/web shell:
- React Router: "/" (overview), "/history", "/history/:id". Lazy-load route components.
- TanStack Query client (staleTime, retry, dedupe); a typed api client from packages/shared; a useLiveSession
  hook (WebSocket + auto-reconnect + polling fallback).
- Responsive layout (header/nav/content) from shadcn primitives + Tailwind; theme tokens (light/dark) in
  index.css; container queries via Tailwind v4. Deliberate accent + spacing - not default shadcn.
- Reusable loading (Skeleton) / error (Alert) / empty states; accessible focus management on route change.
- Read APP env (staging vs prod API base URL) from Vite env vars.
Keep state server-driven via TanStack Query; no global store.
```

**Done:** routes load with code splitting; query client + typed api + live hook wired; responsive shell with proper states; env-aware API base URL.

---

## Phase 6 - Session Overview

**Goal:** Primary screen with editable scores + live updates.

**Prompt:**

```
Build the Session Overview view:
- Session ID, title, status badge, and the player list: photo, name, score.
- Photos: responsive <img> srcset/sizes (AVIF/WebP), width/height set (no CLS), loading="lazy",
  decoding="async", initials-avatar fallback.
- Editable scores: inline +/- and direct entry; PATCH with an OPTIMISTIC TanStack Query update, rollback +
  toast on error.
- Subscribe to the session WebSocket; reflect live/simulated score + status changes with a subtle highlight
  that respects prefers-reduced-motion.
- Fully keyboard operable; labelled controls; a polite live region announces score changes to screen readers.
```

**Done:** scores edit optimistically and persist; live/simulated updates render smoothly; photos responsive + shift-free; a11y verified.

---

## Phase 7 - Match History + video

**Goal:** History list → detail → video.

**Prompt:**

```
Build Match History:
- "/history": paginated list (title, date, status, player count, poster thumbnail); virtualize if long; each
  row links to detail.
- "/history/:id": loads full session and plays its game VIDEO - <video> with poster, preload="metadata",
  controls, width/height (no CLS), captions slot. Serve video from R2 with byte-range so seeking works and
  the whole file isn't downloaded. If an hls_url exists, use HLS with MP4 fallback and the Media Capabilities
  API to choose the best source.
- Clicking a session loads cache-first via TanStack Query and renders fast.
```

**Done:** history paginates + virtualizes; clicking loads a session and plays its video with poster, metadata-only preload, working seek.

---

## Phase 8 - Media handling (R2)

**Goal:** Make "efficient handling of images/video" real.

**Prompt:**

```
Wire real media handling against per-env R2 buckets (oche-media / oche-media-staging):
- An upload endpoint with strict mime + size validation for photos and videos; store keys in the DB.
- Serve media with long-cache immutable hashed keys, byte-range for video, and SIGNED short-lived URLs for
  any private asset.
- Images: responsive AVIF/WebP variants (Cloudflare Images or a sharp step - document the choice).
- Video: posters served; preload metadata only; document the streaming strategy.
Update the README media section as you go (Phase 10).
```

**Done:** photos served as responsive AVIF/WebP with caching; video from R2 with range + poster; uploads validated; signed URLs for private assets; per-env buckets.

### Phase 8b - FFmpeg poster + HLS (OPTIONAL - the only paid-plan component)

> Cloudflare Containers + Queues need the Workers Paid plan ($5/mo). Default to the free offline path.

**Free path (recommended):**

```
scripts/transcode-local.mjs runs local FFmpeg over seed videos → per video: a poster (keyframe → AVIF/WebP)
and ONE 720p H.264 HLS rendition + playlist. Upload outputs to R2; set video_poster + hls_url. In
ARCHITECTURE.md + README, document the production design: R2 upload event → Cloudflare Queue → FFmpeg in a
Cloudflare Container → write HLS/poster to R2 → update DB, with idempotency, retries/DLQ, multiple renditions,
resource bounds. The demo serves pre-generated artifacts to stay free.
```

**Paid path (only if you enable Workers Paid):**

```
services/transcoder: a Cloudflare Container (FFmpeg via Dockerfile) consuming a Queue message after upload;
generate poster + one HLS rendition, write to R2, update DB; idempotent, small instance, fails soft.
```

**Done:** sessions have a poster + HLS in R2; player upgrades to HLS with MP4 fallback; README documents the automated pipeline.

---

## Phase 9 - Tests (heaps)

**Goal:** Broad, deep coverage - a primary seniority signal for this role.

**Prompt:**

```
Build an extensive test suite. Aim for MANY focused unit tests, not a few big ones.

Unit (Vitest) - cover every branch and error path:
- schema: each field valid/invalid, boundary values, unknown-key rejection, every envelope shape.
- API handlers: happy path + EACH validation failure + 404 + RLS-denied + pagination edges (empty, last page).
- score logic: increments, direct set, score_event creation, negative/overflow guards.
- adapters/utils, the typed error envelope, security headers middleware, rate limiter, signed-URL builder.
- WS message (de)serialization for every message type; DO broadcast + simulate (with fake timers).
- media: mime/size validation accept + reject matrix; byte-range header parsing.

Integration:
- test:integration against a disposable Neon branch (or pglite): real inserts/queries through the db layer.
- test:rls: connect as the app role, set app.current_owner to owner A, assert you canNOT read owner B's
  sessions/players/score_events for SELECT/UPDATE/DELETE - proves the RLS backstop.

Component / e2e / a11y / visual:
- React component tests for Overview + History (loading/error/empty, optimistic update rollback).
- Playwright e2e: dashboard loads; edit score persists + broadcasts to a 2nd tab; history → click → video
  loads with poster + seekable; reduced-motion path.
- axe a11y over both screens → zero violations.
- Visual regression at small/medium/large container widths + light/dark.

Coverage thresholds: lines/branches/functions ≥ 90% for packages/db, packages/shared, apps/api; ≥ 80% for
apps/web. `test:ci` chains typecheck → unit+coverage → rls → a11y → e2e → visual. Everything deterministic;
Playwright boots web + local API via webServer.
```

**Done:** large green unit suite; `test:rls` proves cross-owner isolation; e2e covers the core journeys; axe clean; coverage thresholds met.

---

## Phase 10 - Documentation (extensive)

**Goal:** The README is graded; the docs hub signals seniority and supports the interview.

**Prompt:**

```
Write the documentation hub.

README.md - lead with badges + a screenshot/GIF, then the FIVE GRADED SECTIONS, concrete to this codebase:
1. Frontend performance - code splitting, TanStack Query caching/dedupe + optimistic updates, virtualization,
   image lazy + srcset/AVIF, metadata-only video preload, no-CLS sizing, preconnect, bundle budget.
2. Efficient images/video - R2 + edge caching + immutable keys, responsive AVIF/WebP, byte-range video,
   posters, optional HLS + Media Capabilities source selection, signed URLs.
3. At scale - Postgres read replicas + Hyperdrive pooling, cursor pagination + indexing, queue-based
   transcoding, WS fan-out scaling (DO sharding/hibernation), edge caching (KV), observability, rate limiting.
4. Security - input validation, RLS backstop (explain the model), SQLi (parameterised Drizzle), XSS + CSP,
   CORS, signed/expiring media URLs, secrets per env, PII: player names + photos are personal data → GDPR
   (minimisation, retention, erasure), upload validation, staging/prod isolation.
5. Production mitigations - concrete per item: JWT auth + RBAC (and the Neon-RLS JWT upgrade), WAF, secret
   rotation, monitoring/alerting, backups, least-privilege Cloudflare tokens, dependency scanning.
Also: quick start (setup → neon branches → migrate → seed → dev), the API contract, env/domain table, and a
"trade-offs & what I'd extend" note.

Supporting docs:
- ARCHITECTURE.md (the why); docs/diagrams/ (mermaid: architecture, data flow, deploy, RLS).
- docs/adr/: 0001-spa-vs-next, 0002-neon-hyperdrive, 0003-sqlite-durable-objects, 0004-rls-everywhere,
  0005-staging-prod-envs, 0006-tailwind-shadcn, 0007-media-handling, 0008-testing-strategy.
- SECURITY.md (RLS + threat model + reporting), docs/RLS.md (policies explained + how to extend to JWT auth),
  docs/ENVIRONMENTS.md, docs/DEPLOYMENT.md, docs/TESTING.md, docs/PERFORMANCE.md, docs/MEDIA.md,
  docs/RUNBOOK.md (deploy/rollback/incident), docs/API.md (links OpenAPI), docs/FAQ.md, docs/TROUBLESHOOTING.md.
- CONTRIBUTING.md, CHANGELOG.md (Keep a Changelog), SUBMISSION.md (problem, live URLs, the 5 answers linked).
- `docs:api` (TypeDoc) → docs/api.
Keep it accurate - wrong docs are worse than none.
```

**Done:** README leads with the 5 graded sections; ADRs + the docs hub + diagrams + SUBMISSION exist and are accurate; TypeDoc builds.

---

## Phase 11 - npm scripts & DX

**Goal:** Implement the custom scripts so the whole catalogue is real.

**Prompt:**

```
Implement the custom scripts under scripts/ (Node ESM, minimal deps; zero-dep ANSI for colour; guard fun
output off in CI):
- loc.mjs (`loc`): lines-of-code report via cloc or scc - by language, plus a tests-vs-src ratio, boxed table.
- stats.mjs (`stats`): files, total LOC, test count, built bundle sizes, last commit - pretty table.
- doctor.mjs (`doctor`): Node matches .nvmrc; wrangler authenticated; staging Neon reachable; required env
  vars present; R2 + Hyperdrive bindings resolve - pass/fail table.
- rls-check.mjs (`db:rls:check`): per the Phase 2 spec.
- rules-sync.mjs / rules:check (from Phase 1).
- size.mjs (`size`): bundle size vs budget (gzip + brotli), non-zero exit if over.
- banner.mjs (`banner`) + `ship-it` (run check; on green, ASCII bullseye).
Wire `check`, `test:ci`, `prepublishOnly`/release. Confirm every catalogue script runs (no leftover TODOs).
```

**Done:** `loc`, `stats`, `doctor`, `db:rls:check`, `rules:sync`/`rules:check`, `size`, `banner`, `ship-it` all work; `check` is the single source-of-truth gate; nothing fun runs in CI.

---

## Phase 12 - CI/CD + staging & production deploy

**Goal:** Green checks on PRs, automatic staging on `develop`, gated production on `main`/tags - all on your domain.

**Prompt:**

```
GitHub Actions + Cloudflare, two environments.

.github/workflows/ci.yml (push/PR): Node from .nvmrc, `npm ci`, then typecheck → lint → rules:check →
unit+coverage → rls → a11y → build → size → e2e → visual. Upload Playwright report + coverage. README badges.

.github/workflows/deploy-staging.yml (push to develop): db:migrate:staging (Neon staging branch) → deploy
apps/api to Worker [env.staging] (+ SQLite DO, Hyperdrive(staging), R2 staging bindings) → deploy apps/web to
the staging Pages project. Surface the staging URL.

.github/workflows/deploy-production.yml (push to main or tag v*): same steps against [env.production] +
the prod Neon branch + prod Pages project. Require the CI workflow to pass first (and ideally a manual
approval/environment protection rule).

.github/workflows/release.yml: changesets version PR + tag.

infra/wrangler.toml: [env.staging] and [env.production] with their own Hyperdrive ids, R2 buckets, DO
bindings, and vars (APP_ORIGIN). Secrets via `secrets:put` per env (never commit them).

DNS/domains: add custom domains in each Pages/Workers project and the four CNAMEs from the kit's env table
(oche / oche-api / oche-staging / oche-api-staging → humza-butt.space). Document the one-time setup +
rollback in docs/RUNBOOK.md. Provide a one-command local bootstrap (env + install + neon branch + migrate + seed).
```

**Done:** PRs show full CI + a preview; `develop` deploys to `oche-staging.humza-butt.space`; `main`/tag deploys to `oche.humza-butt.space`; migrations run per env against the right Neon branch; secrets isolated.

---

## Phase 13 - Polish, release & interview prep

**Goal:** Be ready to walk through and extend - which they said they'll do.

**Prompt:**

```
Final pass: `npm run check` green; `db:rls:check` green; verify BOTH envs live (sessions load, scores edit +
broadcast live, simulate animates, history → video plays with poster + seek). Tidy to conventional commits;
tag v1.0.0; set repo description, topics, social preview.

Create docs/INTERVIEW.md - a walkthrough script + crisp answers to likely "extend it" questions:
- Add real auth + RBAC, and flip RLS from the GUC stand-in to JWT (Neon authenticatedRole + authUid).
- Scale WebSockets to 10k concurrent sessions (DO sharding, hibernation, pub/sub).
- Thousands of sessions in the list (cursor pagination, indexes, edge caching).
- Real transcoding queue with retries/DLQ + multiple renditions.
- Observability: trace Worker → DO → Hyperdrive → Neon; error budgets.
- Data protection: photo PII retention/erasure, EU residency, staging data hygiene.
- Why staging+prod the way you built it; how rollback works (RUNBOOK).
Keep answers specific to your implementation.
```

**Done:** both envs verified; tagged v1.0.0; `INTERVIEW.md` ready.

---

## Submission checklist

- [ ] React SPA: Session Overview (ID, players+scores, photo, status), editable scores, **live updates**, responsive
- [ ] Match History: list → click → **video plays** (poster, seek, metadata preload)
- [ ] API: `GET/POST/PATCH /sessions` + `GET /sessions/:id`, all Zod-validated, owner-scoped
- [ ] Neon Postgres, migrations, seed; **RLS enabled + forced on every table**; `db:rls:check` green
- [ ] Real-time: SQLite Durable Object websockets + simulate mode (polling fallback documented)
- [ ] Media: per-env R2, responsive AVIF/WebP, byte-range video, signed URLs; (optional) offline FFmpeg poster+HLS
- [ ] Full Cursor rule set 00–130, mirrored to `.claude`/`.agents`; `rules:check` green
- [ ] Heaps of unit tests + integration + **RLS isolation test** + e2e + a11y + visual; coverage thresholds met
- [ ] Extensive docs: README's 5 graded sections + ADRs + SECURITY/RLS + RUNBOOK + INTERVIEW + diagrams
- [ ] Full npm catalogue implemented (incl. `loc`, `rules:sync`, `doctor`, `db:rls:check`)
- [ ] **Staging + production** live: `oche-staging.humza-butt.space` + `oche.humza-butt.space`; CI gated
- [ ] MIT licence; tagged `v1.0.0`; you can walk through and extend every decision

---

### Closing note

This is the maximalist build - RLS everywhere, two environments on your domain, a complete rule set, heaps of tests, and a real docs hub. It's a serious Cloud Developer signal, but its value is unlocked by the two rules at the top: **ship the core to staging first**, and **be able to defend every file**. Do that and the breadth becomes evidence of judgement rather than noise.

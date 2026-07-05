# Project roadmap - Oche take-home

**Last updated:** Tier 7 complete - verify staging deploy next.  
**Goal:** Close homework gaps, verify staging/prod, then polish for interview.

Use checkbox files in [checklists/](./checklists/) to track progress. This doc is the **narrative + full tier reference**.

---

## Current status snapshot

### What is done (core homework)

| Area                                                           | Status     |
| -------------------------------------------------------------- | ---------- |
| React SPA - live scores, history, video detail                 | ✅         |
| REST API - 4 required endpoints + WS + media                   | ✅         |
| Neon Postgres - schema, migrations, seed, RLS                  | ✅         |
| Real-time - Durable Object WebSocket + polling fallback        | ✅         |
| README graded sections                                         | ✅ written |
| Tests - unit, e2e, RLS, bundle budget                          | ✅         |
| Cloudflare stack - Workers, Pages, R2, Hyperdrive (configured) | ✅         |
| Docs - architecture, security, ADRs, diagrams                  | ✅         |

### What needs attention before submit

| Priority | Item                                                      | Doc                                                    |
| -------- | --------------------------------------------------------- | ------------------------------------------------------ |
| 🔴       | Staging/prod deploy verified with correct `VITE_API_BASE` | [02-pre-submission](./checklists/02-pre-submission.md) |
| 🟡       | README virtualization claim - implement or soften wording | Done (Tier 2)                                          |
| 🟡       | `db:force-rls` in deploy pipeline                         | [02-pre-submission](./checklists/02-pre-submission.md) |
| 🟡       | Re-seed locally (`npm run db:seed`) for player photos     | -                                                      |
| 🟡       | Rehearse 90s interview tour                               | [INTERVIEW.md](./INTERVIEW.md)                         |

---

## Enhancement tiers (full reference)

Prioritised backlog. **Impact** = interview signal · **Effort** = S / M / L.  
Detailed checkboxes: [checklists/04-enhancements.md](./checklists/04-enhancements.md).

---

### Tier 1 - High impact, homework-aligned (**complete**)

| #   | Enhancement                                     | Effort | Notes                       |
| --- | ----------------------------------------------- | ------ | --------------------------- |
| 1.1 | Show session ID + copy button                   | S      | ✅ `SessionId` component    |
| 1.2 | Seed player photos                              | S      | ✅ ui-avatars in seed       |
| 1.3 | Create session form (POST from UI)              | M      | ✅ `/sessions/new`          |
| 1.4 | `VITE_API_BASE` per env in deploy               | S      | ✅ `build-web.mjs` + CI env |
| 1.5 | `build:web` in `deploy:staging` / `deploy:prod` | S      | ✅ in deploy scripts        |
| 1.6 | README media claims - implement or soften       | S–M    | ✅ srcset + README aligned  |

---

### Tier 2 - UX & dashboard polish (**complete**)

| #   | Enhancement                          | Effort | Notes                                |
| --- | ------------------------------------ | ------ | ------------------------------------ |
| 2.1 | Session picker / tabs                | M      | ✅ `SessionPicker` on Overview       |
| 2.2 | “End session” → `status: completed`  | S      | ✅ PATCH + WS broadcast              |
| 2.3 | Score history timeline               | M      | ✅ `ScoreTimeline` on SessionDetail  |
| 2.4 | History pagination / infinite scroll | M      | ✅ `useInfiniteQuery` + `nextCursor` |
| 2.5 | History list virtualization          | M      | ✅ `@tanstack/react-virtual`         |
| 2.6 | Empty / error states with actions    | S      | ✅ `QueryFeedback`                   |
| 2.7 | Loading skeletons                    | S      | ✅ `ui/skeleton.tsx`                 |
| 2.8 | Dark mode toggle                     | M      | ✅ `useTheme` + light palette        |

---

### Tier 3 - Media (501 “know your formats” signal) (**complete**)

| #   | Enhancement                             | Effort | Notes                                    |
| --- | --------------------------------------- | ------ | ---------------------------------------- |
| 3.1 | Upload video/photo in UI                | M      | ✅ `SessionMediaSection` + CreateSession |
| 3.2 | Responsive images (`srcset`/`sizes`)    | S      | ✅ `PosterThumb` + `media-src.ts`        |
| 3.3 | Offline transcode on seed clip          | M      | ✅ `npm run media:transcode -- --api …`  |
| 3.4 | Preconnect to API/media in `index.html` | S      | ✅ Vite preconnect plugin                |
| 3.5 | Media Capabilities API for video        | M      | ✅ `SessionVideo`                        |
| 3.6 | Upload progress + cancel                | M      | ✅ XHR upload + abort                    |

---

### Tier 4 - Auth & multi-tenant (live “extend it” answers) (**complete**)

| #   | Enhancement                              | Effort | Notes                                         |
| --- | ---------------------------------------- | ------ | --------------------------------------------- |
| 4.1 | JWT auth (Neon Auth / Clerk / CF Access) | L      | ✅ HS256 JWT + `POST /auth/token`             |
| 4.2 | RLS via `auth.user_id()`                 | L      | ✅ Neon upgrade doc + example SQL             |
| 4.3 | Owner switcher in dev                    | S      | ✅ `OwnerSwitcher` - demo-key-a / demo-key-b  |
| 4.4 | API key management UI                    | L      | ✅ `/settings/keys` + hashed `api_keys` table |

---

### Tier 5 - Scale & reliability (**complete**)

| #   | Enhancement                    | Effort | Notes                                   |
| --- | ------------------------------ | ------ | --------------------------------------- |
| 5.1 | DO-backed rate limiting        | M      | ✅ `RateLimiter` DO per IP              |
| 5.2 | KV cache for session list      | M      | ✅ 15s TTL + version bump invalidation  |
| 5.3 | Structured logging + trace IDs | M      | ✅ JSON logs + `X-Trace-Id`             |
| 5.4 | Hyperdrive + read replicas     | L      | ✅ Documented in [SCALE.md](./SCALE.md) |
| 5.5 | Queue + Container transcoding  | L      | ✅ Pipeline in [MEDIA.md](./MEDIA.md)   |
| 5.6 | Deep health check              | S      | ✅ `/health?deep=1` DB ping             |

---

### Tier 6 - Quality & developer experience (**complete**)

| #   | Enhancement                   | Effort | Notes                                              |
| --- | ----------------------------- | ------ | -------------------------------------------------- |
| 6.1 | SPA component tests (RTL)     | M      | ✅ Overview score bump + History nav               |
| 6.2 | Contract tests vs OpenAPI     | M      | ✅ `tests/contracts/openapi.contract.test.ts`      |
| 6.3 | Visual regression (`@visual`) | M      | ✅ Playwright snapshots in `visual.spec.ts`        |
| 6.4 | `npm run deploy:staging:full` | S      | ✅ migrate → force-rls → rls check → seed → deploy |
| 6.5 | Update README quick start     | S      | ✅ Windows notes, `db:prepare`, full deploy        |
| 6.6 | Wrangler 4 upgrade            | M      | ✅ wrangler ^4 in apps/api + apps/web              |

---

### Tier 7 - Nice extras (time permitting) (**complete**)

| #   | Enhancement                        | Notes                                             |
| --- | ---------------------------------- | ------------------------------------------------- |
| 7.1 | PWA / offline read-only cache      | ✅ Workbox + React Query persist + offline banner |
| 7.2 | Export session PDF / scorecard     | ✅ Print-ready scorecard on SessionDetail         |
| 7.3 | i18n (EN first)                    | ✅ i18next + `en.json`; guides deferred           |
| 7.4 | Privacy-preserving analytics       | ✅ Plausible / CF Web Analytics via `VITE_*`      |
| 7.5 | OpenAPI Swagger / Redoc at `/docs` | ✅ Redoc static page + `export:openapi` script    |

---

### Tier 8 - Submission polish (**complete**)

| #   | Enhancement                         | Notes                                              |
| --- | ----------------------------------- | -------------------------------------------------- |
| 8.1 | Post-session completion panel       | ✅ `SessionCompletePanel`                          |
| 8.2 | History status filter + search      | ✅ API `?status=` + client-side refine             |
| 8.3 | Share board deep link               | ✅ `ShareSessionButton` vs `SessionId` copy        |
| 8.4 | Keyboard scoring + undo             | ✅ `useScoreKeyboard`, append-only undo            |
| 8.5 | Live + final analytics              | ✅ SVG charts + rich seed events                   |
| 8.6 | Timeline → video seek             | ✅ Proportional seek mapping                       |
| 8.7 | History filter panel + tagged cards | ✅ `HistoryFiltersPanel`, `HistorySessionCard`     |
| 8.8 | Scorecard preview modal             | ✅ `ScorecardPreviewModal` (body portal)           |
| 8.9 | Venue switch transition             | ✅ Overlay, cache reset, owner-scoped queries      |
| 8.10 | Session detail back button          | ✅ History-aware navigation                        |

---

## Sprint plan

### Sprint A - Submit-ready (~1 day)

**Target:** Homework spec fully demo-able on staging.

- [ ] Complete **Tier 1** (all six items)
- [ ] Tier 2.2 - End session button (optional but quick win)
- [ ] Work through [02-pre-submission](./checklists/02-pre-submission.md)
- [ ] Triage 🔴 items in [03-known-gaps](./checklists/03-known-gaps.md)

### Sprint B - Interview polish (~1 day)

**Target:** Confident walkthrough + honest depth.

- [ ] Tier 2.1, 2.3 - session picker + score timeline
- [ ] Tier 3.2 - srcset (or README aligned)
- [ ] Rehearse [INTERVIEW.md](./INTERVIEW.md) (90s tour + extension Q&A)

### Sprint C - If asked to extend live

**Target:** One auth story + one scale story.

- [ ] Pick **one Tier 4** item (recommend 4.3 owner switcher for demo, or 4.1 JWT if time)
- [ ] Pick **one Tier 5** item (recommend 5.1 DO rate limit or 5.6 deep health)

---

## Known gaps (summary)

Full triage: [checklists/03-known-gaps.md](./checklists/03-known-gaps.md).

| Category         | Examples                                                                                 |
| ---------------- | ---------------------------------------------------------------------------------------- |
| **UI vs spec**   | No session ID in UI; no photos in seed; no create-session form                           |
| **Docs vs code** | Virtualization, srcset, Media Capabilities, media preconnect claimed but not fully built |
| **Auth**         | `demo-key-a` hardcoded in SPA - explain as take-home stand-in                            |
| **Deploy**       | Missing `build:web` in root deploy; `VITE_API_BASE` must be set at build                 |
| **CI**           | e2e in CI may need `DATABASE_URL` secret                                                 |
| **DX**           | README quick start still mentions `cp` / `psql` instead of `npm run setup`               |

---

## Implementation order (when we begin)

1. Tier 1.4 + 1.5 - deploy pipeline fixes (staging actually works)
2. Tier 1.1 + 1.2 - session ID + photos (spec demo)
3. Tier 1.6 - align README or implement srcset
4. Tier 1.3 - create session form (if time)
5. Sprint B items as capacity allows

---

## Related documents

| Doc                                                                    | Role                    |
| ---------------------------------------------------------------------- | ----------------------- |
| [HOMEWORK-SPEC.md](./HOMEWORK-SPEC.md)                                 | Original brief          |
| [checklists/01-homework-rubric.md](./checklists/01-homework-rubric.md) | Rubric tick-list        |
| [checklists/04-enhancements.md](./checklists/04-enhancements.md)       | Checkbox backlog        |
| [SUBMISSION.md](../SUBMISSION.md)                                      | One-page submit summary |

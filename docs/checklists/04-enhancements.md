# 04 - Enhancements backlog

Prioritised ideas to refine the site **after** core homework criteria and staging deploy are green. Grouped for interview “extend it” questions.

Legend: **Impact** (interviewer signal) · **Effort** (S/M/L)

---

## Tier 1 - High impact, homework-aligned (do first)

|     | Enhancement                                     | Impact                     | Effort | Notes                   |
| --- | ----------------------------------------------- | -------------------------- | ------ | ----------------------- |
| [x] | Show session ID + copy button                   | Closes spec gap            | S      | `SessionId` component   |
| [x] | Seed player photos                              | Demo polish                | S      | ui-avatars in seed      |
| [x] | Create session form                             | Shows POST end-to-end      | M      | `/sessions/new`         |
| [x] | `VITE_API_BASE` per env in deploy               | Staging/prod actually work | S      | `scripts/build-web.mjs` |
| [x] | `build:web` in `deploy:staging` / `deploy:prod` | Fixes empty/stale Pages    | S      | In deploy run-steps     |
| [x] | Soften or implement README media claims         | Interview trust            | S–M    | srcset + README aligned |

---

## Tier 2 - UX & dashboard polish

|     | Enhancement                          | Impact                | Effort | Notes                            |
| --- | ------------------------------------ | --------------------- | ------ | -------------------------------- |
| [x] | Session picker / tabs                | Multi-active venues   | M      | `SessionPicker` on Overview      |
| [x] | “End session” → `status: completed`  | Complete lifecycle    | S      | PATCH + WS broadcast             |
| [x] | Score history timeline               | Richer detail view    | M      | `ScoreTimeline` on SessionDetail |
| [x] | History pagination / infinite scroll | Scale UX              | M      | `useInfiniteQuery` + nextCursor  |
| [x] | History list virtualization          | Matches README        | M      | `@tanstack/react-virtual`        |
| [x] | Empty / error states with actions    | UX                    | S      | `QueryFeedback` components       |
| [x] | Loading skeletons                    | Perceived performance | S      | `ui/skeleton.tsx`                |
| [x] | Dark mode toggle                     | Polish                | M      | `useTheme` + light palette       |

---

## Tier 3 - Media (role-specific signal)

|     | Enhancement                             | Impact                | Effort | Notes                                 |
| --- | --------------------------------------- | --------------------- | ------ | ------------------------------------- |
| [x] | Upload video/photo in UI                | R2 + signed URLs demo | M      | `SessionMediaSection` + CreateSession |
| [x] | Responsive images (`srcset`)            | Performance story     | S      | `PosterThumb` + `media-src.ts`        |
| [x] | Run offline transcode on seed clip      | HLS + poster in R2    | M      | `npm run media:transcode` + `--api`   |
| [x] | Preconnect to API/media in `index.html` | Minor perf            | S      | Vite `injectPreconnect` plugin        |
| [x] | Media Capabilities source pick          | Advanced video        | M      | `SessionVideo` component              |
| [x] | Upload progress + cancel                | UX                    | M      | XHR in `upload-media.ts`              |

---

## Tier 4 - Auth & multi-tenant (interview “extend it”)

|     | Enhancement                              | Impact          | Effort | Notes                                              |
| --- | ---------------------------------------- | --------------- | ------ | -------------------------------------------------- |
| [x] | JWT auth (Neon Auth / Clerk / CF Access) | Production path | L      | HS256 JWT + `/auth/token`; Neon upgrade in AUTH.md |
| [x] | RLS via `auth.user_id()`                 | Neon native     | L      | Documented + example SQL; GUC kept for take-home   |
| [x] | Owner switcher in dev                    | Demo RLS        | S      | `OwnerSwitcher` in header                          |
| [x] | API key management UI                    | Venue operators | L      | `/settings/keys` + `api_keys` table                |

---

## Tier 5 - Scale & reliability

|     | Enhancement                    | Impact                    | Effort | Notes                                |
| --- | ------------------------------ | ------------------------- | ------ | ------------------------------------ |
| [x] | DO-backed rate limiting        | Honest production limiter | M      | `RateLimiter` DO per IP              |
| [x] | KV cache for session list      | Hot read path             | M      | 15s TTL + version bump on POST/PATCH |
| [x] | Structured logging + trace IDs | Ops                       | M      | JSON logs + `X-Trace-Id` / cf-ray    |
| [x] | Hyperdrive + read replica note | Scale story               | L      | Documented in SCALE.md               |
| [x] | Queue + Container transcoding  | Full media pipeline       | L      | Pipeline design in MEDIA.md          |
| [x] | Health + readiness endpoints   | K8s-style                 | S      | `/health?deep=1` DB ping             |

---

## Tier 6 - Quality & DX

|     | Enhancement                   | Impact          | Effort | Notes                                            |
| --- | ----------------------------- | --------------- | ------ | ------------------------------------------------ |
| [x] | SPA component tests (RTL)     | Coverage        | M      | `Overview.test.tsx`, `History.test.tsx`          |
| [x] | Contract tests vs OpenAPI     | API drift guard | M      | `tests/contracts/openapi.contract.test.ts`       |
| [x] | Visual regression (`@visual`) | UI stability    | M      | `tests/e2e/visual.spec.ts`                       |
| [x] | `npm run deploy:staging:full` | One command     | S      | migrate → force-rls → rls check → seed → deploy  |
| [x] | Update README quick start     | Onboarding      | S      | Windows notes, `db:prepare`, deploy:staging:full |
| [x] | Wrangler 4 upgrade            | Maintenance     | M      | wrangler ^4 in apps/api + apps/web               |

---

## Tier 7 - Nice extras (time permitting)

|     | Enhancement                    | Notes                                          |
| --- | ------------------------------ | ---------------------------------------------- |
| [x] | PWA / offline read-only cache  | Workbox + React Query persist + offline banner |
| [x] | Export session PDF/scorecard   | Print-ready scorecard on SessionDetail         |
| [x] | i18n (EN first)                | i18next + en.json; guides/tooltips deferred    |
| [x] | Analytics (privacy-preserving) | Plausible / CF Web Analytics via VITE_*        |
| [x] | OpenAPI Swagger UI at `/docs`  | Redoc + export:openapi → public/openapi.json   |

---

## Tier 8 - Submission polish (operator UX)

|     | Enhancement                            | Notes                                                 |
| --- | -------------------------------------- | ----------------------------------------------------- |
| [x] | Post-session completion panel          | `SessionCompletePanel` - history + export             |
| [x] | History `?status=completed` filter     | API + UI toggle include active                        |
| [x] | Share board deep link                  | `/?session=` + `ShareSessionButton`                   |
| [x] | Keyboard scoring shortcuts             | `useScoreKeyboard` + help overlay                     |
| [x] | Undo last visit (append-only)          | `score-undo.ts` - inverse delta PATCH                 |
| [x] | History title search                   | Client-side filter on virtualised list                |
| [x] | Live + final analytics charts          | SVG line/pie/bar in `AnalyticsCharts`                 |
| [x] | Timeline → video proportional seek     | `SessionVideo` ref + clickable `ScoreTimeline`        |
| [x] | i18n sweep (overview/history/UI)       | `en.json` keys for operator-facing copy               |
| [x] | History filter panel                   | Status, format, video, players, dates, sort + search  |
| [x] | History session cards (tags/gradients) | `HistorySessionCard.tsx` - game-format accents        |
| [x] | Scorecard preview modal                | `ScorecardPreviewModal` - portal, no clipped overlay  |
| [x] | Session detail back navigation         | `navigate(-1)` with `/history` fallback               |
| [x] | Venue switch transition                | Overlay + cache reset + owner-scoped query keys       |
| [x] | Analytics race chart fix               | `seriesLinePath` - aligned ghost/animated paths       |
| [x] | Rich analytics seed                    | 85 scripted interleaved score events in `seed.ts`     |
| [x] | Local JWT / venue switch dev vars      | `setup:dev-vars:sync`, API-key fallback in `auth.tsx` |

---

## Suggested sprint plan

**Sprint A (submit-ready, ~1 day)**  
Tier 1 all · Tier 2 “End session” + session ID · Complete [02-pre-submission.md](./02-pre-submission.md)

**Sprint B (interview polish, ~1 day)**  
Tier 2 picker + score timeline · Tier 3 seed photos + srcset · Rehearse [INTERVIEW.md](../INTERVIEW.md)

**Sprint C (if they ask to extend live)**  
Pick one from Tier 4 + one from Tier 5 - JWT auth and DO rate limit are strong answers.

---

Back to [checklists README](./README.md)

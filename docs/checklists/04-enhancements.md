# 04 — Enhancements backlog

Prioritised ideas to refine the site **after** core homework criteria and staging deploy are green. Grouped for interview “extend it” questions.

Legend: **Impact** (interviewer signal) · **Effort** (S/M/L)

---

## Tier 1 — High impact, homework-aligned (do first)

|     | Enhancement                                     | Impact                     | Effort | Notes                   |
| --- | ----------------------------------------------- | -------------------------- | ------ | ----------------------- |
| [x] | Show session ID + copy button                   | Closes spec gap            | S      | `SessionId` component   |
| [x] | Seed player photos                              | Demo polish                | S      | ui-avatars in seed      |
| [x] | Create session form                             | Shows POST end-to-end      | M      | `/sessions/new`         |
| [x] | `VITE_API_BASE` per env in deploy               | Staging/prod actually work | S      | `scripts/build-web.mjs` |
| [x] | `build:web` in `deploy:staging` / `deploy:prod` | Fixes empty/stale Pages    | S      | In deploy run-steps     |
| [x] | Soften or implement README media claims         | Interview trust            | S–M    | srcset + README aligned |

---

## Tier 2 — UX & dashboard polish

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

## Tier 3 — Media (role-specific signal)

|     | Enhancement                             | Impact                | Effort | Notes                                 |
| --- | --------------------------------------- | --------------------- | ------ | ------------------------------------- |
| [x] | Upload video/photo in UI                | R2 + signed URLs demo | M      | `SessionMediaSection` + CreateSession |
| [x] | Responsive images (`srcset`)            | Performance story     | S      | `PosterThumb` + `media-src.ts`        |
| [x] | Run offline transcode on seed clip      | HLS + poster in R2    | M      | `npm run media:transcode` + `--api`   |
| [x] | Preconnect to API/media in `index.html` | Minor perf            | S      | Vite `injectPreconnect` plugin        |
| [x] | Media Capabilities source pick          | Advanced video        | M      | `SessionVideo` component              |
| [x] | Upload progress + cancel                | UX                    | M      | XHR in `upload-media.ts`              |

---

## Tier 4 — Auth & multi-tenant (interview “extend it”)

|     | Enhancement                              | Impact          | Effort | Notes                                              |
| --- | ---------------------------------------- | --------------- | ------ | -------------------------------------------------- |
| [x] | JWT auth (Neon Auth / Clerk / CF Access) | Production path | L      | HS256 JWT + `/auth/token`; Neon upgrade in AUTH.md |
| [x] | RLS via `auth.user_id()`                 | Neon native     | L      | Documented + example SQL; GUC kept for take-home   |
| [x] | Owner switcher in dev                    | Demo RLS        | S      | `OwnerSwitcher` in header                          |
| [x] | API key management UI                    | Venue operators | L      | `/settings/keys` + `api_keys` table                |

---

## Tier 5 — Scale & reliability

|     | Enhancement                    | Impact                    | Effort | Notes                                |
| --- | ------------------------------ | ------------------------- | ------ | ------------------------------------ |
| [x] | DO-backed rate limiting        | Honest production limiter | M      | `RateLimiter` DO per IP              |
| [x] | KV cache for session list      | Hot read path             | M      | 15s TTL + version bump on POST/PATCH |
| [x] | Structured logging + trace IDs | Ops                       | M      | JSON logs + `X-Trace-Id` / cf-ray    |
| [x] | Hyperdrive + read replica note | Scale story               | L      | Documented in SCALE.md               |
| [x] | Queue + Container transcoding  | Full media pipeline       | L      | Pipeline design in MEDIA.md          |
| [x] | Health + readiness endpoints   | K8s-style                 | S      | `/health?deep=1` DB ping             |

---

## Tier 6 — Quality & DX

|     | Enhancement                   | Impact          | Effort | Notes                                               |
| --- | ----------------------------- | --------------- | ------ | --------------------------------------------------- |
| [ ] | SPA component tests (RTL)     | Coverage        | M      | Overview score bump, History nav                    |
| [ ] | Contract tests vs OpenAPI     | API drift guard | M      | `tests/contracts` stub                              |
| [ ] | Visual regression (`@visual`) | UI stability    | M      | Playwright screenshots                              |
| [ ] | `npm run deploy:staging:full` | One command     | S      | setup → build → migrate → force-rls → seed → deploy |
| [ ] | Update README quick start     | Onboarding      | S      | `setup`, `db:prepare`, Windows notes                |
| [ ] | Wrangler 4 upgrade            | Maintenance     | M      | DevDeps bump + test deploy                          |

---

## Tier 7 — Nice extras (time permitting)

|     | Enhancement                    | Notes                        |
| --- | ------------------------------ | ---------------------------- |
| [ ] | PWA / offline read-only cache  | Service worker for history   |
| [ ] | Export session PDF/scorecard   | Hospitality venue feature    |
| [ ] | i18n (EN first)                | 501 global footprint         |
| [ ] | Analytics (privacy-preserving) | Plausible / CF Web Analytics |
| [ ] | OpenAPI Swagger UI at `/docs`  | Static Redoc on Pages        |

---

## Suggested sprint plan

**Sprint A (submit-ready, ~1 day)**  
Tier 1 all · Tier 2 “End session” + session ID · Complete [02-pre-submission.md](./02-pre-submission.md)

**Sprint B (interview polish, ~1 day)**  
Tier 2 picker + score timeline · Tier 3 seed photos + srcset · Rehearse [INTERVIEW.md](../INTERVIEW.md)

**Sprint C (if they ask to extend live)**  
Pick one from Tier 4 + one from Tier 5 — JWT auth and DO rate limit are strong answers.

---

Back to [checklists README](./README.md)

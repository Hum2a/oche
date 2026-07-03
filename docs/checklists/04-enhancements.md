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

|     | Enhancement                          | Impact                | Effort | Notes                              |
| --- | ------------------------------------ | --------------------- | ------ | ---------------------------------- |
| [ ] | Session picker / tabs                | Multi-active venues   | M      | When several `active` sessions     |
| [ ] | “End session” → `status: completed`  | Complete lifecycle    | S      | PATCH + WS broadcast               |
| [ ] | Score history timeline               | Richer detail view    | M      | Use `scoreEvents` on SessionDetail |
| [ ] | History pagination / infinite scroll | Scale UX              | M      | Wire `nextCursor` from API         |
| [ ] | History list virtualization          | Matches README        | M      | `@tanstack/react-virtual`          |
| [ ] | Empty / error states with actions    | UX                    | S      | “Create session”, retry API        |
| [ ] | Loading skeletons                    | Perceived performance | S      | Replace “Loading…” text            |
| [ ] | Dark mode toggle                     | Polish                | M      | CSS variables already themed       |

---

## Tier 3 — Media (role-specific signal)

|     | Enhancement                             | Impact                | Effort | Notes                                    |
| --- | --------------------------------------- | --------------------- | ------ | ---------------------------------------- |
| [ ] | Upload video/photo in UI                | R2 + signed URLs demo | M      | POST `/media/upload` + attach to session |
| [ ] | Responsive images (`srcset`)            | Performance story     | S      | PlayerAvatar + history posters           |
| [ ] | Run offline transcode on seed clip      | HLS + poster in R2    | M      | `scripts/transcode-local.mjs`            |
| [ ] | Preconnect to API/media in `index.html` | Minor perf            | S      | Env-specific at build                    |
| [ ] | Media Capabilities source pick          | Advanced video        | M      | `navigator.mediaCapabilities`            |
| [ ] | Upload progress + cancel                | UX                    | M      | XHR/fetch stream to `/media/upload`      |

---

## Tier 4 — Auth & multi-tenant (interview “extend it”)

|     | Enhancement                              | Impact          | Effort | Notes                             |
| --- | ---------------------------------------- | --------------- | ------ | --------------------------------- |
| [ ] | JWT auth (Neon Auth / Clerk / CF Access) | Production path | L      | Replace `x-oche-owner`            |
| [ ] | RLS via `auth.user_id()`                 | Neon native     | L      | Drop GUC; see [RLS.md](../RLS.md) |
| [ ] | Owner switcher in dev                    | Demo RLS        | S      | Toggle demo-key-a / demo-key-b    |
| [ ] | API key management UI                    | Venue operators | L      | Store hashed keys in DB           |

---

## Tier 5 — Scale & reliability

|     | Enhancement                    | Impact                    | Effort | Notes                             |
| --- | ------------------------------ | ------------------------- | ------ | --------------------------------- |
| [ ] | DO-backed rate limiting        | Honest production limiter | M      | Replace in-memory bucket          |
| [ ] | KV cache for session list      | Hot read path             | M      | Short TTL + invalidation on PATCH |
| [ ] | Structured logging + trace IDs | Ops                       | M      | `console.log` → JSON + cf-ray     |
| [ ] | Hyperdrive + read replica note | Scale story               | L      | Neon replica + routing            |
| [ ] | Queue + Container transcoding  | Full media pipeline       | L      | Paid tier; design in MEDIA.md     |
| [ ] | Health + readiness endpoints   | K8s-style                 | S      | DB ping on `/health?deep=1`       |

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

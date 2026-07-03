# 01 — Homework rubric checklist

Source: _Interview Homework Test - Cloud Developer.txt_ + _Cloud Developer.docx_ (501 Entertainment role).

Legend: `[x]` = implemented in repo (verify manually before interview). `[ ]` = not done or needs verification.

---

## A. React Game Session Dashboard

### A1. Session overview (live screen)

|     | Item                         | Where / how to verify                                                                                           |
| --- | ---------------------------- | --------------------------------------------------------------------------------------------------------------- |
| [x] | React SPA                    | `apps/web` — Vite + React 19                                                                                    |
| [x] | **Session ID visible** in UI | `SessionId` on Overview + SessionDetail — truncated UUID + copy button                                          |
| [x] | Players: names + scores      | `apps/web/src/routes/Overview.tsx`                                                                              |
| [x] | **Player photo** shown       | Seed sets `photoUrl` via ui-avatars; `PlayerAvatar` renders with srcset                                         |
| [x] | Status (active / completed)  | Badge on Overview; detail on SessionDetail                                                                      |
| [x] | Clean, responsive UI         | Tailwind, `max-w-5xl`, mobile nav — resize browser                                                              |
| [x] | Update player scores         | +/- buttons → `PATCH /sessions/:id` + optimistic UI                                                             |
| [x] | Real-time updates            | WebSocket via Durable Object + **5s polling fallback** when disconnected                                        |

### A2. Match history

|     | Item                        | Where / how to verify                                                                       |
| --- | --------------------------- | ------------------------------------------------------------------------------------------- |
| [x] | List of previous sessions   | `apps/web/src/routes/History.tsx`                                                           |
| [x] | Click session → load detail | Route `/history/:id` → `SessionDetail.tsx`                                                  |
| [x] | Plays video of game         | `<video>` with MP4 (+ optional HLS source); seed uses Big Buck Bunny for completed sessions |

---

## B. REST API

|     | Method  | Path                                 | Status      | Notes                             |
| --- | ------- | ------------------------------------ | ----------- | --------------------------------- |
| [x] | GET     | `/sessions`                          | Implemented | Paginated; owner-scoped via RLS   |
| [x] | GET     | `/sessions/:id`                      | Implemented | Session + players + score events  |
| [x] | POST    | `/sessions`                          | Implemented | Zod strict body                   |
| [x] | PATCH   | `/sessions/:id`                      | Implemented | Scores + status; broadcasts to DO |
| [x] | (extra) | `WS /sessions/:id/live`              | Implemented | Not required but strong signal    |
| [x] | (extra) | `POST /media/upload`, `GET /media/*` | Implemented | R2 + signed URLs                  |
| [x] | (extra) | `GET /openapi.json`                  | Implemented | OpenAPI 3.1                       |

**Verify:** `curl -H "x-oche-owner: demo-key-a" http://localhost:8787/sessions`

---

## C. Database

|     | Item                                    | Where / how to verify                      |
| --- | --------------------------------------- | ------------------------------------------ |
| [x] | Relational database                     | Neon Postgres                              |
| [x] | Schema: sessions, players, score_events | `packages/db/src/schema.ts`                |
| [x] | Migrations                              | `packages/db/migrations/`                  |
| [x] | Seed data                               | `npm run db:seed`                          |
| [x] | (extra) RLS on every table              | `npm run db:rls:check`, `npm run test:rls` |

---

## D. README (graded written sections)

All sections exist in [README.md](../../README.md). Confirm you can **talk through** each in the interview.

|     | Section                           | Doc                                          | Depth                                                                 |
| --- | --------------------------------- | -------------------------------------------- | --------------------------------------------------------------------- |
| [x] | Frontend performance optimisation | README + [PERFORMANCE.md](../PERFORMANCE.md) | Some claims aspirational — see [03-known-gaps.md](./03-known-gaps.md) |
| [x] | Efficient images & video          | README + [MEDIA.md](../MEDIA.md)             | R2 + byte-range implemented; AVIF/srcset/HLS pipeline partial         |
| [x] | What you'd do at scale            | README + PERFORMANCE                         |                                                                       |
| [x] | Security concerns                 | README + [SECURITY.md](../../SECURITY.md)    |                                                                       |
| [x] | Production mitigations            | README + SECURITY + [RLS.md](../RLS.md)      |                                                                       |

---

## E. Job-spec signals (501 Cloud Developer role)

Not explicit homework bullets but interviewers may probe these.

|     | Signal                            | Evidence in Oche                                                              |
| --- | --------------------------------- | ----------------------------------------------------------------------------- |
| [x] | React mastery                     | React 19, TanStack Query, Router, lazy routes                                 |
| [x] | REST APIs                         | Hono, Zod, OpenAPI                                                            |
| [x] | SQL / relational DB               | Postgres, Drizzle, migrations                                                 |
| [x] | Git / version control             | Repo structure, CI workflows                                                  |
| [x] | Cloud infrastructure              | Cloudflare Workers, Pages, R2, Hyperdrive, Neon                               |
| [ ] | **Media formats / transcoding**   | Policy + R2 serve; offline FFmpeg script — **no automated pipeline deployed** |
| [x] | Security-minded                   | RLS, validation, signed media URLs, CSP, CORS                                 |
| [x] | Staging + production isolation    | `wrangler.toml` envs, separate Neon branches                                  |
| [ ] | **Deployed & publicly demo-able** | URLs in README — **verify staging/prod actually load after deploy**           |

---

## F. Optional UI not in spec (nice-to-have)

|     | Item                                         | Status                                 |
| --- | -------------------------------------------- | -------------------------------------- |
| [ ] | Create session form (POST from UI)           | `/sessions/new`                        | Done |
| [ ] | Session picker (choose which active session) | Always picks first active session      |
| [ ] | Mark session completed from UI               | PATCH supports status; no button in UI |

---

## Completion summary

| Area            | Done         | Verify             | Gap                    |
| --------------- | ------------ | ------------------ | ---------------------- |
| Dashboard core  | 7/8          | Session ID, photos |                        |
| Match history   | 3/3          |                    |                        |
| API             | 4/4 required |                    | + extras               |
| Database        | ✓            |                    |                        |
| README sections | ✓            | Talk track         | Some media/perf claims |
| Deploy / demo   |              | URLs               | See checklist 02       |

**Next:** [02-pre-submission.md](./02-pre-submission.md)

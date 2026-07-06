# 02 - Pre-submission verification

Run this checklist before sharing the repo or doing the live walkthrough. Tick when **you** have verified on a real environment, not just “tests pass locally once”.

---

## 1. Local developer setup

|     | Step               | Command / action                                                       |
| --- | ------------------ | ---------------------------------------------------------------------- |
| [x] | Clone + install    | `npm run setup`                                                        |
| [x] | `.env` filled      | `DATABASE_URL` (+ staging/prod URLs if deploying)                      |
| [x] | `.dev.vars` synced | `npm run setup:dev-vars:sync`                                          |
| [x] | DB ready           | `npm run db:prepare`                                                   |
| [x] | Doctor clean       | `npm run doctor` - no missing hyperdrive **placeholders** if deploying |
| [x] | App runs           | `npm run dev` → web `:5173`, API `:8787`                               |
| [x] | Health             | `curl http://localhost:8787/health` → `{ "ok": true }`                 |

---

## 2. Local functional demo (homework script)

|     | Step                      | Expected                                            |
| --- | ------------------------- | --------------------------------------------------- |
| [x] | Open `/`                  | Live session loads with players and scores          |
| [x] | Increase a score          | UI updates; survives page reload                    |
| [x] | Second browser tab        | Score change appears in both tabs (WebSocket)       |
| [x] | Open `/history`           | Session list with dates / player counts             |
| [x] | History filters + search  | Refine by status/format; tagged cards visible       |
| [x] | Click a completed session | Detail page + video element plays (or loads poster) |
| [x] | Export scorecard          | Preview modal opens; print dialog works             |
| [x] | Venue A ↔ B switch        | Overlay transition; no error on stale session ID    |
| [x] | API auth                  | Request without `x-oche-owner` → 401                |

---

## 3. Automated quality gates

|     | Step       | Command               |
| --- | ---------- | --------------------- |
| [ ] | Full check | `npm run check`       |
| [ ] | RLS proof  | `npm run test:rls`    |
| [ ] | E2E        | `npm run test:e2e`    |
| [ ] | Rules sync | `npm run rules:check` |

---

## 4. Cloudflare one-time infrastructure

|     | Resource             | Staging                                   | Production                  | Notes                                                        |
| --- | -------------------- | ----------------------------------------- | --------------------------- | ------------------------------------------------------------ |
| [ ] | Neon branch + URL    |                                           |                             | In `.env` as `DATABASE_URL_STAGING` / `_PROD`                |
| [ ] | Hyperdrive config    | UUID in `wrangler.toml`                   | UUID in `wrangler.toml`     | `npx wrangler hyperdrive list`                               |
| [ ] | R2 bucket            | `oche-media-r2-staging` (or name in toml) | `oche-media-r2-prod`        | `npx wrangler r2 bucket list`                                |
| [ ] | Worker custom domain | `oche-api-staging.humza-butt.space`       | `oche-api.humza-butt.space` |                                                              |
| [ ] | Pages project        | `oche-staging`                            | `oche`                      |                                                              |
| [ ] | Pages custom domain  | `oche-staging.humza-butt.space`           | `oche.humza-butt.space`     | `npm run pages:domains`                                      |
| [ ] | DNS CNAMEs           | 4 records                                 |                             | See [ENVIRONMENTS.md](../ENVIRONMENTS.md)                    |
| [ ] | Wrangler / Pages secrets | `MEDIA_SIGNING_SECRET`, `OCHE_JWT_SECRET` | same                        | `npm run cf:sync` (from `.env`)                              |
| [ ] | GitHub secrets       | `CLOUDFLARE_*`, `DATABASE_URL_*`          |                             | For CI deploy workflows                                      |

---

## 5. Deploy staging

|     | Step                    | Command / action                                                                       |
| --- | ----------------------- | -------------------------------------------------------------------------------------- |
| [ ] | Build SPA with API URL  | `npm run build:web:staging` (sets `VITE_API_BASE` automatically) |
| [ ] | Migrate staging DB      | `npm run db:migrate:staging`                                     |
| [ ] | Force RLS on staging    | `npm run db:force-rls:staging`                                   |
| [ ] | Seed staging (optional) | `npm run db:seed:staging`                                        |
| [ ] | Deploy                  | `npm run deploy:staging:full` **or** CI on `master` push         |
| [ ] | API health              | `curl https://oche-api-staging.humza-butt.space/health`                                |
| [ ] | SPA loads               | Open `https://oche-staging.humza-butt.space` (not `*.pages.dev`)                       |
| [ ] | URL smoke               | `npm run verify:urls:staging`                                                          |
| [ ] | SPA talks to API        | No CORS errors in DevTools; sessions load                                              |
| [ ] | Score edit on staging   | Same as local demo                                                                     |

`deploy:web:staging` and `deploy:web:prod` run `build:web:*` before wrangler upload. Root `deploy:staging` / `deploy:prod` include build in their step chain.

---

## 6. Deploy production (when ready)

|     | Step                    | Command / action                                  |
| --- | ----------------------- | ------------------------------------------------- |
| [ ] | Build with prod API URL | `npm run build:web:prod`                          |
| [ ] | Migrate prod            | `npm run db:migrate:prod`                         |
| [ ] | Force RLS prod          | `npm run db:force-rls:prod`                       |
| [ ] | Seed prod (optional)    | `npm run db:seed:prod`                            |
| [ ] | Release tag             | `npm run release:initial` (first) or `release:patch` |
| [ ] | Deploy                  | Tag push triggers CI, or `npm run deploy:prod:full` |
| [ ] | Smoke test prod URLs    | Same as staging                                   |

---

## 7. CI / GitHub

|     | Workflow                | Trigger     | Verified               |
| --- | ----------------------- | ----------- | ---------------------- |
| [ ] | `ci.yml`                | push `master` | Green on latest commit |
| [ ] | `deploy-staging.yml`    | push `master` | Successful deploy      |
| [ ] | `deploy-production.yml` | tag `v*`    | Optional until release |

**CI gaps to check:** `ci.yml` runs `test:e2e` - ensure `DATABASE_URL` (or skip e2e in CI until secrets configured).

---

## 8. Submission artefacts

|     | Item                      | Location                                                        |
| --- | ------------------------- | --------------------------------------------------------------- |
| [ ] | Repo URL in SUBMISSION.md | [SUBMISSION.md](../../SUBMISSION.md) - primary hand-in doc      |
| [ ] | Live + staging URLs work  | README + SUBMISSION - smoke-test before sharing                 |
| [ ] | Interview tour rehearsed  | [INTERVIEW.md](../INTERVIEW.md) - 90 s demo + README talk track |
| [ ] | Decision trade-offs ready | Private notes in `INTERVIEW-PREP.local.md` (gitignored)         |

---

## 9. Interview walkthrough rehearsal (~90 seconds)

|     | Beat                                     | Done |
| --- | ---------------------------------------- | ---- |
| [ ] | Live dashboard + score edit + second tab |      |
| [ ] | History filters → session → video + seek |      |
| [ ] | Venue switch (A/B) + analytics charts    |      |
| [ ] | Show RLS schema + `withPrincipal()`      |      |
| [ ] | Run `npm run db:rls:check` or `test:rls` |      |
| [ ] | Mention staging vs prod isolation        |      |

---

**Next:** Fix or document items in [03-known-gaps.md](./03-known-gaps.md), then pick from [04-enhancements.md](./04-enhancements.md).

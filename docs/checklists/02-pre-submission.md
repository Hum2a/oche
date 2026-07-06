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
| [x] | Full check | `npm run check`       |
| [x] | RLS proof  | `npm run test:rls`    |
| [x] | E2E        | `npm run test:e2e`    |
| [x] | Rules sync | `npm run rules:check` |

---

## 4. Cloudflare one-time infrastructure

|     | Resource                 | Staging                                   | Production                  | Notes                                         |
| --- | ------------------------ | ----------------------------------------- | --------------------------- | --------------------------------------------- |
| [x] | Neon branch + URL        |                                           |                             | In `.env` as `DATABASE_URL_STAGING` / `_PROD` |
| [x] | Hyperdrive config        | UUID in `wrangler.toml`                   | UUID in `wrangler.toml`     | `npx wrangler hyperdrive list`                |
| [x] | R2 bucket                | `oche-media-r2-staging` (or name in toml) | `oche-media-r2-prod`        | `npx wrangler r2 bucket list`                 |
| [x] | Worker custom domain     | `oche-api-staging.humza-butt.space`       | `oche-api.humza-butt.space` |                                               |
| [x] | Pages project            | `oche-staging`                            | `oche`                      |                                               |
| [x] | Pages custom domain      | `oche-staging.humza-butt.space`           | `oche.humza-butt.space`     | `npm run pages:domains`                       |
| [x] | DNS CNAMEs               | 4 records                                 |                             | See [ENVIRONMENTS.md](../ENVIRONMENTS.md)     |
| [x] | Wrangler / Pages secrets | `MEDIA_SIGNING_SECRET`, `OCHE_JWT_SECRET` | same                        | `npm run cf:sync` (from `.env`)               |
| [x] | GitHub secrets           | `CLOUDFLARE_*`, `DATABASE_URL_*`          |                             | For CI deploy workflows                       |

---

## 5. Deploy staging

|     | Step                    | Command / action                                                 |
| --- | ----------------------- | ---------------------------------------------------------------- |
| [x] | Build SPA with API URL  | `npm run build:web:staging` (sets `VITE_API_BASE` automatically) |
| [x] | Migrate staging DB      | `npm run db:migrate:staging`                                     |
| [x] | Force RLS on staging    | `npm run db:force-rls:staging`                                   |
| [x] | Seed staging (optional) | `npm run db:seed:staging`                                        |
| [x] | Deploy                  | `npm run deploy:staging:full` **or** CI on `master` push         |
| [x] | API health              | `curl https://oche-api-staging.humza-butt.space/health`          |
| [x] | SPA loads               | Open `https://oche-staging.humza-butt.space` (not `*.pages.dev`) |
| [x] | URL smoke               | `npm run verify:urls:staging`                                    |
| [x] | SPA talks to API        | No CORS errors in DevTools; sessions load                        |
| [x] | Score edit on staging   | Same as local demo                                               |

`deploy:web:staging` and `deploy:web:prod` run `build:web:*` before wrangler upload. Root `deploy:staging` / `deploy:prod` include build in their step chain.

---

## 6. Deploy production (when ready)

|     | Step                    | Command / action                                     |
| --- | ----------------------- | ---------------------------------------------------- |
| [x] | Build with prod API URL | `npm run build:web:prod`                             |
| [x] | Migrate prod            | `npm run db:migrate:prod`                            |
| [x] | Force RLS prod          | `npm run db:force-rls:prod`                          |
| [x] | Seed prod (optional)    | `npm run db:seed:prod`                               |
| [x] | Release tag             | `npm run release:initial` (first) or `release:patch` |
| [x] | Deploy                  | Tag push triggers CI, or `npm run deploy:prod:full`  |
| [x] | Smoke test prod URLs    | Same as staging                                      |

---

## 7. CI / GitHub

|     | Workflow                | Trigger       | Verified               |
| --- | ----------------------- | ------------- | ---------------------- |
| [x] | `ci.yml`                | push `master` | Green on latest commit |
| [x] | `deploy-staging.yml`    | push `master` | Successful deploy      |
| [x] | `deploy-production.yml` | tag `v*`      | Optional until release |

**CI gaps to check:** `ci.yml` runs `test:e2e` - ensure `DATABASE_URL` (or skip e2e in CI until secrets configured).

---

## 8. Submission artefacts

|     | Item                      | Location                                                        |
| --- | ------------------------- | --------------------------------------------------------------- |
| [x] | Repo URL in SUBMISSION.md | [SUBMISSION.md](../../SUBMISSION.md) - primary hand-in doc      |
| [x] | Live + staging URLs work  | README + SUBMISSION - smoke-test before sharing                 |
| [x] | Interview tour rehearsed  | [INTERVIEW.md](../INTERVIEW.md) - 90 s demo + README talk track |
| [x] | Decision trade-offs ready | Private notes in `INTERVIEW-PREP.local.md` (gitignored)         |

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

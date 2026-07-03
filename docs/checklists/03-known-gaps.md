# 03 — Known gaps, issues & oversights

Triage list: **Fix** before submit · **Explain** honestly in interview · **Defer** post-submission.

Priority: 🔴 fix/explain before demo · 🟡 should fix if time · 🟢 defer / enhancement

---

## UI vs homework spec

| Pri | Issue                       | Detail                                        | Action                                                                                               |
| --- | --------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| ✅  | ~~Session ID not shown~~    | Fixed: `SessionId` on Overview + SessionDetail | —                                                                                                    |
| ✅  | ~~Player photos empty~~     | Fixed: ui-avatars URLs in seed                 | Re-run `npm run db:seed` if DB predates change                                                       |
| ✅  | ~~No “create session” UI~~  | Fixed: `/sessions/new` form                    | —                                                                                                    |
| 🟡  | No session picker           | Overview always uses first active session     | **Fix:** dropdown if multiple actives                                                                |
| 🟡  | Can’t mark completed in UI  | PATCH supports `status`                       | **Fix:** “End session” button                                                                        |

---

## README / docs vs implementation

Claims in README, PERFORMANCE, MEDIA that are **design or partial** — don’t overstate in interview.

| Pri | Claim                              | Reality                                        | Action                                                                                |
| --- | ---------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------- |
| 🔴  | History list “virtualization”      | Not implemented (`History.tsx` maps all rows)  | **Fix** with `@tanstack/react-virtual` · **Or edit** README to say “planned at scale” |
| ✅  | ~~Photos: srcset~~                 | Fixed: `media-src.ts` + `PlayerAvatar` srcset  | —                                                                                     |
| 🟡  | `preconnect` to media origin       | Only Google Fonts in `index.html`              | **Fix:** preconnect to API/R2 domain in prod build                                    |
| 🟡  | Media Capabilities API for video   | `SessionDetail` uses static `<source>`         | **Fix** or **edit** MEDIA.md                                                          |
| 🟡  | HLS renditions                     | Schema + `<source>` support; seed has MP4 only | **Explain:** offline `transcode-local.mjs` path                                       |
| 🟢  | Queue + Container transcoding      | Documented as paid-tier design                 | OK as “at scale”                                                                      |

---

## Auth & security

| Pri | Issue                         | Detail                                      | Action                                                                           |
| --- | ----------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------- |
| 🔴  | Demo API key hardcoded in SPA | `apps/web/src/lib/api.ts` → `demo-key-a`    | **Explain:** take-home stand-in · **Prod:** JWT + env-specific key not in bundle |
| 🟡  | Generated keys local only     | `npm run keys:generate` → `.oche-keys.json` | OK for dev; document in interview                                                |
| 🟡  | WS auth via `?key=` query     | Browsers can’t set WS headers               | **Explain:** production uses cookie/session or subprotocol                       |
| 🟢  | Rate limit in-memory          | Resets per isolate                          | Documented in scale section                                                      |

---

## Deploy & ops

| Pri | Issue                                 | Detail                                                                 | Action                                                       |
| --- | ------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| 🔴  | `deploy:staging` skips `build:web`    | Root script deploys `dist/` as-is                                      | **Fix:** add `build:web` to deploy steps · CI already builds |
| 🔴  | `VITE_API_BASE` not in deploy scripts | Prod build may default to `localhost:8787`                             | **Fix:** pass env in deploy workflow + local deploy docs     |
| 🟡  | `db:force-rls` not in deploy pipeline | Migrations only                                                        | **Fix:** add to deploy-staging/prod workflows once per env   |
| 🟡  | `db:seed:staging` not automatic       | Empty staging until seeded                                             | Run manually or add to deploy                                |
| 🟡  | R2 bucket names vs docs               | Docs say `oche-media-staging`; account may use `oche-media-r2-staging` | **Done** in wrangler.toml — align ENVIRONMENTS.md            |
| 🟡  | Wrangler v3 vs v4 warning             | Outdated CLI                                                           | Optional upgrade                                             |
| 🟢  | `deploy:all` runs prod after staging  | Dangerous if unintended                                                | Document; use with care                                      |

---

## Testing & CI

| Pri | Issue                             | Detail                                                  | Action                                              |
| --- | --------------------------------- | ------------------------------------------------------- | --------------------------------------------------- |
| 🟡  | CI e2e needs live DB              | `ci.yml` runs `test:e2e` without obvious `DATABASE_URL` | Add GitHub secret or job service · or split e2e job |
| 🟡  | `test:rls` not in default `check` | Requires `DATABASE_URL`                                 | OK; run before submit                               |
| 🟢  | SPA unit tests minimal            | Most coverage on API/shared                             | Acceptable for take-home                            |

---

## Quick start / DX docs drift

| Pri | Issue                               | Action                                    |
| --- | ----------------------------------- | ----------------------------------------- |
| 🟡  | README still says `cp .env.example` | Point to `npm run setup`                  |
| 🟡  | README uses `psql` for force RLS    | Point to `npm run db:force-rls`           |
| 🟡  | README uses `&&` chains             | Point to `npm run db:prepare` for Windows |

---

## Suggested fix order (before interview)

1. 🔴 Deploy staging with correct `VITE_API_BASE` + smoke test live URL
2. 🟡 Align README virtualization claim — implement **or** soften wording (srcset done)
3. 🟡 Re-seed DB (`npm run db:seed`) if player photos still show initials
4. 🟡 Rehearse [INTERVIEW.md](../INTERVIEW.md) including auth/RLS honesty

---

**Next:** [04-enhancements.md](./04-enhancements.md)

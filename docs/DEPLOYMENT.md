# Deployment

## One-time setup

1. **Neon**: create the project (`main` branch) and a `staging` branch. Copy both connection strings.
2. **Hyperdrive**: create one config per branch → note the ids → set them in `apps/api/wrangler.toml`.
3. **R2**: create `oche-media` and `oche-media-staging`.
4. **Pages**: create two projects (`oche`, `oche-staging`); build command `npm ci && npm run build:web:prod` (or `build:web:staging`), output `apps/web/dist`, root `/`. Set **production branch** to `master` on both. Alternatively deploy via CI/wrangler only (`npm run deploy:web:prod`) and leave Pages build command empty.
5. **Custom domains** (one-time, or idempotent via script):
   - Production app: `oche.humza-butt.space` on project `oche`
   - Staging app: `oche-staging.humza-butt.space` on project `oche-staging`
   - Run locally: `npm run pages:domains` (needs `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` in `.env`)
6. **DNS**: add the four CNAMEs (see ENVIRONMENTS.md). With the zone on Cloudflare, attaching the custom domain in Pages usually creates the record automatically.
7. **Secrets** (GitHub → repo settings): `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DATABASE_URL_STAGING`, `DATABASE_URL_PROD`. Worker/Pages runtime secrets from local files: `npm run cf:sync` (reads `.env` + `apps/api/.dev.vars`, uploads via Wrangler + Pages API). Plain Worker vars (`APP_ORIGIN`) stay in `wrangler.toml`.
8. **Migrations**: `npm run db:migrate:staging` and `:prod`, then apply `zzzz_force_rls.sql` to each branch.

After deploy, CI runs `npm run verify:urls` to confirm the app loads at the custom domains (not only `*.pages.dev`).

## Flow

- Push to **`master`** → `ci.yml` (full verify) + `deploy-staging.yml` (migrate, force RLS, deploy staging Worker/Pages). Manual re-run via **Actions → Deploy staging → Run workflow**.
- Tag **`v*`** on `master` → `deploy-production.yml` (gated by GitHub **production** environment) migrates prod + deploys prod. First release: `npm run release:initial`. See [RELEASE.md](RELEASE.md).
- Rollback: see RUNBOOK.md.

## CI secrets (optional but recommended)

| Secret                                      | Used by                                            |
| ------------------------------------------- | -------------------------------------------------- |
| `DATABASE_URL`                              | E2E tests in `ci.yml` (Neon branch with seed data) |
| `MEDIA_SIGNING_SECRET`, `OCHE_JWT_SECRET`   | E2E API auth                                       |
| `DATABASE_URL_STAGING`, `DATABASE_URL_PROD` | Deploy workflows                                   |
| `CLOUDFLARE_*`                              | Cloudflare deploy                                  |

See [CONTRIBUTING.md](../CONTRIBUTING.md) and [.github/SUPPORT.md](../.github/SUPPORT.md).

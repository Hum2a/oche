# Deployment

## One-time setup

1. **Neon**: create the project (`main` branch) and a `staging` branch. Copy both connection strings.
2. **Hyperdrive**: create one config per branch → note the ids → set them in `apps/api/wrangler.toml`.
3. **R2**: create `oche-media` and `oche-media-staging`.
4. **Pages**: create two projects (`oche`, `oche-staging`); build command `npm run build -w apps/web`, output `apps/web/dist`.
5. **DNS**: add the four CNAMEs (see ENVIRONMENTS.md) and register each as a custom domain.
6. **Secrets** (GitHub → repo settings): `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DATABASE_URL_STAGING`, `DATABASE_URL_PROD`. Worker runtime secrets via `wrangler secret put`.
7. **Migrations**: `npm run db:migrate:staging` and `:prod`, then apply `zzzz_force_rls.sql` to each branch.

## Flow

- Push to `develop` → `deploy-staging.yml` migrates staging + deploys staging Worker/Pages.
- Tag `v*` on `main` → `deploy-production.yml` (gated by an environment reviewer) migrates prod + deploys prod.
- Rollback: see RUNBOOK.md.

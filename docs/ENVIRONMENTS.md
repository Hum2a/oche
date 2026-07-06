# Environments

Two long-lived environments, fully isolated.

|             | Staging                              | Production                      |
| ----------- | ------------------------------------ | ------------------------------- |
| Git trigger | push to `main` (+ manual)            | push tag `v*`                   |
| Neon        | `staging` branch                     | `main` branch                   |
| Worker      | `oche-api-staging` (`[env.staging]`) | `oche-api` (`[env.production]`) |
| Hyperdrive  | → staging Neon                       | → prod Neon                     |
| R2          | `oche-media-staging`                 | `oche-media`                    |
| App         | `oche-staging.humza-butt.space`      | `oche.humza-butt.space`         |
| API         | `oche-api-staging.humza-butt.space`  | `oche-api.humza-butt.space`     |

## DNS (CNAME on the humza-butt.space Cloudflare zone)

All hostnames are **single-level** subdomains of the apex, so the free Universal SSL `*.humza-butt.space` certificate covers them (deeper nesting like `api.oche.…` would need paid Advanced Certificate Manager).

```
oche-staging       CNAME  <oche-staging>.pages.dev   (from Pages API - not always the project name)
oche               CNAME  <oche>.pages.dev           (e.g. oche-13y.pages.dev)
oche-api-staging   CNAME  oche-api-staging.<acct-subdomain>.workers.dev  (often Workers-managed)
oche-api           CNAME  oche-api.<acct-subdomain>.workers.dev
```

`npm run dns:setup` reads the live Pages/Workers targets from the Cloudflare API. Worker hostnames may show as **Workers-managed DNS** (no manual CNAME needed).

Add each as a **custom domain** in its Pages/Workers project. One command does DNS + Pages:

```bash
npm run deploy:domains   # needs CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN in .env
npm run verify:urls
```

In the Pages dashboard, enable **Redirect `*.pages.dev` to custom domain** so reviewers always land on the humza-butt.space hostnames.

## Rules

Never reference one environment's bindings/secrets from another. Migrations run per env via the matching `DATABASE_URL*`. Staging data is disposable and never sourced from production.

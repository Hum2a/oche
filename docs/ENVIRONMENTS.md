# Environments

Two long-lived environments, fully isolated.

|             | Staging                              | Production                      |
| ----------- | ------------------------------------ | ------------------------------- |
| Git trigger | push to `develop`                    | push tag `v*`                   |
| Neon        | `staging` branch                     | `main` branch                   |
| Worker      | `oche-api-staging` (`[env.staging]`) | `oche-api` (`[env.production]`) |
| Hyperdrive  | → staging Neon                       | → prod Neon                     |
| R2          | `oche-media-staging`                 | `oche-media`                    |
| App         | `oche-staging.humza-butt.space`      | `oche.humza-butt.space`         |
| API         | `oche-api-staging.humza-butt.space`  | `oche-api.humza-butt.space`     |

## DNS (CNAME on the humza-butt.space Cloudflare zone)

All hostnames are **single-level** subdomains of the apex, so the free Universal SSL `*.humza-butt.space` certificate covers them (deeper nesting like `api.oche.…` would need paid Advanced Certificate Manager).

```
oche               CNAME  oche.pages.dev
oche-api           CNAME  oche-api.<acct>.workers.dev
oche-staging       CNAME  oche-staging.pages.dev
oche-api-staging   CNAME  oche-api-staging.<acct>.workers.dev
```

Add each as a **custom domain** in its Pages/Workers project so Cloudflare issues the edge cert.

## Rules

Never reference one environment's bindings/secrets from another. Migrations run per env via the matching `DATABASE_URL*`. Staging data is disposable and never sourced from production.

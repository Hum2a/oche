# Security

## Threat model (summary)

Multi-tenant data (per-owner sessions), personal data (player names + photos), public media, and a write API. Primary risks: cross-tenant data exposure, injection, media abuse, and secret leakage.

## Controls

- **Authorisation backstop — RLS.** Every table is RLS-enabled and FORCE'd; the Worker uses a `NOBYPASSRLS` role; policies key on `app.current_owner`. Even an unscoped query cannot cross owners. `score_events` is append-only. Details + the JWT upgrade in [docs/RLS.md](docs/RLS.md).
- **Input validation.** Zod `.strict()` on all bodies; unknown keys rejected.
- **Injection.** Parameterised Drizzle queries; the GUC is set via `set_config(…, true)` (parameterised), never string-concatenated.
- **Transport & headers.** HTTPS only; `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and a strict CSP. CORS allowlisted per env.
- **Media.** Signed, short-lived URLs for private assets; strict mime + size validation on upload; immutable keys.
- **PII / GDPR.** Data minimisation, retention limits, and an erasure path for player photos/names. Staging never imports production data.
- **Secrets.** Wrangler secrets per environment; nothing sensitive in the repo; least-privilege Cloudflare API tokens in CI.

## Production additions

Real authentication + RBAC (then RLS via JWT `auth.user_id()`), WAF/bot management, secret rotation, audit logging, monitoring/alerting, automated dependency scanning, and database backups/PITR.

## Reporting

This is an interview project; in production, security contact + disclosure policy would live here.

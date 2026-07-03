# Runbook

## Deploy

- Staging: merge to **`main`** (auto) or **Actions → Deploy staging**. Production: tag `v*` on `main`, approve the environment gate.

## Rollback

- **App/API:** `wrangler rollback` (Worker) / redeploy the previous Pages deployment from the dashboard.
- **DB:** migrations are forward-only; for a bad migration, ship a corrective migration. Neon PITR/branch restore for data incidents.

## Common issues

- _Empty results / permission denied_ → RLS principal not set; confirm `withPrincipal()` wraps the query and `app.current_owner` is a valid uuid.
- _WebSocket won't connect_ → client falls back to polling; check the DO binding + that the class is SQLite-backed.
- _CORS error_ → request origin not in `APP_ORIGIN` for that env.

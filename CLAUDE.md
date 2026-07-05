# AGENTS.md - operating manual

**Project:** Oche, a Game Session Dashboard (501 Cloud Developer take-home).
**Stack:** Vite+React SPA · Hono Worker API · Neon Postgres (RLS) via Hyperdrive · SQLite Durable Object websockets · R2 media · staging + production on Cloudflare.

## How to run

```
npm install
cp .env.example .env           # fill Neon URLs (main + staging branches)
npm run db:migrate && npm run db:seed
npm run dev                    # web (5173) + api (8787)
npm run check                  # typecheck + lint + format + unit + size
```

## Definition of done for a change

typecheck + lint pass · unit tests added/updated · `db:rls:check` green if schema touched · docs updated · works locally.

## Non-negotiables

- Every DB call goes through `withPrincipal()` (RLS isolation).
- Tables stay RLS-enabled + FORCE'd; `score_events` is append-only.
- staging/prod isolation; never mix secrets.
- Rules live in `.cursor/rules` (single source of truth); run `npm run rules:sync` after edits.

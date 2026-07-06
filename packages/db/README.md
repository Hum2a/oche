# @oche/db

Drizzle schema, **Row-Level Security** policies, migrations and seed for Oche.

## Neon branches (one per environment)

- `main` (production) and a `staging` branch. Branching is free; data is isolated.
- Migrations target whichever `DATABASE_URL*` is set (see root scripts).

## RLS model

Every table has policies for the `oche_app` role; access is allowed only where the row's
owner matches the transaction GUC `app.current_owner`. Tables are `FORCE`d so the table
owner is also subject to RLS. The Worker sets the GUC per request via `withPrincipal()`.
`score_events` has no UPDATE/DELETE policy → score history is append-only.

Run order:

```
npm run db:generate        # schema + policies → SQL
npm run db:migrate         # apply drizzle migrations
psql "$DATABASE_URL" -f packages/db/migrations/zzzz_force_rls.sql   # FORCE + grants
npm run db:seed            # demo owners (A,B) for isolation tests
npm run db:seed:staging    # same seed against Neon staging branch
npm run db:seed:prod       # same seed against Neon production branch
npm run db:rls:check       # asserts RLS enabled+forced everywhere
```

Production upgrade: swap the GUC for JWT auth (Neon `authenticatedRole` + `authUid`). See `../../docs/RLS.md`.

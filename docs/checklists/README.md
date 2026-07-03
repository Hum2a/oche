# Oche — submission checklists

Systematic checklists for the **501 Cloud Developer** homework and interview prep. Work through them in order before submitting or walking through the solution in an interview.

| # | Document | Purpose |
|---|----------|---------|
| 1 | [01-homework-rubric.md](./01-homework-rubric.md) | Every requirement from the technical task + job-spec signals |
| 2 | [02-pre-submission.md](./02-pre-submission.md) | Manual verification: local, staging, production, CI, demo script |
| 3 | [03-known-gaps.md](./03-known-gaps.md) | Issues, oversights, and README claims vs reality — fix or be ready to explain |
| 4 | [04-enhancements.md](./04-enhancements.md) | Post-submission polish and “extend it” ideas ranked by impact |

## How to use

1. Open **01-homework-rubric** — confirm each graded item is implemented (tick when verified, not just “we think it’s done”).
2. Run **02-pre-submission** end-to-end on your machine and on staging URLs.
3. Triage **03-known-gaps** — fix high-priority items or add honest notes to [SUBMISSION.md](../../SUBMISSION.md) / interview prep ([INTERVIEW.md](../INTERVIEW.md)).
4. Pick items from **04-enhancements** only after core + staging deploy are green.

## Quick commands

```bash
npm run setup              # first-time env files
npm run db:prepare         # migrate + force-rls + seed (local)
npm run check              # typecheck, lint, unit tests, bundle budget
npm run test:e2e           # Playwright (needs DB + dev servers)
npm run test:rls           # RLS isolation (needs DATABASE_URL)
npm run doctor             # env + hyperdrive placeholder check
npm run build:web          # required before Pages deploy
npm run deploy:staging     # migrate staging + API + Pages
```

## Related docs

- [SUBMISSION.md](../../SUBMISSION.md) — one-page submission summary
- [INTERVIEW.md](../INTERVIEW.md) — 90-second tour + likely extension questions
- [README.md](../../README.md) — graded README sections (performance, media, scale, security)

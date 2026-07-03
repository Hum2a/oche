# Oche — submission checklists

Systematic checklists for the **501 Cloud Developer** homework and interview prep.

**Master plan:** [../ROADMAP.md](../ROADMAP.md) (status snapshot, all 7 tiers, sprint plan)  
**Original spec:** [../HOMEWORK-SPEC.md](../HOMEWORK-SPEC.md)  
**Docs hub:** [../README.md](../README.md)

Work through in order before submitting or walking through the solution in an interview.

| #   | Document                                         | Purpose                                                          |
| --- | ------------------------------------------------ | ---------------------------------------------------------------- |
| 1   | [01-homework-rubric.md](./01-homework-rubric.md) | Every requirement from the technical task + job-spec signals     |
| 2   | [02-pre-submission.md](./02-pre-submission.md)   | Manual verification: local, staging, production, CI, demo script |
| 3   | [03-known-gaps.md](./03-known-gaps.md)           | Issues, oversights, README vs reality — fix or explain           |
| 4   | [04-enhancements.md](./04-enhancements.md)       | Post-submission polish — checkbox backlog (Tiers 1–7)            |

## How to use

1. Read [ROADMAP.md](../ROADMAP.md) for the big picture and sprint plan.
2. Open **01-homework-rubric** — tick when verified (not just “implemented in code”).
3. Run **02-pre-submission** on your machine and staging URLs.
4. Triage **03-known-gaps** — fix 🔴 or note for [INTERVIEW.md](../INTERVIEW.md).
5. Implement from **04-enhancements** / ROADMAP Tier 1 when ready to code.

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

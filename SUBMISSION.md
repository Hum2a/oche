# Submission — Oche (Cloud Developer take-home)

**What it is:** a React Game Session Dashboard with a Hono REST API and Neon Postgres, on Cloudflare, with live scores, match history + video, staging + production, and RLS-hardened data.

**Live:** https://oche.humza-butt.space · **Staging:** https://oche-staging.humza-butt.space
**Repo:** (this repository) · **API:** https://oche-api.humza-butt.space

## Brief coverage

- React dashboard: session overview (id, players + scores, photo, status), editable scores, real-time updates, responsive. ✓
- Match history: list → click loads a session → plays its video. ✓
- API: `GET /sessions`, `GET /sessions/:id`, `POST /sessions`, `PATCH /sessions/:id`. ✓
- Database: Neon Postgres, migrations, seed. ✓

## README answers (graded)

Frontend performance · efficient image/video handling · what changes at scale · security concerns · production mitigations — all in [README.md](README.md), with depth in `docs/`.

## Notable extras

RLS on every table (proven by `npm run test:rls`) · SQLite Durable Object websockets · two isolated environments on a custom domain · full docs hub + ADRs + diagrams.

## Systematic checklists

Work through before submit / interview:

- [docs/checklists/README.md](docs/checklists/README.md) — index
- [01-homework-rubric.md](docs/checklists/01-homework-rubric.md) — spec coverage
- [02-pre-submission.md](docs/checklists/02-pre-submission.md) — manual verification
- [03-known-gaps.md](docs/checklists/03-known-gaps.md) — fix or explain
- [04-enhancements.md](docs/checklists/04-enhancements.md) — post-submit backlog

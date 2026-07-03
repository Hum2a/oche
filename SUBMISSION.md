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

RLS on every table (proven by `npm run test:rls`) · SQLite Durable Object websockets · two isolated environments on a custom domain · R2 media upload from the UI (progress + cancel) · offline FFmpeg transcode script · Media Capabilities video source pick · session picker + end-session lifecycle · virtualised history · full docs hub + ADRs + diagrams.

## Systematic checklists & roadmap

**Start:** [docs/README.md](docs/README.md) · [docs/ROADMAP.md](docs/ROADMAP.md) · [docs/HOMEWORK-SPEC.md](docs/HOMEWORK-SPEC.md)

| Doc                                                                            | Purpose                                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| [docs/ROADMAP.md](docs/ROADMAP.md)                                             | Status snapshot, Tiers 1–7, sprint plan, implementation order |
| [docs/HOMEWORK-SPEC.md](docs/HOMEWORK-SPEC.md)                                 | Original 501 brief + spec mapping                             |
| [docs/checklists/01-homework-rubric.md](docs/checklists/01-homework-rubric.md) | Rubric tick-list                                              |
| [docs/checklists/02-pre-submission.md](docs/checklists/02-pre-submission.md)   | Pre-submit verification                                       |
| [docs/checklists/03-known-gaps.md](docs/checklists/03-known-gaps.md)           | Gaps to fix or explain                                        |
| [docs/checklists/04-enhancements.md](docs/checklists/04-enhancements.md)       | Enhancement checkboxes                                        |

# Oche documentation hub

Central index for the **501 Cloud Developer** take-home. Start here before implementing or submitting.

## Before you begin (read in order)

| Step | Document                                                               | Purpose                                                          |
| ---- | ---------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1    | [HOMEWORK-SPEC.md](./HOMEWORK-SPEC.md)                                 | Original company brief + technical task requirements             |
| 2    | [ROADMAP.md](./ROADMAP.md)                                             | Current status, gaps summary, all enhancement tiers, sprint plan |
| 3    | [checklists/01-homework-rubric.md](./checklists/01-homework-rubric.md) | Tick off each rubric item                                        |
| 4    | [checklists/02-pre-submission.md](./checklists/02-pre-submission.md)   | Manual verification + deploy                                     |
| 5    | [checklists/03-known-gaps.md](./checklists/03-known-gaps.md)           | Fix or explain before interview                                  |
| 6    | [checklists/04-enhancements.md](./checklists/04-enhancements.md)       | Full enhancement backlog (checkboxes)                            |

**Submission one-pager:** [SUBMISSION.md](../SUBMISSION.md) - **start here for reviewers**  
**Interview walkthrough:** [INTERVIEW.md](./INTERVIEW.md) - 90 s demo + graded README talk track

---

## Architecture & design

| Doc                                      | Topic                                |
| ---------------------------------------- | ------------------------------------ |
| [ARCHITECTURE.md](../ARCHITECTURE.md)    | System overview                      |
| [SECURITY.md](../SECURITY.md)            | Threat model + controls              |
| [RLS.md](./RLS.md)                       | Row-level security                   |
| [PERFORMANCE.md](./PERFORMANCE.md)       | Frontend + backend perf notes        |
| [MEDIA.md](./MEDIA.md)                   | Images, video, R2, transcoding       |
| [GAME-GUIDES.md](./GAME-GUIDES.md)       | How-to-play copy for each game mode  |
| [FIELD-TOOLTIPS.md](./FIELD-TOOLTIPS.md) | Form field tooltip copy              |
| [AUTH.md](./AUTH.md)                     | JWT, API keys, RLS upgrade path      |
| [SCALE.md](./SCALE.md)                   | Rate limits, KV cache, observability |
| [ENVIRONMENTS.md](./ENVIRONMENTS.md)     | Staging vs production                |
| [DEPLOYMENT.md](./DEPLOYMENT.md)         | One-time Cloudflare setup            |
| [RELEASE.md](./RELEASE.md)               | Semver tags, changelog, npm commands |
| [GITHUB.md](./GITHUB.md)                 | Actions, Dependabot, repo hygiene    |
| [RUNBOOK.md](./RUNBOOK.md)               | Ops troubleshooting                  |

## ADRs (`docs/adr/`)

Architecture decision records - SPA vs SSR, Neon/Hyperdrive, Durable Objects, RLS, envs, styling, media, testing.

## Diagrams (`docs/diagrams/`)

Architecture, data model, request/RLS flow, WebSocket flow, CI/CD.

## Build kit

[docs/PROMPTS.md](./PROMPTS.md) - phased Cursor build prompts (reference only).

## Agent rules

`.cursor/rules/` - project conventions (mirrored via `npm run rules:sync`).

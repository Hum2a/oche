# Contributing to Oche

Thank you for your interest in this project. Oche is a **501 Cloud Developer take-home** - contributions are welcome for learning and portfolio polish, but there is no formal release cadence.

## Before you start

1. Read [README.md](README.md) and run the [quick start](README.md#quick-start).
2. Skim [ARCHITECTURE.md](ARCHITECTURE.md) and [docs/RLS.md](docs/RLS.md) - every DB call must go through `withPrincipal()`.
3. Check [docs/ROADMAP.md](docs/ROADMAP.md) so you know what is in scope.

## Development workflow

```bash
npm run setup
# fill .env, then:
npm run setup:dev-vars:sync
npm run db:prepare
npm run dev
npm run check          # required before PR
```

### Definition of done

| Change touches   | Also run                                       |
| ---------------- | ---------------------------------------------- |
| Any code         | `npm run check`                                |
| DB schema / RLS  | `npm run db:rls:check`                         |
| `.cursor/rules`  | `npm run rules:sync`                           |
| OpenAPI surface  | `npm run export:openapi`                       |
| E2E-sensitive UI | `npm run test:e2e` (needs Neon `DATABASE_URL`) |

## Branching & CI

| Branch    | Purpose                                                    |
| --------- | ---------------------------------------------------------- |
| `main`    | Default branch - **full CI**, staging deploy, release prep |
| Tags `v*` | Production deploy (manual approval via GitHub Environment) |

**Cost note:** Heavy workflows (CI, CodeQL, staging deploy) run on **`main` only**, not on every feature branch. Open PRs to `main` get a lightweight **dependency review** only.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(web): add session export button
fix(api): reject invalid session UUID with 404
docs: update staging deploy trigger
chore(deps): bump wrangler
```

## Pull requests

1. Fork / branch from `main`.
2. Keep PRs **small and reviewable** (one story per PR).
3. Fill out the [PR template](.github/PULL_REQUEST_TEMPLATE.md).
4. Ensure CI is green on `main` after merge (or run `npm run check` locally).

## Code standards

- **TypeScript** strict - no `any` without justification.
- **Zod `.strict()`** on all API inputs.
- **No secrets** in git - use `.env` / Wrangler secrets (see [.env.example](.env.example)).
- **Tests** - add or update unit tests for behaviour you change; see [.cursor/rules/80-testing.mdc](.cursor/rules/80-testing.mdc).
- **Accessibility** - form fields use `TextField` / `FileField` with tooltips; see [docs/FIELD-TOOLTIPS.md](docs/FIELD-TOOLTIPS.md).

Agent-facing rules live in [`.cursor/rules/`](.cursor/rules/), the single source of truth. `npm run rules:sync` mirrors them to `.claude/rules/` and `.agents/rules/`. The mirrors are committed. After editing a rule, run `npm run rules:sync` and commit the mirrors in the same change. CI's **Agent rules in sync** step (`npm run rules:check`) fails if a mirror is missing or differs from its source.

## Reporting issues

- **Bugs:** [bug report template](.github/ISSUE_TEMPLATE/bug_report.yml)
- **Features:** [feature request template](.github/ISSUE_TEMPLATE/feature_request.yml)
- **Security:** [SECURITY.md](SECURITY.md) - private advisory, not a public issue

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).

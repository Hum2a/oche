# GitHub automation

Workflows are tuned for a solo take-home: **heavy jobs run on `master` only** to save Actions minutes and deploy churn. PRs to `master` still get a lightweight dependency review.

## Workflows

| Workflow                                                            | Trigger                | Purpose                                                                                          |
| ------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------ |
| [ci.yml](../.github/workflows/ci.yml)                               | Push `master`, manual  | Full verify: rules, OpenAPI sync, typecheck, lint, format, coverage, contracts, build, size, e2e |
| [codeql.yml](../.github/workflows/codeql.yml)                       | Push `master`, manual  | GitHub CodeQL static analysis                                                                    |
| [dependency-review.yml](../.github/workflows/dependency-review.yml) | PR → `master`          | Flags risky dependency changes                                                                   |
| [deploy-staging.yml](../.github/workflows/deploy-staging.yml)       | Push `master`, manual  | Migrate + force RLS + deploy staging                                                             |
| [deploy-production.yml](../.github/workflows/deploy-production.yml) | Tag `v*`, manual       | Migrate + deploy production                                                                      |
| [release.yml](../.github/workflows/release.yml)                     | Push `master`          | Changesets version PRs                                                                           |

## Composite action

[`.github/actions/setup`](../.github/actions/setup/action.yml) - Node from `.nvmrc` + `npm ci` (shared by CI, CodeQL, deploys).

## Dependabot

[`.github/dependabot.yml`](../.github/dependabot.yml) - weekly npm + GitHub Actions update PRs (grouped labels `dependencies`).

## Repository hygiene

| File                                        | Role                              |
| ------------------------------------------- | --------------------------------- |
| [CONTRIBUTING.md](../CONTRIBUTING.md)       | Dev workflow + definition of done |
| [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) | Community standards               |
| [SECURITY.md](../SECURITY.md)               | Threat model + private reporting  |
| [.github/CODEOWNERS](../.github/CODEOWNERS) | Default reviewers                 |
| Issue / PR templates                        | Structured bugs, features, PRs    |

## Suggested GitHub settings (UI)

Enable in **Settings → General**:

- Default branch: `master`
- **Allow squash merging** (clean history)
- Delete head branches after merge

**Settings → Branches → Branch protection for `main`:**

- Require PR before merging (optional for solo)
- Require status checks: `Verify` (CI job name) when CI is green
- Require `dependency-review` on PRs if enabled

**Settings → Code security:**

- Enable **Dependabot alerts** and **Dependabot security updates**
- Enable **Code scanning** (CodeQL workflow)

**Environments:**

- `staging` - no required reviewers (auto deploy)
- `production` - **required reviewers** before tag deploy

## Secrets checklist

See [DEPLOYMENT.md](./DEPLOYMENT.md#ci-secrets-optional-but-recommended).

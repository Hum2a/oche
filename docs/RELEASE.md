# Releases

Oche uses **semver git tags** (`v*`) for production releases. Pushing a tag triggers [deploy-production.yml](../.github/workflows/deploy-production.yml).

## Prerequisites

- Clean working tree on `master` (commit or stash first).
- GitHub **production** environment approval configured for deploy workflow.
- `npm run check` green locally.

## Commands

| Command                               | Description                                                                            |
| ------------------------------------- | -------------------------------------------------------------------------------------- |
| `npm run release:initial`             | **First release** - tag current `package.json` version (e.g. `v1.0.0`) without bumping |
| `npm run release:current`             | Show latest tag, commit, and `package.json` version                                    |
| `npm run release:patch`               | Patch bump (`v1.0.0` → `v1.0.1`)                                                       |
| `npm run release:minor`               | Minor bump (`v1.0.0` → `v1.1.0`)                                                       |
| `npm run release:major`               | Major bump (`v1.0.0` → `v2.0.0`)                                                       |
| `npm run release:dry-run`             | Preview a patch release without writing or pushing                                     |
| `npm run release -- --set-tag v1.2.3` | Set an explicit tag                                                                    |
| `npm run release -- --name beta`      | Pre-release tag (`v1.0.1-beta`, skips CHANGELOG)                                       |
| `npm run release -- --no-push`        | Commit + tag locally only                                                              |
| `npm run release -- --force`          | Tag current commit even if it already has a tag                                        |
| `npm run version:sync`                | Sync version pins from root `package.json` only                                        |

On Windows, scripts run via Node (`scripts/release.mjs`) without shell-wrapping git (so `-m "Release v1.0.0"` tags correctly).

## What a release does

1. Fetches remote tags and computes the next semver (or uses `--set-tag`).
2. Bumps version in root + all workspace `package.json` files.
3. Updates `apps/api/src/openapi/spec.ts` and re-exports `apps/web/public/openapi.json`.
4. For stable releases (no `--name`): moves `[Unreleased]` in `CHANGELOG.md`, generates entries from conventional commits since the last tag, and updates compare links.
5. Commits version files, creates an annotated tag, and pushes (unless `--no-push`).
6. GitHub Actions runs production deploy on the new tag.

## Conventional commits

Changelog entries are grouped from git history since the previous tag:

| Prefix                          | Section  |
| ------------------------------- | -------- |
| `feat:`                         | Added    |
| `fix:`                          | Fixed    |
| `refactor:`, `perf:`, `update:` | Changed  |
| `security:`                     | Security |

Commits matching `chore: … version/changelog/bump` are skipped.

## Manual checklist

```bash
npm run check
npm run release:initial          # first tag only (v1.0.0)
npm run release:dry-run          # optional preview for patch/minor/major
npm run release:patch            # after v1.0.0 exists
# Approve production deploy in GitHub Actions if required
```

See also [DEPLOYMENT.md](DEPLOYMENT.md) and [RUNBOOK.md](RUNBOOK.md).

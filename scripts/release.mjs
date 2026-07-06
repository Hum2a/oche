#!/usr/bin/env node
/**
 * Oche release manager - semver git tags, monorepo version sync, CHANGELOG updates.
 * Pushing a v* tag triggers deploy-production.yml on GitHub Actions.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHANGELOG_FILE = join(repoRoot, 'CHANGELOG.md');

const VERSION_PIN_FILES = [
  'package.json',
  'apps/web/package.json',
  'apps/api/package.json',
  'packages/shared/package.json',
  'packages/db/package.json',
  'packages/config/package.json',
  'apps/api/src/openapi/spec.ts',
  'apps/web/public/openapi.json',
];

function run(cmd, args = [], { silent = false, allowFail = false } = {}) {
  const result = spawnSync(cmd, args, {
    cwd: repoRoot,
    encoding: 'utf8',
    // Never shell-wrap git/node — on Windows, `-m Release v1.0.0` splits into ref + message.
    shell: false,
    stdio: silent ? 'pipe' : 'inherit',
  });
  if (result.status !== 0 && !allowFail) {
    process.exit(result.status ?? 1);
  }
  return (result.stdout ?? '').trim();
}

function runQuiet(cmd, args = []) {
  return run(cmd, args, { silent: true, allowFail: true });
}

function showHelp() {
  console.log(`Usage: node scripts/release.mjs [OPTIONS]
Manage Oche release tags with semantic versioning.
Updates workspace package.json files, OpenAPI version, and CHANGELOG.md.

Options:
  --major           Increment major version (vX.0.0)
  --minor           Increment minor version (v0.X.0)
  --patch           Increment patch version (v0.0.X) (default when bumping)
  --name NAME       Append custom name to version (e.g., beta → v1.0.0-beta)
  --set-tag TAG     Set specific tag (vX.Y.Z or vX.Y.Z-NAME)
  --initial         Tag current package.json version (first release; no bump)
  --current         Show current release tag and version pins
  --force           Force tag creation even if commit is already tagged
  --no-push         Commit and tag locally without pushing to origin
  --dry-run         Show what would happen without writing or pushing
  --help            Show this help message

Examples:
  npm run release:current
  npm run release:patch
  npm run release:minor
  npm run release:major
  npm run release:initial
  npm run release -- --set-tag v1.2.3
  npm run release:dry-run

After a tag is pushed, GitHub Actions deploy-production.yml deploys to production.
`);
  process.exit(0);
}

function parseArgs(argv) {
  const opts = {
    increment: '',
    name: '',
    setTag: '',
    initial: false,
    showCurrent: false,
    force: false,
    noPush: false,
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case '--major':
      case '--minor':
      case '--patch':
        if (opts.increment && opts.increment !== 'set') {
          console.error('Error: Cannot combine --major, --minor, --patch, or --set-tag.');
          process.exit(1);
        }
        opts.increment = arg.slice(2);
        break;
      case '--name':
        opts.name = argv[++i] ?? '';
        break;
      case '--initial':
        opts.initial = true;
        break;
      case '--set-tag':
        opts.setTag = argv[++i] ?? '';
        if (!/^v[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9-]+)?$/.test(opts.setTag)) {
          console.error('Error: Tag must be vX.Y.Z or vX.Y.Z-NAME (e.g., v1.2.3-beta).');
          process.exit(1);
        }
        opts.increment = 'set';
        break;
      case '--current':
        opts.showCurrent = true;
        break;
      case '--force':
        opts.force = true;
        break;
      case '--no-push':
        opts.noPush = true;
        break;
      case '--dry-run':
        opts.dryRun = true;
        break;
      case '--help':
      case '-h':
        showHelp();
        break;
      default:
        console.error(`Error: Unknown option ${arg}`);
        showHelp();
    }
  }

  if (!opts.increment && !opts.showCurrent && !opts.initial) {
    console.error('Error: No version bump specified (--major, --minor, --patch, --set-tag, or --initial).\n');
    console.error('Use dedicated npm scripts (recommended):');
    console.error('  npm run release:initial   # first release: tag package.json version (e.g. v1.0.0)');
    console.error('  npm run release:patch');
    console.error('  npm run release:minor');
    console.error('  npm run release:major');
    console.error('\nOr pass flags after --:');
    console.error('  npm run release -- --minor');
    process.exit(1);
  }

  return opts;
}

function readRootVersion() {
  return JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')).version;
}

function getLatestTag() {
  let latest = runQuiet('git', ['tag', '-l', 'v*', '--sort=-v:refname']).split('\n')[0] ?? '';
  if (!latest) {
    const remote = runQuiet('git', ['ls-remote', '--tags', '--refs', '--sort=-v:refname', 'origin', 'v*']);
    latest = remote.split('\n')[0]?.split('/').pop() ?? '';
  }
  return latest;
}

function tagCommit(tag) {
  if (!tag) return '';
  let commit = runQuiet('git', ['rev-list', '-n', '1', tag]);
  if (!commit) {
    commit = runQuiet('git', ['ls-remote', 'origin', `refs/tags/${tag}`]).split('\t')[0] ?? '';
  }
  return commit;
}

function repoUrl() {
  const remote = runQuiet('git', ['remote', 'get-url', 'origin']);
  if (!remote) return 'https://github.com/humza-butt/oche';
  return remote
    .replace(/\.git$/, '')
    .replace(/^git@github.com:/, 'https://github.com/')
    .replace(/^https:\/\/github.com\//, 'https://github.com/');
}

function parseSemverFromTag(tag) {
  const clean = tag.replace(/^v/, '');
  const [major, minor, patchPart] = clean.split('.');
  const patch = patchPart?.split('-')[0] ?? '0';
  return { major: Number(major), minor: Number(minor), patch: Number(patch) };
}

function bumpTag(latestTag, increment) {
  const { major, minor, patch } = parseSemverFromTag(latestTag);
  switch (increment) {
    case 'major':
      return `v${major + 1}.0.0`;
    case 'minor':
      return `v${major}.${minor + 1}.0`;
    case 'patch':
    default:
      return `v${major}.${minor}.${patch + 1}`;
  }
}

function semverFromTag(tag) {
  const body = tag.replace(/^v/, '');
  const match = body.match(/^([0-9]+\.[0-9]+\.[0-9]+)(-.+)?$/);
  return match ? `${match[1]}${match[2] ?? ''}` : body;
}

function generateChangelogFromCommits(sinceTag) {
  const range = !sinceTag || sinceTag === 'v0.0.0' ? 'HEAD' : `${sinceTag}..HEAD`;
  const raw = runQuiet('git', ['log', range, '--pretty=format:%s', '--no-merges']);
  const commits = raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !/^chore:.*(version|changelog|bump)/i.test(line));

  const sections = {
    Added: [],
    Changed: [],
    Fixed: [],
    Security: [],
    Deprecated: [],
    Removed: [],
  };

  for (const commitMsg of commits) {
    const match = commitMsg.match(/^([a-z]+)(\([^)]+\))?\s*:\s*(.+)$/i);
    let type = 'other';
    let description = commitMsg;

    if (match) {
      type = match[1].toLowerCase();
      description = match[3].trim();
    }

    if (!description) continue;

    description = description.charAt(0).toUpperCase() + description.slice(1);
    if (!/[.!?]$/.test(description)) description += '.';

    const line = `- ${description}`;
    switch (type) {
      case 'feat':
      case 'feature':
        sections.Added.push(line);
        break;
      case 'fix':
      case 'bugfix':
        sections.Fixed.push(line);
        break;
      case 'security':
        sections.Security.push(line);
        break;
      case 'deprecate':
      case 'deprecated':
        sections.Deprecated.push(line);
        break;
      case 'remove':
      case 'removed':
        sections.Removed.push(line);
        break;
      case 'change':
      case 'changed':
      case 'update':
      case 'updated':
      case 'refactor':
      case 'perf':
      case 'performance':
      case 'style':
        sections.Changed.push(line);
        break;
      default:
        break;
    }
  }

  const blocks = [];
  for (const [heading, items] of Object.entries(sections)) {
    if (items.length) blocks.push(`### ${heading}\n\n${items.join('\n')}`);
  }

  if (!blocks.length) {
    return '### Changed\n\n- Various updates and improvements.';
  }
  return `${blocks.join('\n\n')}\n`;
}

function changelogHasVersion(versionNumber) {
  if (!existsSync(CHANGELOG_FILE)) return false;
  const text = readFileSync(CHANGELOG_FILE, 'utf8');
  return new RegExp(`^## \\[${versionNumber.replace(/\./g, '\\.')}\\]`, 'm').test(text);
}

function updateChangelogCompareLinks(newTag, previousTag) {
  if (!existsSync(CHANGELOG_FILE)) return;
  const url = repoUrl();
  let text = readFileSync(CHANGELOG_FILE, 'utf8');
  const unreleased = `[Unreleased]: ${url}/compare/${newTag}...HEAD`;
  const version = semverFromTag(newTag).replace(/-.*$/, '');
  const releaseLink = `[${version}]: ${url}/compare/${previousTag}...${newTag}`;

  if (/\[Unreleased\]:/.test(text)) {
    text = text.replace(/\[Unreleased\]:[^\n]*/, unreleased);
  } else {
    text += `\n${unreleased}\n`;
  }

  if (!new RegExp(`\\[${version.replace(/\./g, '\\.')}\\]:`).test(text)) {
    text += `\n${releaseLink}\n`;
  }

  writeFileSync(CHANGELOG_FILE, text);
}

function updateChangelog(newTag, latestTag, commitChanges) {
  if (!existsSync(CHANGELOG_FILE)) return false;

  const text = readFileSync(CHANGELOG_FILE, 'utf8');
  const versionNumber = semverFromTag(newTag).replace(/-.*$/, '');
  const releaseDate = new Date().toISOString().slice(0, 10);
  const header = `## [${versionNumber}] - ${releaseDate}`;
  const section = `${header}\n\n${commitChanges}\n`;

  const lines = text.split('\n');
  const out = [];
  let inUnreleased = false;
  let inserted = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (/^## \[Unreleased\]/.test(line)) {
      out.push(line);
      inUnreleased = true;
      continue;
    }

    if (/^## \[/.test(line)) {
      if (inUnreleased && !inserted) {
        out.push('');
        out.push(section.trimEnd());
        inserted = true;
      }
      inUnreleased = false;
      out.push(line);
      continue;
    }

    if (inUnreleased) continue;
    out.push(line);
  }

  if (inUnreleased && !inserted) {
    out.push('');
    out.push(section.trimEnd());
  }

  writeFileSync(CHANGELOG_FILE, `${out.join('\n').trimEnd()}\n`);
  updateChangelogCompareLinks(newTag, latestTag || 'v0.0.0');
  return true;
}

function syncVersionPins(versionSemver) {
  process.env.VERSION_SEMVER = versionSemver;
  run('node', ['scripts/sync-version-pins.mjs'], { silent: false });
}

function exportOpenApi() {
  run('node', ['scripts/export-openapi.mjs'], { silent: false });
}

function deleteExistingTag(tag) {
  const remote = runQuiet('git', ['ls-remote', 'origin', `refs/tags/${tag}`]);
  const local = runQuiet('git', ['tag', '-l', tag]);
  if (!remote && !local) return;

  console.log(`Tag ${tag} already exists - removing old tag`);
  if (remote) run('git', ['push', '--delete', 'origin', tag], { allowFail: true, silent: true });
  if (local) run('git', ['tag', '-d', tag], { allowFail: true, silent: true });
}

const opts = parseArgs(process.argv.slice(2));

console.log('Syncing with remote tags...');
run('git', ['fetch', '--tags', '--force'], { allowFail: true, silent: true });

const currentCommit = runQuiet('git', ['rev-parse', 'HEAD']);
let latestTag = getLatestTag();

if (opts.showCurrent) {
  if (!latestTag) {
    console.log('No releases found');
    console.log(`package.json version: ${readRootVersion()}`);
    process.exit(0);
  }
  const tagCommit = tagCommit(latestTag);
  console.log(`Latest release tag: ${latestTag}`);
  console.log(`Tag points to commit: ${tagCommit}`);
  console.log(`Current commit:       ${currentCommit}`);
  console.log(`package.json version: ${readRootVersion()}`);
  console.log(
    tagCommit === currentCommit ? 'Status: Current commit is tagged' : 'Status: Current commit is not tagged',
  );
  process.exit(0);
}

let newTag;
if (opts.initial) {
  newTag = `v${readRootVersion()}`;
  console.log(`Initial release tag from package.json: ${newTag}`);
} else if (opts.increment === 'set') {
  newTag = opts.setTag;
  console.log(`Setting tag directly to: ${newTag}`);
} else {
  if (!latestTag) {
    const pkgVersion = readRootVersion();
    latestTag = pkgVersion && pkgVersion !== '0.0.0' ? `v${pkgVersion}` : 'v0.0.0';
    console.log(`No git tags found. Baseline: ${latestTag}`);
    console.log(
      `Hint: for the first release at ${latestTag}, use "npm run release:initial" (not release:major).`,
    );
  } else {
    console.log(`Current release tag: ${latestTag}`);
  }
  newTag = bumpTag(latestTag, opts.increment);
  console.log(`Version bump: ${opts.increment} (${latestTag} → ${newTag})`);
  if (opts.name) {
    const sanitized = opts.name.replace(/[^a-zA-Z0-9-]/g, '-').replace(/\s+/g, '-');
    newTag = `${newTag}-${sanitized}`;
  }
}

const versionSemver = semverFromTag(newTag);
const versionNumber = versionSemver.replace(/-.*$/, '');
let updateChangelogFile = !opts.name && existsSync(CHANGELOG_FILE);
if (updateChangelogFile && (opts.initial || opts.increment === 'set') && changelogHasVersion(versionNumber)) {
  console.log(`CHANGELOG already documents v${versionNumber} - skipping changelog update`);
  updateChangelogFile = false;
}

if (opts.dryRun) {
  console.log('\nDry run - would release:');
  console.log(`  Tag:              ${newTag}`);
  console.log(`  Version pins:     ${versionSemver}`);
  console.log(`  Update CHANGELOG: ${updateChangelogFile ? 'yes' : 'no'}`);
  console.log(`  Push to origin:   ${opts.noPush ? 'no' : 'yes'}`);
  console.log('  Post-push:        deploy-production.yml (GitHub Actions)');
  process.exit(0);
}

deleteExistingTag(newTag);

if (latestTag) {
  const tagCommitHash = tagCommit(latestTag);
  if (tagCommitHash === currentCommit && !opts.force) {
    console.error(`Error: Current commit is already tagged as ${latestTag}`);
    console.error('Use --force to create a new tag on this commit');
    process.exit(1);
  }
}

console.log(`Updating version pins to ${versionSemver}...`);
syncVersionPins(versionSemver);
exportOpenApi();

let changelogUpdated = false;
if (updateChangelogFile) {
  console.log('Updating CHANGELOG.md...');
  const since = latestTag && latestTag !== 'v0.0.0' ? latestTag : '';
  console.log(`Generating changelog entries since ${since || 'beginning'}...`);
  const commitChanges = generateChangelogFromCommits(since);
  changelogUpdated = updateChangelog(newTag, latestTag, commitChanges);
}

const filesToStage = new Set(VERSION_PIN_FILES.filter((f) => existsSync(join(repoRoot, f))));
if (changelogUpdated) filesToStage.add('CHANGELOG.md');

for (const file of filesToStage) {
  run('git', ['add', file], { silent: true });
}

const hasStagedChanges = run('git', ['diff', '--cached', '--name-only'], { silent: true }).length > 0;

if (hasStagedChanges) {
  const commitMsg = changelogUpdated
    ? `chore: update CHANGELOG and bump version for ${newTag}`
    : `chore: bump version to ${versionSemver} (${newTag})`;
  console.log(`Committing version files for ${versionSemver}...`);
  run('git', ['commit', '-m', commitMsg], { silent: true });
  if (!opts.noPush) {
    run('git', ['push', 'origin', 'HEAD'], { allowFail: true, silent: true });
  }
} else {
  console.log('No file changes to commit (version files and CHANGELOG already match)');
}

console.log(`Creating tag: ${newTag}`);
run('git', ['tag', '-a', newTag, '-m', `Release ${newTag}`]);
if (!opts.noPush) {
  run('git', ['push', 'origin', newTag]);
}

const slug = runQuiet('git', ['remote', 'get-url', 'origin'])
  .replace(/\.git$/, '')
  .replace(/^git@github.com:/, '')
  .replace(/^https:\/\/github.com\//, '');

console.log(`Successfully created release tag: ${newTag}`);
console.log(`Tag URL: https://github.com/${slug}/releases/tag/${newTag}`);
if (!opts.noPush) {
  console.log('Production deploy will start via deploy-production.yml after the tag push.');
}

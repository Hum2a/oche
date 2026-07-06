#!/usr/bin/env node
/**
 * Merge the latest master into every local branch (except master itself).
 *
 *   npm run git:sync-branches
 *   npm run git:sync-branches -- --dry-run
 *   npm run git:sync-branches -- --push
 *   npm run git:sync-branches -- --stash
 *
 * Options:
 *   --base <branch>   Source branch (default: master)
 *   --dry-run         Print plan only
 *   --push            Push updated branches to origin after merging
 *   --stash           Auto-stash uncommitted changes, restore when done
 */
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);

const dryRun = args.includes('--dry-run');
const push = args.includes('--push');
const stash = args.includes('--stash');
const baseIdx = args.indexOf('--base');
const baseBranch = baseIdx >= 0 ? args[baseIdx + 1] : 'master';

if (baseIdx >= 0 && !baseBranch) {
  console.error('Usage: --base requires a branch name');
  process.exit(1);
}

/** @param {string[]} cmdArgs @param {import('node:child_process').SpawnSyncOptions} [opts] */
function git(cmdArgs, opts = {}) {
  const result = spawnSync('git', cmdArgs, {
    cwd: repoRoot,
    encoding: 'utf8',
    shell: false,
    ...opts,
  });
  const stdout = (result.stdout ?? '').trim();
  const stderr = (result.stderr ?? '').trim();
  return {
    ok: result.status === 0,
    stdout,
    stderr,
    status: result.status ?? 1,
  };
}

function fail(message) {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

function isCleanWorkingTree() {
  return git(['status', '--porcelain']).stdout === '';
}

function listLocalBranches() {
  const { ok, stdout } = git(['branch', '--format=%(refname:short)']);
  if (!ok) fail('Could not list local branches');
  return stdout
    .split('\n')
    .map((b) => b.trim())
    .filter(Boolean)
    .filter((b) => b !== baseBranch);
}

function checkout(branch) {
  const r = git(['checkout', branch]);
  if (!r.ok) fail(`Could not checkout ${branch}: ${r.stderr || r.stdout}`);
}

function restoreBranch(branch) {
  if (!branch) return;
  const r = git(['checkout', branch]);
  if (!r.ok) {
    console.error(`Warning: could not restore branch ${branch}: ${r.stderr || r.stdout}`);
  }
}

function main() {
  if (!git(['rev-parse', '--git-dir']).ok) {
    fail('Not a git repository');
  }

  const startBranch = git(['branch', '--show-current']).stdout;
  if (!startBranch) fail('Detached HEAD - checkout a branch first');

  if (!git(['show-ref', '--verify', '--quiet', `refs/heads/${baseBranch}`]).ok) {
    fail(`Base branch "${baseBranch}" does not exist locally`);
  }

  const targets = listLocalBranches();
  if (!targets.length) {
    console.log(`\nNo local branches to update (only "${baseBranch}" exists).\n`);
    return;
  }

  console.log(`\n→ Sync branches from ${baseBranch}${dryRun ? ' (dry-run)' : ''}\n`);
  console.log(`  start branch: ${startBranch}`);
  console.log(`  targets (${targets.length}): ${targets.join(', ')}`);
  if (push) console.log('  push: yes');
  if (stash) console.log('  stash: yes');
  console.log('');

  if (dryRun) {
    for (const branch of targets) {
      console.log(`  would merge origin/${baseBranch} → ${branch}`);
    }
    console.log('\nDry-run complete.\n');
    return;
  }

  let stashed = false;
  if (!isCleanWorkingTree()) {
    if (!stash) {
      fail('Working tree is dirty. Commit, stash, or re-run with --stash');
    }
    const s = git(['stash', 'push', '-u', '-m', 'sync-branches-from-master (auto)']);
    if (!s.ok) fail(`Could not stash changes: ${s.stderr || s.stdout}`);
    stashed = true;
    console.log('  stashed uncommitted changes\n');
  }

  const fetch = git(['fetch', 'origin', baseBranch]);
  if (!fetch.ok) fail(`git fetch origin ${baseBranch} failed: ${fetch.stderr || fetch.stdout}`);

  /** @type {string[]} */
  const updated = [];
  /** @type {string[]} */
  const skipped = [];

  try {
    for (const branch of targets) {
      console.log(`→ ${branch}`);
      checkout(branch);

      const already = git(['merge-base', '--is-ancestor', `origin/${baseBranch}`, 'HEAD']);
      if (already.ok) {
        console.log(`  skip  already includes origin/${baseBranch}\n`);
        skipped.push(branch);
        continue;
      }

      const merge = git(['merge', '--no-edit', `origin/${baseBranch}`]);
      if (!merge.ok) {
        git(['merge', '--abort']);
        fail(
          `Merge conflict on "${branch}". Aborted merge.\n` +
            `Fix conflicts on that branch manually, then re-run this command.\n` +
            `${merge.stderr || merge.stdout}`,
        );
      }

      console.log(`  ok    merged origin/${baseBranch}\n`);
      updated.push(branch);
    }
  } finally {
    restoreBranch(startBranch);
    if (stashed) {
      const pop = git(['stash', 'pop']);
      if (!pop.ok) {
        console.error(`Warning: could not restore stash: ${pop.stderr || pop.stdout}`);
      } else {
        console.log('  restored stashed changes\n');
      }
    }
  }

  if (push && updated.length) {
    console.log('→ Pushing updated branches\n');
    for (const branch of updated) {
      const r = git(['push', 'origin', branch]);
      if (!r.ok) fail(`git push origin ${branch} failed: ${r.stderr || r.stdout}`);
      console.log(`  ok  ${branch}`);
    }
    console.log('');
  }

  console.log(
    `Done. Updated ${updated.length}, skipped ${skipped.length}, restored "${startBranch}".\n`,
  );
}

main();

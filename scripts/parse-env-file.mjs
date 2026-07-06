/** Parse KEY=VALUE env files (.env, .dev.vars). Returns unquoted string values. */
import { existsSync, readFileSync } from 'node:fs';

/** @param {string} content */
export function parseEnvContent(content) {
  /** @type {Record<string, string>} */
  const out = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const m = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!m) continue;
    out[m[1]] = unquote(m[2]);
  }
  return out;
}

/** @param {string} raw */
function unquote(raw) {
  const v = raw.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"');
  }
  return v;
}

/** @param {string} path */
export function readEnvFile(path) {
  if (!existsSync(path)) return {};
  return parseEnvContent(readFileSync(path, 'utf8'));
}

/**
 * First non-empty value from candidate keys (env-specific suffix, then shared).
 * @param {Record<string, string | undefined>} store
 * @param {string[]} candidates
 * @param {string} [fallback]
 */
export function pick(store, candidates, fallback) {
  for (const key of candidates) {
    const v = store[key]?.trim();
    if (v) return { key, value: v };
  }
  if (fallback?.trim()) return { key: '(fallback)', value: fallback.trim() };
  return null;
}

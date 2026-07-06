import type { Env } from '../env.js';

/** Pages project hostnames — branch/preview deploys use `*.project.pages.dev`. */
const PAGES_HOSTS: Record<'staging' | 'production', { exact: string; suffix: string }> = {
  staging: { exact: 'oche-staging.pages.dev', suffix: '.oche-staging.pages.dev' },
  production: { exact: 'oche.pages.dev', suffix: '.oche.pages.dev' },
};

export function parseAppOrigins(appOrigin: string): string[] {
  return appOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

export function isAllowedCorsOrigin(
  origin: string,
  env: Pick<Env, 'APP_ORIGIN' | 'ENVIRONMENT'>,
): boolean {
  if (parseAppOrigins(env.APP_ORIGIN).includes(origin)) return true;

  if (env.ENVIRONMENT !== 'staging' && env.ENVIRONMENT !== 'production') return false;

  try {
    const host = new URL(origin).hostname;
    const pages = PAGES_HOSTS[env.ENVIRONMENT];
    return host === pages.exact || host.endsWith(pages.suffix);
  } catch {
    return false;
  }
}

/** Hono CORS origin callback — echoes the request origin when allowlisted. */
export function resolveCorsOrigin(
  requestOrigin: string | undefined,
  env: Pick<Env, 'APP_ORIGIN' | 'ENVIRONMENT'>,
): string | null {
  const defaults = parseAppOrigins(env.APP_ORIGIN);
  if (!requestOrigin) return defaults[0] ?? null;
  return isAllowedCorsOrigin(requestOrigin, env) ? requestOrigin : null;
}

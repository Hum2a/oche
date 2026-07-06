/** What to push from local files → Cloudflare (see scripts/cf-sync-env.mjs). */

export const WORKER_TARGETS = {
  staging: {
    label: 'Worker staging (oche-api-staging)',
    wranglerEnv: 'staging',
    /** Secret name → local .env key candidates (first match wins). */
    secrets: {
      MEDIA_SIGNING_SECRET: ['MEDIA_SIGNING_SECRET_STAGING', 'MEDIA_SIGNING_SECRET'],
      OCHE_JWT_SECRET: ['OCHE_JWT_SECRET_STAGING', 'OCHE_JWT_SECRET'],
    },
  },
  production: {
    label: 'Worker production (oche-api)',
    wranglerEnv: 'production',
    secrets: {
      MEDIA_SIGNING_SECRET: ['MEDIA_SIGNING_SECRET_PROD', 'MEDIA_SIGNING_SECRET'],
      OCHE_JWT_SECRET: ['OCHE_JWT_SECRET_PROD', 'OCHE_JWT_SECRET'],
    },
  },
};

/** Pages build/runtime variables (Vite `VITE_*` + optional analytics). */
export const PAGES_TARGETS = {
  staging: {
    label: 'Pages staging (oche-staging)',
    project: 'oche-staging',
    /** Vars on the project's production branch config. */
    deploymentConfig: 'production',
    vars: {
      VITE_API_BASE: ['VITE_API_BASE_STAGING', 'VITE_API_BASE'],
      VITE_APP_ORIGIN: ['APP_ORIGIN_STAGING', 'APP_ORIGIN'],
      VITE_PLAUSIBLE_DOMAIN: ['VITE_PLAUSIBLE_DOMAIN_STAGING', 'VITE_PLAUSIBLE_DOMAIN'],
    },
    secrets: {
      VITE_CF_WEB_ANALYTICS_TOKEN: ['VITE_CF_WEB_ANALYTICS_TOKEN_STAGING', 'VITE_CF_WEB_ANALYTICS_TOKEN'],
    },
  },
  production: {
    label: 'Pages production (oche)',
    project: 'oche',
    deploymentConfig: 'production',
    vars: {
      VITE_API_BASE: ['VITE_API_BASE_PROD', 'VITE_API_BASE'],
      VITE_APP_ORIGIN: ['APP_ORIGIN_PROD', 'APP_ORIGIN'],
      VITE_PLAUSIBLE_DOMAIN: ['VITE_PLAUSIBLE_DOMAIN_PROD', 'VITE_PLAUSIBLE_DOMAIN'],
    },
    secrets: {
      VITE_CF_WEB_ANALYTICS_TOKEN: ['VITE_CF_WEB_ANALYTICS_TOKEN_PROD', 'VITE_CF_WEB_ANALYTICS_TOKEN'],
    },
  },
};

/** Never upload these to Cloudflare (local-only or infra-bound). */
export const SYNC_BLOCKLIST = new Set([
  'DATABASE_URL',
  'DATABASE_URL_STAGING',
  'DATABASE_URL_PROD',
  'OCHE_API_KEYS',
  'CLOUDFLARE_ACCOUNT_ID',
  'CLOUDFLARE_API_TOKEN',
  'CLOUDFLARE_ZONE_ID',
]);

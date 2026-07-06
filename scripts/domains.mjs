/** Canonical public URLs - single source of truth for deploy scripts and docs. */
export const ZONE_NAME = 'humza-butt.space';

export const APP_URLS = {
  staging: 'https://oche-staging.humza-butt.space',
  production: 'https://oche.humza-butt.space',
};

export const API_URLS = {
  staging: 'https://oche-api-staging.humza-butt.space',
  production: 'https://oche-api.humza-butt.space',
};

export const PAGES_PROJECTS = {
  staging: { name: 'oche-staging', domain: 'oche-staging.humza-butt.space', record: 'oche-staging' },
  production: { name: 'oche', domain: 'oche.humza-butt.space', record: 'oche' },
};

export const WORKER_SCRIPTS = {
  staging: {
    name: 'oche-api-staging',
    domain: 'oche-api-staging.humza-butt.space',
    record: 'oche-api-staging',
  },
  production: { name: 'oche-api', domain: 'oche-api.humza-butt.space', record: 'oche-api' },
};

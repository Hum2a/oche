import { describe, expect, it } from 'vitest';
import { isAllowedCorsOrigin, parseAppOrigins, resolveCorsOrigin } from '../lib/cors.js';

const stagingEnv = {
  ENVIRONMENT: 'staging' as const,
  APP_ORIGIN: 'https://oche-staging.humza-butt.space,https://oche-staging.pages.dev',
};

const prodEnv = {
  ENVIRONMENT: 'production' as const,
  APP_ORIGIN: 'https://oche.humza-butt.space,https://oche.pages.dev',
};

describe('parseAppOrigins', () => {
  it('splits comma-separated origins', () => {
    expect(parseAppOrigins('https://a.test, https://b.test')).toEqual([
      'https://a.test',
      'https://b.test',
    ]);
  });
});

describe('isAllowedCorsOrigin', () => {
  it('allows configured staging custom + pages.dev hosts', () => {
    expect(isAllowedCorsOrigin('https://oche-staging.humza-butt.space', stagingEnv)).toBe(true);
    expect(isAllowedCorsOrigin('https://oche-staging.pages.dev', stagingEnv)).toBe(true);
    expect(isAllowedCorsOrigin('https://preview-abc.oche-staging.pages.dev', stagingEnv)).toBe(
      true,
    );
  });

  it('rejects unknown staging origins', () => {
    expect(isAllowedCorsOrigin('https://evil.example', stagingEnv)).toBe(false);
    expect(isAllowedCorsOrigin('https://oche.pages.dev', stagingEnv)).toBe(false);
  });

  it('allows production pages.dev previews', () => {
    expect(isAllowedCorsOrigin('https://oche.pages.dev', prodEnv)).toBe(true);
    expect(isAllowedCorsOrigin('https://v1-0-0.oche.pages.dev', prodEnv)).toBe(true);
  });

  it('allows only localhost in development', () => {
    const dev = { ENVIRONMENT: 'development' as const, APP_ORIGIN: 'http://localhost:5173' };
    expect(isAllowedCorsOrigin('http://localhost:5173', dev)).toBe(true);
    expect(isAllowedCorsOrigin('https://oche-staging.pages.dev', dev)).toBe(false);
  });
});

describe('resolveCorsOrigin', () => {
  it('returns null for blocked origins', () => {
    expect(resolveCorsOrigin('https://evil.example', stagingEnv)).toBeNull();
  });

  it('echoes allowed request origins', () => {
    expect(resolveCorsOrigin('https://oche-staging.pages.dev', stagingEnv)).toBe(
      'https://oche-staging.pages.dev',
    );
  });
});

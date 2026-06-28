import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['packages/*/src/**/*.test.ts', 'packages/*/tests/**/*.test.ts', 'apps/*/src/**/*.test.ts'],
    exclude: ['**/node_modules/**', 'tests/rls/**', 'tests/e2e/**'],
    coverage: {
      provider: 'v8',
      thresholds: { lines: 85, branches: 85, functions: 85, statements: 85 },
      include: ['packages/*/src/**', 'apps/api/src/**'],
    },
  },
});

import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'apps/web/src') },
  },
  test: {
    environment: 'node',
    include: [
      'packages/*/src/**/*.test.ts',
      'packages/*/tests/**/*.test.ts',
      'apps/api/src/**/*.test.ts',
      'apps/web/src/**/*.test.{ts,tsx}',
      'tests/contracts/**/*.test.ts',
    ],
    environmentMatchGlobs: [['apps/web/**', 'jsdom']],
    setupFiles: ['apps/web/src/test/setup.ts'],
    exclude: ['**/node_modules/**', 'tests/rls/**', 'tests/e2e/**'],
    coverage: {
      provider: 'v8',
      thresholds: { lines: 85, branches: 85, functions: 85, statements: 85 },
      include: ['packages/*/src/**', 'apps/api/src/**'],
    },
  },
});

import js from '@eslint/js';
import tseslint from 'typescript-eslint';

/** Shared ESLint preset for Oche workspaces. */
export default tseslint.config(
  { ignores: ['**/dist/**', '**/.wrangler/**', 'coverage/**', 'docs/api/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
);

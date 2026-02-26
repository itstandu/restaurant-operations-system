import { nextJsConfig } from '@repo/eslint-config/next-js';

/** @type {import("eslint").Linter.Config} */
export default [
  ...nextJsConfig,
  {
    files: [
      'next.config.js',
      'next.config.mjs',
      'next.config.ts',
      'playwright.config.ts',
      'e2e/**/*.ts',
    ],
    languageOptions: {
      globals: { __dirname: 'readonly', process: 'readonly' },
    },
  },
  {
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    languageOptions: {
      globals: { process: 'readonly' },
    },
  },
];

import { config as nodeConfig } from './node.js';

/** @type {import("eslint").Linter.Config[]} */
export const nestJsConfig = [
  ...nodeConfig,
  {
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/consistent-type-imports': 'off', // NestJS DI requires value imports
      'no-useless-constructor': 'off',
      '@typescript-eslint/no-useless-constructor': 'off',
      '@typescript-eslint/parameter-properties': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
];

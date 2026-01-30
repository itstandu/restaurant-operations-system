import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import turboPlugin from 'eslint-plugin-turbo';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import unusedImports from 'eslint-plugin-unused-imports';
import importPlugin from 'eslint-plugin-import';
import eslintComments from 'eslint-plugin-eslint-comments';

/** @type {import("eslint").Linter.Config[]} */
export const config = [
  js.configs.recommended,
  eslintConfigPrettier,
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
      '**/.output/**',
      '**/.turbo/**',
      '**/.cache/**',
      '**/coverage/**',
      '**/.prettierrc.*',
    ],
  },
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {},
    },
    plugins: {
      'simple-import-sort': simpleImportSort,
      'unused-imports': unusedImports,
      import: importPlugin,
      turbo: turboPlugin,
      'eslint-comments': eslintComments,
    },
    settings: {
      'import/resolver': {
        node: {
          extensions: ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs'],
        },
      },
    },
    rules: {
      'turbo/no-undeclared-env-vars': 'error',

      'no-undef': 'error',
      'no-unreachable': 'error',
      'no-duplicate-imports': 'error',
      'no-console': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'no-shadow': 'off',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      curly: ['error', 'multi-line', 'consistent'],
      'no-fallthrough': 'error',
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-async-promise-executor': 'error',
      'no-return-await': 'off',
      'require-await': 'off',

      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            ['^\\u0000'],
            ['^node:'],
            ['^@?\\w'],
            ['^@/'],
            ['^\\.\\./'],
            ['^\\.'],
          ],
        },
      ],
      'simple-import-sort/exports': 'error',

      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'error',
        { vars: 'all', args: 'after-used' },
      ],
      'no-unused-vars': 'off',

      'no-restricted-syntax': [
        'error',
        {
          selector: 'ForInStatement',
          message:
            'for...in loops iterate over the entire prototype chain. Use Object.keys() or for...of instead.',
        },
        {
          selector: 'LabeledStatement',
          message: 'Labels are rarely needed. Consider refactoring.',
        },
        {
          selector: 'WithStatement',
          message: '`with` is disallowed in strict mode.',
        },
      ],

      'import/first': 'error',
      'import/newline-after-import': 'error',
      'import/no-duplicates': 'error',

      'no-debugger': 'error',
      'no-alert': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',

      // Disallow eslint-disable comments
      'eslint-comments/no-restricted-disable': ['error', '*'],
      'eslint-comments/no-unlimited-disable': 'error',
      'eslint-comments/disable-enable-pair': 'error',
      'prefer-arrow-callback': 'off',
      'prefer-template': 'off',
      'prefer-spread': 'off',
      'prefer-rest-params': 'off',
      'prefer-destructuring': 'off',
      'object-shorthand': 'off',
      'no-useless-return': 'off',
      'no-useless-concat': 'off',
      'no-useless-escape': 'off',
      'no-useless-rename': 'off',
      'no-lonely-if': 'off',
      'no-unneeded-ternary': 'off',
      'import/no-unresolved': 'off',
      'import/no-cycle': 'off',
      'import/no-self-import': 'error',
      'import/no-useless-path-segments': 'error',
      'import/no-mutable-exports': 'error',
    },
  },
];

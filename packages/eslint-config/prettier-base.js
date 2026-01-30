/**
 * Prettier config aligned with @itstandu/code-style (no plugins).
 * @see https://prettier.io/docs/configuration
 * @type {import("prettier").Config}
 */
const config = {
  semi: true,
  singleQuote: true,
  trailingComma: 'all',
  printWidth: 80,
  tabWidth: 2,
  useTabs: false,
  bracketSpacing: true,
  bracketSameLine: false,
  arrowParens: 'always',
  jsxSingleQuote: false,
  singleAttributePerLine: false,
  quoteProps: 'as-needed',
  endOfLine: 'lf',
  proseWrap: 'preserve',
  htmlWhitespaceSensitivity: 'css',
  vueIndentScriptAndStyle: false,
  insertPragma: false,
  requirePragma: false,
  embeddedLanguageFormatting: 'auto',
};

export default config;

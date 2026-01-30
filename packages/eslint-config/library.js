import { config as tsConfig } from "./typescript.js";

/** @type {import("eslint").Linter.Config[]} */
export const libraryConfig = [
  ...tsConfig,
  {
    languageOptions: {
      globals: {
        React: "readonly",
        JSX: "readonly",
      },
    },
    ignores: [".*.js", "node_modules/", "dist/"],
  },
];

import globals from "globals";
import promisePlugin from "eslint-plugin-promise";
import nPlugin from "eslint-plugin-n";
import { config as tsConfig } from "./typescript.js";

/** @type {import("eslint").Linter.Config[]} */
export const config = [
  ...tsConfig,
  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    plugins: {
      promise: promisePlugin,
      n: nPlugin,
    },
    rules: {
      "n/no-process-exit": "off",
      "n/no-missing-import": "off",
      "n/no-unsupported-features/es-syntax": "off",
      "n/no-unpublished-import": "off",
      "n/no-extraneous-import": "off",
      "n/prefer-global/buffer": "off",
      "n/prefer-global/process": "off",
      "n/prefer-promises/fs": "off",
      "n/prefer-promises/dns": "off",
      "promise/always-return": "off",
      "promise/no-nesting": "off",
      "promise/no-callback-in-promise": "off",
      "promise/catch-or-return": "off",
      "promise/no-return-wrap": "error",
      "promise/param-names": "error",
    },
  },
];

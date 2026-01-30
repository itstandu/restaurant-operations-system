import pluginNext from "@next/eslint-plugin-next";
import { config as reactConfig } from "./react.js";

/** @type {import("eslint").Linter.Config[]} */
export const nextJsConfig = [
  ...reactConfig,
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/out/**",
      "**/.vercel/**",
    ],
  },
  {
    plugins: {
      "@next/next": pluginNext,
    },
    settings: {
      react: { version: "detect" },
    },
    rules: {
      ...pluginNext.configs.recommended.rules,
      ...pluginNext.configs["core-web-vitals"].rules,
      "@next/next/no-img-element": "off",
      "jsx-a11y/anchor-is-valid": [
        "error",
        {
          components: ["Link"],
          specialLink: ["hrefLeft", "hrefRight"],
          aspects: ["invalidHref", "preferButton"],
        },
      ],
      "react/react-in-jsx-scope": "off",
    },
  },
];

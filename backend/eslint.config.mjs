// @ts-check
//
// See https://typescript-eslint.io/getting-started/

import eslint from "@eslint/js";
import checkFilePlugin from "eslint-plugin-check-file";
import importPlugin from "eslint-plugin-import-x";
import tseslint from "typescript-eslint";
import { defineConfig } from "eslint/config";
import sheriff from "@sheriff-arch/eslint-plugin-sheriff";

export default defineConfig(
  eslint.configs.recommended,
  tseslint.configs.strict,
  tseslint.configs.stylistic,
  {
    ignores: ["**/.mastra/", "**/dist/", "**/__generated__/"],
  },
  {
    // The Sheriff plugin types its config as typescript-eslint's
    // FlatConfig.Config, which defineConfig does not accept.
    // ESLint loads the config object without errors, so a cast is safe.
    .../** @type {import("eslint").Linter.Config} */ (sheriff.configs.all),
    ignores: [
      // Keeps Sheriff's default ignore for "sheriff.config.ts".
      ...(sheriff.configs.all.ignores ?? []),
      "**/*.test.ts",
      "src/mastra/evals/**",
      "src/test-utils/**",
    ],
  },

  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      importPlugin.flatConfigs.recommended,
      importPlugin.flatConfigs.typescript,
    ],
    // Override the default node resolver from flatConfigs.typescript with
    // eslint-import-resolver-typescript, which supports the package.json
    // "exports" field (needed by packages like aws-lambda).
    settings: {
      "import-x/resolver": {
        typescript: true,
      },
    },
    plugins: {
      "check-file": checkFilePlugin,
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "check-file/filename-naming-convention": [
        "error",
        {
          "**/*.{ts,tsx}": "KEBAB_CASE",
        },
        {
          ignoreMiddleExtensions: true,
        },
      ],
      // Gives wrong advice for CommonJS packages, such as jsonwebtoken:
      // Node ESM cannot import their named exports
      "import-x/no-named-as-default-member": "off",
      "import-x/order": [
        "error",
        {
          alphabetize: {
            order: "asc",
            caseInsensitive: false,
          },
        },
      ],
      "sort-imports": [
        "error",
        {
          ignoreDeclarationSort: true, // Let import-x/order handle this
          ignoreMemberSort: false, // Sort members alphabetically
        },
      ],
    },
  },
  {
    files: ["**/migrations/**/*.{ts,tsx}"],
    rules: {
      // Migration files use timestamp prefix format (YYYYMMDDHHMMSS-description.ts)
      // which doesn't match kebab-case pattern
      "check-file/filename-naming-convention": "off",
    },
  },
);

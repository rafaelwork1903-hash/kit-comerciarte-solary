import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  {
    ignores: [
      "dist",
      "dev-dist",
      "node_modules",
      "convex/_generated",
      ".dsh",
      ".impeccable",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,js,mjs}"],
    languageOptions: {
      ecmaVersion: 2023,
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ...reactHooks.configs.flat.recommended,
    ...reactRefresh.configs.vite,
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "convex",
                "convex/*",
                "@convex-dev/auth",
                "@convex-dev/auth/*",
                "**/convex/*",
                "../**/convex/*",
              ],
              message:
                "Capa de datos aislada (AGENTS.md §5.1): importa solo desde @/lib/data o @/lib/convex.",
            },
          ],
        },
      ],
    },
  },
);

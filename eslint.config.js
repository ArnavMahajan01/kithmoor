import js from "@eslint/js";
import boundaries from "eslint-plugin-boundaries";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

// Architecture boundaries from context/architecture-context.md, enforced by lint (spec 015).
const ELEMENTS = [
  "shared",
  "content",
  "sim",
  "brain",
  "minds",
  "safety",
  "persistence",
  "bridge",
  "game",
  "ui",
];

export default defineConfig(
  // socials/ holds posts, pictures, videos and the scripts that make them, not code the project ships.
  globalIgnores(["dist/", "runs/", "saves/", "socials/"]),
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      // Use createLogger from src/shared/logger.ts instead.
      "no-console": "error",
    },
  },
  {
    files: ["src/shared/logger.ts", "tools/**"],
    rules: {
      "no-console": "off",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}", "tools/**/*.ts"],
    plugins: { boundaries },
    settings: {
      "import/resolver": {
        typescript: { alwaysTryTypes: true },
      },
      "boundaries/elements": [
        ...ELEMENTS.map((type) => ({ type, pattern: `src/${type}` })),
        { type: "tools", pattern: "tools/*" },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "allow",
          // Also check package imports (@babylonjs/*, preact, zod), not only local files.
          checkAllOrigins: true,
          policies: [
            {
              from: { element: { type: "sim" } },
              disallow: {
                to: [
                  { element: { type: ["brain", "minds", "game", "ui"] } },
                  { module: { origin: "external", source: ["@babylonjs/**"] } },
                  { module: { origin: "external", source: ["preact", "preact/**"] } },
                ],
              },
              message:
                "src/sim must stay pure: it cannot import {{to.element.type}}{{to.module.source}}",
            },
            {
              from: { element: { type: ["game", "ui"] } },
              disallow: { to: { element: { type: ["brain", "minds"] } } },
              message: "game/ui reach the simulation only through bridge, never brain or minds",
            },
            {
              from: { element: { type: ["game", "ui"] } },
              dependency: { kind: "value" },
              disallow: { to: { element: { type: "sim" } } },
              message: "game/ui may import sim types only (use `import type`)",
            },
            {
              from: { element: { type: "content" } },
              disallow: {
                to: [
                  {
                    element: {
                      type: ELEMENTS.filter(
                        (t) => !["shared", "content", "sim"].includes(t),
                      ).concat("tools"),
                    },
                  },
                  { module: { origin: "external" } },
                ],
              },
              message: "src/content imports only @shared/* and sim types",
            },
            {
              from: { element: { type: "content" } },
              dependency: { kind: "value" },
              disallow: { to: { element: { type: "sim" } } },
              message: "src/content may import sim types only (use `import type`)",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/sim/**/*.ts"],
    rules: {
      "no-restricted-properties": [
        "error",
        {
          object: "Math",
          property: "random",
          message: "Use the seeded RNG from src/shared/rng.ts, passed in explicitly.",
        },
        {
          object: "Date",
          property: "now",
          message: "Use the game clock; the sim never reads wall-clock time.",
        },
      ],
    },
  },
  {
    files: ["**/*.js"],
    extends: [tseslint.configs.disableTypeChecked],
  },
);

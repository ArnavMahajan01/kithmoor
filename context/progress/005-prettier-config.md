# 005 — Prettier

- **Spec:** [005-prettier-config.md](../feature-specs/00-project-setup/005-prettier-config.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- Prettier 3.9.9; `.prettierrc` (`printWidth: 100`, double quotes, `trailingComma: all`).
- `.prettierignore` covers `dist/`, `runs/`, `assets/`, plus `context/` and `Game Plan.md` so hand-written design Markdown is never reformatted.
- `format` / `format:check` scripts; existing code reformatted.

## Verified

- `npm run format:check` passes.

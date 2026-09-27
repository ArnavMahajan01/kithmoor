# 015 — Import Boundary Lint Rules

- **Spec:** [015-boundary-lint.md](../feature-specs/00-project-setup/015-boundary-lint.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `eslint-plugin-boundaries` 7.2 (v7 `policies` API) + `eslint-import-resolver-typescript`.
- Elements = the ten `src/*` folders plus `tools/*`; `default: "allow"` with `checkAllOrigins: true` (without it package imports aren't checked).
- Policies: sim ✗ brain/minds/game/ui/phaser/preact; game/ui ✗ brain/minds and ✗ value imports of sim (`import type` allowed); content ✗ everything except shared, content, and sim types (no packages either).
- `no-restricted-properties` bans `Math.random` and `Date.now` in `src/sim`.

## Verified

- Scratch files (removed): every forbidden import was reported for both alias and relative paths; `@shared/*` and `import type` from sim were not.

# 014 — Script Conventions

- **Spec:** [014-npm-scripts.md](../feature-specs/00-project-setup/014-npm-scripts.md)
- **Status:** ✅ Done
- **Date:** 2026-09-26

## What was done

- `sim` (`tsx tools/sim-cli/main.ts`, stub prints `sim harness not built yet`) and `check` (typecheck → lint → test) added.
- `dev`, `build`, `typecheck`, `lint`, `test`, `format:check` exist.
- The 006 placeholder `sanity.test.ts` was deleted.

## Verified

- `npm run check` and `npm run sim` pass.

## Notes

- `npm run sim` does not load `.env` (tsx doesn't read it). See Follow-ups in the tracker.

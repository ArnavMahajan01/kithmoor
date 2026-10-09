# 044 — World Snapshot

- **Spec:** [044-world-snapshot.md](../feature-specs/02-world-model/044-world-snapshot.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `src/sim/snapshot.ts`: `snapshotWorld(world, { freeze? })` returns a `structuredClone` of the world, deep-frozen in dev and tests and plain in production. `deepFreeze` is exported too.
- Dev is detected by the new `isDevBuild()` in `src/shared/env.ts`: `NODE_ENV !== "production"` in Node and tests, `import.meta.env.DEV` in the browser. The `freeze` option overrides it.
- The live world is never frozen or changed.

## Verified

- `snapshot.test.ts`: mutating a snapshot in dev throws `TypeError`, at the top level, inside a villager, in an array, and in the RNG state.
- Also covered: the copy equals the world but shares nothing with it; in production the clone is plain and mutable; the option works both ways; later changes to the world don't reach an earlier snapshot.
- `env.test.ts` covers `isDevBuild`. `npm run check` passes.

## Notes

- No diffing yet (per the spec's scope limits).

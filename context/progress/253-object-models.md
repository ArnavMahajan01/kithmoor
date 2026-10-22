# 253 — Object Models

Completed 2026-10-21 on `feature/18-object-rendering`.

Fifteen original GLBs, fixed points, sorted location slots, open-container placement, instanced state templates and interaction targets.

Verification:
- Typecheck, lint, full Vitest suite and production build. Final phase totals and browser results are in [phase verification](18-object-rendering-verification.md).
- Real GLB tests check all model files and named effect children. NullEngine tests check instancing, reversible state isolation, placement, ownership filtering and full resource disposal.
- Chromium/Metal preview checks hover, held rod, fallback icon, Low/High budgets, pause, removal and repeated-state resource counts.

See [guide](../../guides/18-object-rendering/00-overview.md). Existing unrelated working-tree changes were preserved. No commit or publishing.

## Remade models (2026-10-21)

The first models were flat-coloured primitives that read poorly (colours were written to Blender without sRGB conversion, so they exported washed out). `tools/art/build-objects.py` now builds detailed, bevelled models with several palette colours each, `body` / `breakable` / `lid` meshes (lid origin on its back hinge), no baked glow (the `lit` look supplies it), and a per-object display scale of 1.15 to 1.8 so they read at the game camera. Rebuilt with Blender 5.2.2; the icons were regenerated with `npm run icons -- --overwrite`. Checked: the object tests on the real files, an open-lid measurement (each lid rises and swings back, never into the body), and in-game screenshots on Metal. `property-visuals.test.ts` now expects the lantern's dry material to keep its own roughness (0.5 for its iron) instead of the old flat 0.8.

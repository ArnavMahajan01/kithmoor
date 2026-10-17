# 212 — Asset Manifest

- **Spec:** [212-asset-manifest.md](../feature-specs/14-babylon-bootstrap/212-asset-manifest.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- `src/game/assets/manifest.ts`: `AssetEntry` (key, kind `model | texture | environment | audio`, url), `MANIFEST` with one entry (`crate`), urls imported with `?url` so Vite hashes them, `ModelKey`, `duplicateKeys`.
- `src/game/assets/load-assets.ts` (`loadAssets`): Babylon's `AssetsManager` with container tasks for models (glTF via the dynamic loader registration), texture / cube texture tasks, binary tasks for audio; Babylon's loading screen off; each success stored by key in the `AssetStore` (`asset-store.ts`); progress as the fraction finished; failures collected with key, kind, url and reason and thrown as one `AssetLoadError` in manifest order; any other exception from the manager is passed on (the first version swallowed it, so in Node, with no `XMLHttpRequest`, loading "succeeded" with nothing loaded; the test caught it).
- The test model: Kenney Survival Kit `box.glb` (CC0, spec 214), made self-contained with `gltf-transform copy` (glTF Transform 4.5.1) as `assets/art/props/crate.glb`, because the pack keeps its texture in a separate `Textures/colormap.png` that a hashed build loses. Notes in `assets/art/props/NOTES.md`.

## Verified

- A missing asset gives a clear error naming its key and url. Browser (the crate fetch answered with 404): the bar turned red with `Could not load model "crate" from /assets/art/props/crate.glb: Unable to load from /assets/art/props/crate.glb: Not Found`. Test: `load-assets.test.ts` answers every request with 404 and checks both keys and urls appear, in manifest order, with progress 0 → 0.5 → 1.
- The production build contains `crate-*.glb` (21.15 KB) and loads it with its texture.
- `npm run typecheck`, `npm run lint`, `npm run build` pass.

# 219 — Load the Village Scene

- **Spec:** [219-load-village-scene.md](../feature-specs/15-maps/219-load-village-scene.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- `src/game/assets/manifest.ts`: the village (`assets/maps/village.glb`, key `village`) replaces the test crate (the crate file stays in `assets/art/props/`).
- `src/game/map/meshopt-decoder.ts` (`useBundledMeshoptDecoder`, called next to the loader registration in `load-assets.ts`): Babylon's meshopt decoder comes from the `meshoptimizer` package (1.3.0, MIT, pinned), its plain-script build copied into the build by Vite, instead of Babylon's CDN default, which 9.31 rewrites to an address that returns 404 (216 record). No CDN request; works offline.
- `src/game/map/scene-names.ts` (`parseSceneName`, `MARKER_KINDS`, `HIDDEN_KINDS`): node names read with a Zod schema; a name that starts like a marker but breaks the rules is a problem, not scenery.
- `src/game/map/load-village.ts` (`addVillage` → `VillageScene`): adds the loaded container to the scene as loaded (copies would rename the nodes), groups markers by kind (sorted) for the specs that read them, hides `zone:` and `block:` meshes, keeps `nav:` meshes visible and pickable (they are the ground, plaza and paths), makes scenery unpickable, freezes every world matrix and material, measures north through the loader's `__root__` node, gives the walkable ground's bounds (the `nav:` meshes), and `remove()`.
- `src/game/map/overview-camera.ts` (`overviewPlacement`, `createOverviewCamera`): a fixed `TargetCamera`, 50° down, looking north, vertical field of view 0.55 rad, standing far enough back for the ground's width and depth (+15%), aimed 8% of the depth south of the middle.
- `src/game/states/world-state.ts`: after `ready`, adds the village, the overview camera and the hemisphere light; `services.village` carries the markers; problems are logged; `exit` takes the village out of the scene.
- `src/game/map/test-village.ts` (tests only): loads the real `village.glb` in Node with Babylon's loader (the npm decoder as the global, Web Workers off, script loading a no-op).

## Verified

- The village renders under a fixed overview camera: in a headless Chromium (software WebGL) on the dev server and on the production build (`vite preview`), the whole village fills the window from the south, chapel at the top, river along the bottom (`socials/15-maps/images/village-in-game-overview.png`). Console: boot → loading → world, `sim ready`, first snapshot; no errors, no failed requests, no request outside the page's own origin (the `blob:` requests are the file's embedded textures).
- Tests: `scene-names.test.ts`; `load-village.test.ts` on the real file (10 zones, 32 anchors, 5 doors, 21 slots, 1 point, 1 spawn, 13 nav, 11 blockers; zones and blockers hidden, `nav:` shown, scenery frozen, materials frozen, `facing` 180 on `door:chapel`, `remove()` empties the scene; the chapel's zone more than 10 m north of the square's, the river's more than 15 m south; ground about 96 × 61 m; the camera 50° down, looking north, further back for a narrower window); `world-state.test.ts` enters and leaves with the real village and checks the scene is empty after and the world can be entered again.
- `npm run build`: `village-*.glb` 951.52 KB and `meshopt_decoder-*.cjs` 29.36 KB in `dist/assets`; the meshopt glTF extension is its own 0.85 KB lazy chunk; app code `index-*.js` 121.25 KB (36.49 KB gzipped); Babylon at start-up `babylon~index-*.js` 231.93 KB (56.66 KB gzipped; the entries-aware grouping split it differently than at 209).
- `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` pass.

## Notes

- The spec lists `nav:` among the hidden kinds; the 217 conventions let a `nav:` mesh be scenery too, and in this village they are the ground, so they stay visible. Only zones and blockers are hidden.
- The only light is phase 14's sky-blue hemisphere, so the village looks darker and flatter than the Blender renders. The sun, shadows and the look are spec 220.
- The camera doesn't move; following the player is 226.

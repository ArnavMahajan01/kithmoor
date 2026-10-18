# The Village in the Game

Covers: spec 219. Files: [src/game/map/](../../src/game/map), [src/game/states/world-state.ts](../../src/game/states/world-state.ts). Last updated: 2026-10-18.

How `village.glb` gets from the asset list onto the screen, what happens to its named nodes, and how the game finds north.

> **Changed in spec 220d.** The game now builds the village from a layout file and a model library instead of this single `.glb`. See [the layout village](../15b-map-editor/01-the-layout-village.md). What this guide says about named nodes, the meshopt decoder, the `VillageScene` shape and the overview camera still holds; the `.glb` path (`addVillage`) is kept for tests and as a fallback. Read [the village scene](01-the-village-scene.md) first for what is in the file, and [the engine, the states and the assets](../14-babylon-bootstrap/01-engine-states-and-assets.md) for the loading state.

## From file to scene

1. **The manifest** ([manifest.ts](../../src/game/assets/manifest.ts)) listed one model, `village`, imported from `assets/maps/village.glb` so Vite hashes it (since 220d it lists the layout and the model catalog instead). The loading state loads it into an `AssetContainer` with Babylon's `AssetsManager`, as it did the test crate before.
2. **The meshopt decoder.** The village's geometry is meshopt-compressed. Babylon decodes it with a script it loads from a URL, and its default address (`cdn.babylonjs.com/meshopt_decoder.js`) is rewritten by Babylon 9.31 into a versioned one that returns 404, so the load would never finish. `useBundledMeshoptDecoder` ([meshopt-decoder.ts](../../src/game/map/meshopt-decoder.ts)), called once next to the loader registration in `load-assets.ts`, points Babylon at the decoder from the `meshoptimizer` package (1.3.0, MIT) instead. Vite copies that script into the build with a hash (29 KB), so nothing comes from a CDN and the desktop build works offline.
3. **The world state** ([world-state.ts](../../src/game/states/world-state.ts)) waits for the sim's `ready`, then calls `addVillage` with the loaded container, adds the overview camera and the light, and puts the village on its `WorldServices` (`services.village`) for the specs that read it.

## Sorting the nodes

`addVillage` ([load-village.ts](../../src/game/map/load-village.ts)) adds the container to the scene **as loaded**, not as a copy: copies get prefixed names (`village:zone:square`), and every name matters here. Then, for every node and mesh:

- `parseSceneName` ([scene-names.ts](../../src/game/map/scene-names.ts)) reads the name with a Zod schema, as the code standards ask for scene node names. A name without a known kind is scenery. A name that starts like a marker but breaks the rules (`zone:well.001`, `anchor:well`, capitals) is a **problem**, logged by the world state and left out, never quietly treated as scenery.
- Markers are grouped by kind (`markers.zone`, `markers.anchor`, …, sorted by name) with their node, for the specs that read them: the navmesh (221), zones (222), spawns and anchors (224), object points and slots (225).
- **Hidden:** `zone:` and `block:` meshes, the invisible volumes. **Shown:** scenery, and the `nav:` meshes, because in this village they *are* the ground, the plaza and the paths (the 217 conventions allow a `nav:` mesh to be scenery too). Spec 219's text lists `nav:` among the hidden kinds; following it would have hidden the ground. Only `nav:` meshes stay pickable (for clicking where to walk later); scenery doesn't.
- **Frozen:** every node's world matrix (`freezeWorldMatrix`) and every material (`material.freeze()`), because nothing in the village moves. Babylon then skips recomputing them each frame.

`remove()` takes the village out of the scene again (`removeAllFromScene`); the container keeps it, so the world can be entered again without reloading.

## Where north is

The scene's convention is that north is Blender's +Y, which is glTF's −Z. Babylon's world is left-handed, and its glTF loader puts the file under a `__root__` node that converts. Rather than assume what that conversion does, `addVillage` passes glTF's north through the root node's world matrix (`Vector3.TransformNormal`) and hands on the result as `village.north`. A test checks it on the real file: the chapel's zone is more than 10 m north of the square's, the river's more than 15 m south.

`village.bounds` is the extent of the `nav:` meshes, the walkable ground (about 96 × 61 m), not of everything: the far-bank trees would widen the frame for nothing.

## The overview camera

`createOverviewCamera` ([overview-camera.ts](../../src/game/map/overview-camera.ts)) makes a fixed `TargetCamera` at the game's angle from `ui-context.md`: 50° down, looking north, with a narrow vertical field of view (0.55 rad) for the miniature look. `overviewPlacement` works out where it stands:

- the distance that fits the ground's width across the window's aspect, and its depth (seen at 50°) into the vertical field of view, whichever is larger, plus 15%, because in perspective the near edge takes more room than this flat estimate gives
- aimed 8% of the depth south of the ground's middle, for the same reason

It doesn't move. Following the player, zoom steps and keeping inside the village are spec 226. With no village loaded (in tests) it frames 20 m around the origin.

## What it looks like

In the browser the village fills the window from the south: the chapel at the top, Mara's cottage beside it, the square in the middle, the tavern and Elda's cottage to the east, the farm south-east, the well and Tom's cottage south-west, the river along the bottom ([picture](../../socials/15-maps/images/village-in-game-overview.png)). It is darker and flatter than the Blender renders: the only light is the sky-blue hemisphere from phase 14. The sun, shadows and the look are spec 220.

## Testing

[test-village.ts](../../src/game/map/test-village.ts) loads the real `village.glb` in Node with Babylon's own loader, for tests only. Node can't load the decoder as a script, so it sets the npm package's decoder as the global Babylon expects, with Web Workers off (Node has none), and makes Babylon's script loading a no-op. `load-village.test.ts` checks the counts (10 zones, 32 anchors, 5 doors, 21 slots, 1 point, 1 spawn, 13 nav, 11 blockers), what is hidden and frozen, the `facing` extras, `remove()`, north and the ground's size, and the camera's angle and framing; `world-state.test.ts` enters and leaves the world with the real village and checks the scene is empty after.

# The Village Scene: Overview

Covers: specs 216–228 of `15-maps` (complete). Folders: [tools/maps/](../../tools/maps), [assets/maps/](../../assets/maps), [src/game/map/](../../src/game/map). Last updated: 2026-10-18.

## In one paragraph

The simulation knows places by name ("Mara is at the well") but has no coordinates. This phase gives the game a 3D village where each place has an **area**, **spots to stand**, **spots for things** and, for buildings, a **door**, all found by **node name** in one `.glb` file. The village is built by a **Blender script** from the free Kenney kits, scaled to metres and recoloured to the Meadow palette, then **optimised** with glTF Transform in a way that keeps the named nodes, and **checked** against the content: every one of the ten starter locations has its zone, anchors, slots and (indoors) its door. The game loads it (219): the world state shows the village under a fixed overview camera and hands the named markers on to the specs that will read them.

## The picture

```
 src/content (locations, edges, objects)          context/ui-context.md → Maps (spec 217: the naming rules)
            │                                                   │
            ▼                                                   ▼
 npm run map:build  (tools/maps/build-village.ts)
   1. blender --background --python tools/maps/build_village.py
        Kenney kits ×2.5 → buildings, well, farm, props, trees, recoloured to Meadow
        + ground, paths along the content's edges, river
        + zone:*, spawn:, anchor:*, door:*, point:, slot:*, nav:*, block:*
        → assets/maps/village.blend (editable), assets/art/maps/*.png, a raw .glb
   2. gltf-transform prune --keep-leaves  → optimize (no flatten/join/simplify/prune, meshopt, WebP)
        → assets/maps/village.glb (929 KB)
   3. check (tools/maps/check-village.ts, scene-nodes.ts) against content  → ✓ or a list of problems

 the game (spec 219): manifest → loading state (AssetsManager, bundled meshopt decoder) → world state
   addVillage: markers by kind, zone:/block: hidden, everything frozen, north → overview camera
   spec 220: addLighting (sun + sky fill + shadows) → freezeMaterials → addLook (grade, bloom, tilt-shift, SSAO)
```

## What each spec added

| Spec | What | Guide |
|---|---|---|
| 216 | The `gltf-scenes` skill: node names, Blender export settings, optimising without losing named nodes, the meshopt decoder, recolouring | (`.claude/skills/gltf-scenes`) |
| 217 | The scene conventions in `ui-context.md` → Maps: names, counts, `facing`, collections, paths along edges | [01](01-the-village-scene.md#the-names-the-game-reads) |
| 218 | The village: the Blender build script, the optimiser step, the checker, `npm run map:build` and `map:check` | [01](01-the-village-scene.md) |
| 219 | The village in the game: the manifest, the bundled meshopt decoder, markers by kind, volumes hidden, everything frozen, north, the overview camera | [02](02-the-village-in-the-game.md) |
| 220 | Light and the look: the sun and sky fill, shadows by quality, the grade, bloom, tilt-shift, SSAO on High, PBR Neutral tone mapping, `?perf` | [03](03-light-and-the-look.md) |

## The remaining map systems

The current game builds the village from its layout and catalog, with the legacy GLB still tested. [Places and walking](04-places-and-walking.md) explains navigation, zones, anchors and object points (221–225). [Camera, water and daylight](05-camera-water-and-daylight.md) covers the following camera, wind, water and the clock's light (226–228).

There are no visible actors or player movement yet. Phase 16 starts with the player model.

## File map

| File | What it does |
|---|---|
| [tools/maps/build_village.py](../../tools/maps/build_village.py) | The Blender script: pieces, recolour, buildings, the layout, paths, zones, points, blockers, trees; saves the `.blend` and exports |
| [tools/maps/build-village.ts](../../tools/maps/build-village.ts) | `npm run map:build`: Blender, then glTF Transform, then the check |
| [tools/maps/scene-nodes.ts](../../tools/maps/scene-nodes.ts) | `readGlbJson`, `sceneNodes`: read a `.glb`'s named nodes; [shared rules](../../src/game/map/checks/scene-rules.ts) check them |
| [tools/maps/village-content.ts](../../tools/maps/village-content.ts) | `villageContent`: what the scene must match, from `src/content` |
| [tools/maps/check-village.ts](../../tools/maps/check-village.ts) | `npm run map:check [file]`: `checkVillageFile` |
| [assets/maps/](../../assets/maps) | `village.glb` (the game's file) and `village.blend` (its editable source) |
| [assets/art/maps/](../../assets/art/maps) | The recoloured palette textures and their `NOTES.md` |
| [src/game/map/scene-names.ts](../../src/game/map/scene-names.ts) | `parseSceneName`, `MARKER_KINDS`, `HIDDEN_KINDS` |
| [src/game/map/load-village.ts](../../src/game/map/load-village.ts) | `addVillage`: `VillageScene`, `SceneMarker` |
| [src/game/map/overview-camera.ts](../../src/game/map/overview-camera.ts) | `overviewPlacement`, `createOverviewCamera` |
| [src/game/map/meshopt-decoder.ts](../../src/game/map/meshopt-decoder.ts) | `useBundledMeshoptDecoder` |
| [src/game/map/test-village.ts](../../src/game/map/test-village.ts) | Tests only: loads the real file in Node |
| [src/game/look/lighting.ts](../../src/game/look/lighting.ts) | `addLighting`, `sunDirection`, `fitShadowFrustum`, `LIGHT_COLOURS`, `SUN`, `SHADOW_MAPS` |
| [src/game/look/post-processing.ts](../../src/game/look/post-processing.ts) | `addLook`, `GRADE`, `BLOOM`, `TILT_SHIFT` |
| [src/game/dev/perf.ts](../../src/game/dev/perf.ts) | `logFrameTimes`: `?perf` in the dev page |

Tests: `tools/maps/scene-nodes.test.ts` (a small scene that passes, broken ones that report each problem, and the built village checked against all ten locations); `src/game/map/scene-names.test.ts`, `load-village.test.ts` (the real file: counts, hidden, frozen, north, the camera) and `src/game/states/world-state.test.ts` (entering and leaving with the real village).

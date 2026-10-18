# The Layout Village

Covers: specs 220b, 220c, 220d. Files: [layout.ts](../../src/game/map/layout.ts), [catalog.ts](../../src/game/map/catalog.ts), [layout-scene.ts](../../src/game/map/layout-scene.ts), [layout-village.ts](../../src/game/map/layout-village.ts), [tools/art/](../../tools/art), [tools/maps/village-to-layout.ts](../../tools/maps/village-to-layout.ts). Last updated: 2026-10-18.

How the village became data: a layout file of placed models and markers, a library of models with their sources, and the code that builds a scene from the two. Read [the village in the game](../15-maps/02-the-village-in-the-game.md) first: the result is the same `VillageScene` it describes.

## Why

Until 220d the village was one `.glb`, built by a script with every group of pieces joined into one mesh. All 200 trees were a single object. Moving one tree meant changing the script. The author wanted to move, turn and swap things themselves, so the village is now a list of "this model, here, turned this way", and an editor (220e onward) changes the list.

## The layout file

[layout.ts](../../src/game/map/layout.ts) defines `MapLayout`, checked with Zod when read. **Axes are written out:** `x` east, `y` up, `z` north, in metres; `yaw` is a compass bearing, clockwise seen from above. At yaw 0 a model stands as it was made in Blender, with its front facing south.

| Section | What |
|---|---|
| `items` | One placed model each: `id`, `model` (a catalog key), `position`, `yaw` (and `pitch`, `roll`), `scale`, and optionally a name, a `group`, `hidden`, `locked`, `castShadow: false` |
| `groups` | Named groups, nestable through `parent` (the chapel's walls and roofs, the trees) |
| `markers` | Everything the game reads, by the scene conventions (spec 217): zone and block boxes (centre of the base, size, yaw), spawn, anchors, points, slots, doors (with `facing`) |
| `ground`, `paths`, `water`, `scatter` | Filled by the editor's painting tools (220k–220m) |

`parseLayout` upgrades old versions (a `MIGRATIONS` table), checks the schema (an error names its field, e.g. `items.1.position`), then checks that ids are unique and groups make sense. `serializeLayout` writes:
- keys in a fixed order
- defaults left out
- numbers to the millimetre
- **one entry per line**

So a git diff of the village shows exactly what moved:

```json
    {"id":"cottage-tom-home","model":"cottage-tom","position":[-25.92,0,-19.3],"yaw":270,"group":"cottage-tom"},
```

`markerNodeName` turns a marker into the name the game reads (`anchor:well:1`).

## The model library

[assets/models/catalog.json](../../assets/models/catalog.json) lists every model that can be placed, one per line (`serializeCatalog`). An entry has:
- its file and category
- its **bounds** in the layout's axes, as authored
- its triangle count, and its `door` point when it has one
- whether people can walk on it
- its **source**: one of our scripts, a pack file, or an import
- its licence, and its **credit**, a row in [assets/CREDITS.md](../../assets/CREDITS.md)

Where the models come from:
- **Our own** (`npm run art:build`, [build-art.ts](../../tools/art/build-art.ts)): each `tools/art/<folder>/build_<name>.py` (the art kit, [kit.py](../../tools/art/kit.py)) runs in a headless Blender. The grass ring around each asset is skipped (`--skip grass`), since the map makes its own grass. The export is optimised with glTF Transform, then **measured** by loading it with Babylon on a NullEngine ([measure-model.ts](../../tools/art/measure-model.ts)). The catalog stores what the game will really see. The nine homes of batch A build in about 5 s each.
- **The old village's Kenney pieces and its land** (`npm run map:to-layout`): see below.

`npm run art:check` ([check-art.ts](../../tools/art/check-art.ts), pure checks in [catalog-tools.ts](../../tools/art/catalog-tools.ts)) checks that every file:
- exists, and still has the triangles and size the catalog says (to 1 cm)
- is within its category's triangle budget (`TRIANGLE_BUDGETS`, from the art brief; 70,000 for a house, 120,000 for a building tagged `hero`)
- has its credit row
- has its source

## From layout to scene

`createLayoutScene` ([layout-scene.ts](../../src/game/map/layout-scene.ts)) builds the village.

1. **One template per model.** The first time a model is used, its loaded container's meshes are copied into new meshes. Each copy is **baked** with the glTF loader's root matrix plus a half turn. The root turns glTF into Babylon's left-handed world with a mirror, which puts Blender's north on −Z; the half turn brings north to **+Z** and east to **+X**, so a layout's `yaw` is simply `rotation.y`. The bake flips the triangles' winding because the matrix mirrors, and `flipFaces` flips it back. The loaded mesh was drawn with that mirror in its world matrix, which Babylon draws with the culling reversed, so the original winding is the one that faces out. (Without this, every model showed its inside faces and the whole village went dark.)
2. **One thin instance per item.** Each item's matrix (`itemMatrix`: scale, then yaw, pitch, roll, then position) goes into its model's instance buffer. 31 oaks are one oak template with 31 instances: one draw call per material, however many copies.
   - Instances can't be removed from the middle of a buffer, so `InstanceSet` moves the last one into the gap (O(1)) and keeps an id ↔ index map for picking and updates.
   - Its count is set **before** the buffer update, because an update uploads only as many matrices as the count says. With the order reversed, each model's newest copy never reached the GPU (a missing riverbank rock gave it away).
3. **Shared materials.** Materials are shared by name across models (`wood`, `roof`, the Kenney colormaps), so each texture is bound once.
4. **Markers become nodes** named by the conventions. Zone and block boxes are hidden boxes standing on the ground; points are transform nodes with `facing` in `metadata.gltf.extras`, where a `.glb` village keeps it. A model's own `nav:` meshes (the land) keep their names. The result is a `VillageScene` like [addVillage](../15-maps/02-the-village-in-the-game.md) makes. `north` is `(0, 0, 1)`, and a new `casters` list leaves out items with `castShadow: false`.

`setItem`, `removeItem`, `setMarkers` and `itemAt` change and pick single items in place; the editor uses them.

## Loading it

The manifest ([manifest.ts](../../src/game/assets/manifest.ts)) now lists two **text** assets: the layout and the catalog. The loading state ([loading-state.ts](../../src/game/states/loading-state.ts)) loads them, reads them (`readLayoutVillage`), asks `layoutModelManifest` which models the layout uses, and loads those in a second pass. The first pass fills the first tenth of the bar. Model urls come from [model-urls.ts](../../src/game/map/model-urls.ts), which has Vite hash every file in `assets/models/`. The world state builds the village from the layout when it was loaded, and from a single `.glb` otherwise (tests still use `village.glb`).

## The first layout

`npm run map:to-layout` ([village-to-layout.ts](../../tools/maps/village-to-layout.ts)):

1. Runs the old village script with `--layout-dir`. It records every `place()`, zone, blocker and named point, and exports each Kenney piece it used, once, as its own `.glb` (scaled ×2.5 and recoloured, as in spec 218). The ground, paths and river become one `land` model, keeping their `nav:` names.
2. Optimises and measures those into `assets/models/kenney/` and `assets/models/land/`.
3. Turns the record into a layout ([village-parts.ts](../../tools/maps/village-parts.ts)): every piece is an item in its old group, every marker is unchanged, and the land is one locked item. Mara's, Tom's and Elda's cottages are replaced with the art kit's homes. Each home is turned so its front faces its door marker (`placeAtDoor`, using the catalog's `door` point), and trees are cleared from its footprint.

The result: 468 items in 12 groups, 81 markers, 55 models. A test checks that every marker is where the `.glb` village had it, within 2 cm.

## What it costs

Measured on 2026-10-18 on an Apple M4 Pro in Chromium, vsync off, 1280 × 720, with `?perf`:

| Preset | Before (one `.glb`) | Layout village with three new homes |
|---|---|---|
| Low, render scale 1 | 1.38 ms | 1.82 ms |
| Medium | 2.76 ms | 3.91 ms |
| High | 4.23 ms | 5.02 ms |

Most of the rise is the three detailed homes (about 170,000 triangles) and more draw calls: 55 models, each with a few materials, instead of 14 joined groups. Each home's file embeds its own copy of the kit's textures (1–2.7 MB each). Shipping them once is a possible saving.

## Testing

- `layout.test.ts`: round trip byte for byte, rounding, error paths, ids and groups, migrations, marker names.
- `catalog.test.ts` and `tools/art/catalog-tools.test.ts`: the real catalog, budgets, entries, checks.
- `layout-scene.test.ts`, on a NullEngine with the real models:
  - the same markers in the same places as the `.glb` village
  - one template per model with one instance per copy
  - a model's front faces south at yaw 0
  - moving, re-modelling, removing and picking one item
  - unknown models reported, nothing left behind
- `world-state.test.ts`: the world builds the layout village and takes it down.

## Supplied art batches B–D

The library now includes 82 additional entries from the author's landmark, nature and prop ZIPs, for 148 catalog entries in total. Sets are split into individually placeable pieces with local origins, including fences, river pieces, farm pieces and the square's details. Search the Library by names such as Tavern, Chapel, Tree Oak, Fence Wood or River Footbridge. Each entry has a rendered thumbnail. Reopen or reload the editor after an external catalog update.

The current village uses the new tavern, chapel, well, barn, crop patches and matching plants/props. It has 300 items because complete models replace many small placeholder pieces. Markers, ground, paths and water were preserved. These current figures supersede the historical first-layout counts above, whose measurements describe the earlier three-cottage conversion.

[batch-models.json](../../tools/art/batch-models.json) lists the imports. [prepare-batch-exports.py](../../tools/art/prepare-batch-exports.py) extracts components from staged supplied GLBs, and [import-batches.ts](../../tools/art/import-batches.ts) optimises, measures and registers them. Generated staging files are ignored. [build-batch-model.py](../../tools/art/build-batch-model.py) routes category build wrappers to preserved source kits in [batches/](../../tools/art/batches), so `npm run art:build -- bench` or another imported key works without changing batch A's kit. Batch references and provenance are in [references/](../../tools/art/references).

[adopt-art-batches.ts](../../tools/maps/adopt-art-batches.ts) updates known placeholders in an existing layout, retaining other items and all game markers. It is not part of `map:to-layout`, which remains the historical conversion command and would rebuild the old starting arrangement. For ordinary changes, use the editor and save the current layout.

The layout parser accepts a prefab-definition map from its caller. Game states supply the bundled definitions; Node art tools can parse and measure models without importing Vite-only glob modules.

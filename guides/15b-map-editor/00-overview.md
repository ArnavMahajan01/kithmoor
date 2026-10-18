# The Map Editor: Overview

Covers: specs 220a–220r. Files: [src/game/map/](../../src/game/map), [tools/art/](../../tools/art), [tools/maps/](../../tools/maps), [assets/models/](../../assets/models), [assets/maps/](../../assets/maps). Last updated: 2026-10-18.

Phase `15b-map-editor` sits between the lighting (220) and the navmesh (221). It turns the village from one baked file into **data you can edit**, and builds a map editor for it, so the author can move, turn, swap, add and paint things without asking for a script change each time.

## The picture

```
 tools/art/*/build_<name>.py ──(npm run art:build, Blender + glTF Transform)──▶ assets/models/<category>/<name>.glb
 tools/maps/build_village.py ──(npm run map:to-layout)──▶ Kenney pieces + land ─┘          │
                                                                                          ▼
                                                              assets/models/catalog.json (size, source, licence)
                                                                                          │
 assets/maps/village.layout.json ── items (model + where), markers, groups ───────────────┤
                                                                                          ▼
 loading state: layout + catalog (text) ─▶ the models the layout uses ─▶ createLayoutScene ─▶ VillageScene
                                                                     (one template per model, one thin instance per item)
```

## What each spec added

| Spec | What it added |
|---|---|
| 220a | The `map-editor` skill: the axes, how a layout becomes a scene, the editor's rules |
| 220b | The layout file ([layout.ts](../../src/game/map/layout.ts)): the village as data, checked, written one entry per line |
| 220c | The model library: the art kit and batch A's nine homes in [tools/art/](../../tools/art), `npm run art:build` / `art:check`, the catalog ([catalog.ts](../../src/game/map/catalog.ts)) |
| 220d | The game builds the village from the layout ([layout-scene.ts](../../src/game/map/layout-scene.ts)); the first layout is the old village, every piece movable, with three of the new homes |
| 220e | The editor page (`npm run editor`): the game's look, the camera, the grid, saving and drafts, the dev-server file API, the command store ([the editor](02-the-editor.md)) |
| 220f | Selecting (click, box), the outliner and the inspector (swap a model in place) |
| 220g | Move, turn and scale gizmos, ground dragging, snapping, drop to ground, line up / space / face / jitter, the measuring tape |
| 220h | Undo and redo with a History tab, copy / paste / duplicate / delete / repeat, groups that move as one |
| 220i | The library: thumbnails, filters, drag a model into the village, paint copies, rebuild a model in place |
| 220j | Importing a model from anywhere, with its fixes, and its source and licence recorded (or refused) |
| 220k–220m | Editable ground, paths, rivers, ponds, walkable bridges and scatter layers; see [painting the village](03-painting-the-village.md) |
| 220n–220o | Marker tools, Locations requirements, shared checks and the Problems panel |
| 220p | Linked prefab definitions, graphical editing, starter assets and thumbnails |
| 220q–220r | Unsaved draft play-tests, stats, clean PNG screenshots and in-editor help; [edit the village](04-edit-the-village.md) |

## What follows

Navigation (221), the player controller (phase 16), wind and animated water (227), and measured whole-scene performance budgets (phase 28).

## Files

| Path | What |
|---|---|
| [src/game/map/layout.ts](../../src/game/map/layout.ts) | The layout schema, `parseLayout`, `serializeLayout`, `markerNodeName` |
| [src/game/map/catalog.ts](../../src/game/map/catalog.ts) | The model catalog schema, budgets, `serializeCatalog` |
| [src/game/map/layout-scene.ts](../../src/game/map/layout-scene.ts) | `createLayoutScene`: templates, thin instances, shared materials, marker nodes |
| [src/game/map/layout-village.ts](../../src/game/map/layout-village.ts) | Reading the layout and catalog texts; the second loading pass (`layoutModelManifest`) |
| [src/game/map/model-urls.ts](../../src/game/map/model-urls.ts) | Every model file's served url |
| [tools/art/](../../tools/art) | The art kit (`kit.py`), the build scripts, `build-art.ts`, `check-art.ts`, `measure-model.ts`, the batch references |
| [tools/maps/village-to-layout.ts](../../tools/maps/village-to-layout.ts), [village-parts.ts](../../tools/maps/village-parts.ts) | Turning the old village into the first layout |
| [assets/models/](../../assets/models) | The models (`building/`, `kenney/`, `land/`) and `catalog.json` |
| [assets/maps/village.layout.json](../../assets/maps/village.layout.json) | The village |
| [tools/editor/](../../tools/editor) | The map editor: `app.ts`, `state/` (commands, store, outliner rows, arranging, clipboard), `viewport/` (view, camera, selection, gizmos), `ui/` (panels), `server/` (the file API) |

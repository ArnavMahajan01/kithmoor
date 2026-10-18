# 220d — Load the Village from a Layout

The game builds the village from the layout file and the model library, instead of one baked model.

## Implementation

1. `src/game/map/load-layout.ts`: loads each catalog model the layout uses once (an `AssetContainer` per key) and places every item. A model used more than a few times (trees, fences, rocks) is drawn with thin instances or `InstancedMesh`, so repeats are cheap.

2. Shared materials: materials are merged by name across models (`wood`, `roof`, `stone`, …, the art kit's shared names), so each texture loads once and draw calls batch.

3. Markers become the same named nodes the scene conventions (217) define (`zone:well`, `anchor:well:1`, …), so `VillageScene` (219) and specs 221–225 read a layout village exactly like a `.glb` village. Hidden kinds stay hidden.

4. The first layout, `assets/maps/village.layout.json`: the markers copied exactly from the current `village.glb`, the batch A homes placed on the building spots, and the old village's trees and props as items where the library has a match. The world state loads the layout when it exists; `village.glb` stays as the fallback until the editor is in use.

5. Tests (NullEngine): the layout village gives the same marker list as 219's; repeated models become instances; `remove()` leaves no meshes, materials or textures behind.

## Scope Limits

- flat ground until 220k; no editor yet

## Check When Done

- the game shows the layout village with the 220 lighting, frame time recorded per preset
- `npm run typecheck`, `npm run lint`, and `npm test` pass.

# Painting the Village

Covers: specs 220k–220m. Files: [ground.ts](../../src/game/map/ground.ts), [terrain-features.ts](../../src/game/map/terrain-features.ts), [scatter.ts](../../tools/editor/state/scatter.ts). Last updated: 2026-10-19.

The layout stores editable ground, paths, water and scatter separately. The renderer combines them, so moving a river or path does not permanently scar the painted ground.

## Ground

Press **B** for Ground. Add ground to a layout without it, or use **New layout**. Raise, lower, smooth, flatten and roughen change a height grid. Paint and erase change the weights of grass, dirt, stone, sand and mud. Size is a radius in metres; strength controls each dab. **[** and **]** resize the active brush.

[ground.ts](../../src/game/map/ground.ts) samples heights with `groundHeightAt` and builds `nav:ground`. Heights are little-endian float32 values and paint weights are bytes in `<area>.ground/`, beside the layout. Weights at each vertex add to 255. [brush.ts](../../tools/editor/state/brush.ts) applies dabs only inside their rectangle, easing to zero at the edge. The stroke saves the changed rectangle before and after for one undo entry. Items with Follow ground enabled and scatter copies retain their height above the reshaped ground.

## Paths, water and bridges

Choose **Path (P)**, **River** or **Pond**, then click ground points. Enter or double-click finishes, Backspace removes the last point and Escape cancels. Select a shape to drag its point handles or edit its coordinates and properties in the inspector. A pond needs three points; a path or river needs two. Path endpoints can name the locations they connect.

`effectiveGround` copies the height and paint arrays, carves water beds and paints paths onto that copy. Dirt paths sit 4 cm below the painted ground; cobbles and stones add thin-instanced geometry. Water surfaces and generated `block:` markers keep water visible and identify it for the future navmesh. Kenney wood and stone bridges are catalog models marked walkable: place one over water, and its deck becomes a `nav:walkable-…` mesh. Navigation itself follows in spec 221.

## Scatter

Press **T**, select one or more models and paint. **New layer** starts a separate layer. Density is copies per square metre; size range and random yaw vary copies. Spacing prevents copies colliding with their neighbours, keep-away avoids buildings, paths and water, and clumping creates patches with gaps. **Erase** removes copies under the brush. **Bake** turns copies into ordinary items for individual edits. Select upright, uniformly scaled, ungrouped items and use **Absorb selected** to return them to the current layer.

`paintDab` uses a seeded source, a smooth noise mask and a spatial grid for minimum spacing. Each dab scans the layer and makes a bounded number of attempts: O(N + K) time for N existing copies and K attempts. One stroke is one undo entry. Layers store six numbers per copy: model index, x, y, z, compass yaw, uniform scale. [layout-scene.ts](../../src/game/map/layout-scene.ts) turns these into a matrix buffer per model, rather than a mesh per copy. Grass and flowers draw at 25%, 60% and 100% density on Low, Medium and High, and cast no shadows. Trees and rocks retain their full density. The editor keeps the full editable layer visible.

## Try it

1. Open the village with `npm run editor` and use B to raise a small hill; undo it.
2. Draw a short cobbled path with P, finish with Enter, then drag a point.
3. Draw a river and place a walkable bridge from the library.
4. Use T to paint grass away from the path. Bake a small disc, select the resulting items, absorb them and undo.
5. Save only when you want these edits in the village. Draft autosave is separate from saving.

Brush, terrain-feature and renderer tests cover spacing, exclusion, bake/absorb, undo, ground following and graphics density. Frame-time measurements and their machine/browser conditions are recorded in the scatter progress record.

## Runtime terrain detail (2026-10-19)

The painted layer weights also become a three-component `terrainBlend` vertex attribute in `buildGroundMesh` and `updateGroundMesh`. The live environment uses it to blend grass, soil and stone textures on Medium/High. The editor uses the same detailed material while painting, reusing texture objects across brush dabs and rebuilding decoration after a short pause. River carving adds slight inward shoreline variation inside the existing blocked channel. See [camera, water and daylight](../15-maps/05-camera-water-and-daylight.md) for texture tiers, sources and memory cost.

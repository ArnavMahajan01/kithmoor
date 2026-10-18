# Places and walking

Covers: 221–225. Builds on [the village in the game](02-the-village-in-the-game.md) and [the editor](../15b-map-editor/04-edit-the-village.md).

The simulation says where a villager is by location name. The renderer needs coordinates. These readers translate the map's named markers into usable places without changing the simulation.

## Walkable ground

[createNavmesh](../../src/game/map/navmesh.ts#createNavmesh) merges every `nav:` surface. Before Recast runs, [navGeometry](../../src/game/map/navmesh.ts#navGeometry) cuts the horizontal footprints of `block:` boxes from ordinary ground. Buildings, the well and water therefore leave holes. Walkable models such as bridges keep their surfaces, even where they overlap water blockers.

Recast then shrinks walkable edges to fit a villager's radius, checks headroom, slopes and steps, and joins triangles into polygons. Its height, climb and radius settings use voxels, so metre measurements are divided by the cell dimensions first. The two Recast packages are pinned to 0.43.0 and bundled. Navigation needs no runtime CDN.

The result offers `closestPoint`, `path`, `isWalkable` and `debugMesh`. Open the game with `?navmesh` for a blue overlay. A bridge must cross along its model's x axis and meet the banks within 0.3 m. Tests check an actual crossing and routes to all five doors. No crowd agents or dynamic obstacles exist yet.

## Locations, people and things

[readZones](../../src/game/map/zones.ts#readZones) reads possibly rotated zone boxes. [zoneAt](../../src/game/map/zones.ts#zoneAt) returns a location for a ground point. Unknown, duplicate or missing zones fail loudly instead of inventing a location. The consistency test reads both the current layout and the legacy GLB. It uses the project's own GLB JSON reader, avoiding an extra glTF Transform library dependency.

[readSpawnPoints](../../src/game/map/spawn-points.ts#readSpawnPoints) reads the player start and numbered anchors, including facing. Points snap to the closest navmesh surface. Moving more than half a metre produces a warning. A missing player start or a location without an anchor throws `MissingSpawnError`.

[readObjectPoints](../../src/game/map/object-points.ts#readObjectPoints) keeps fixed object points at their authored height, such as a reliquary on an altar, and sorts numbered slots for loose objects. Fixed means the content's `furniture` tag. Today only the reliquary has it. The well is scenery with a blocker, rather than another fixed simulation object.

[readVillagePlaces](../../src/game/map/village-places.ts#readVillagePlaces) composes these readers. The world exposes the result as `WorldServices.places` and disposes navigation on exit. A navigation build failure logs a warning. Invalid location or spawn data stops the load.

## Try it

Run `npm run dev` and visit `/?navmesh`. Run `npx vitest run src/game/map/navmesh.test.ts src/game/map/zones.test.ts src/game/map/places.test.ts tools/maps/zone-consistency.test.ts` to check both map formats. This prepares movement, but no player or villagers are drawn yet. The next guide covers [the camera and living scenery](05-camera-water-and-daylight.md).

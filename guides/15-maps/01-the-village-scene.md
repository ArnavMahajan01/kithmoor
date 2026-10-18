# The Village Scene

Covers: specs 217–218. Files: [tools/maps/](../../tools/maps), [assets/maps/](../../assets/maps). Last updated: 2026-10-18.

How the first village is laid out, how it is built, and how the game will find each place in it. Read [the engine, the states and the assets](../14-babylon-bootstrap/01-engine-states-and-assets.md#the-starter-packs) first for the packs.

## Why names, not coordinates

The sim's world is a graph: ten locations joined by paths with walking times (`starterLocations` and `starterLocationEdges` in [src/content/locations.ts](../../src/content/locations.ts)). Nothing in it says where the well *is*. Keeping it that way keeps the sim small, deterministic and testable without a screen. So the 3D scene carries the geometry, and connects to the sim only through **node names**: `zone:well` is the area that counts as "at the well", `anchor:well:2` a spot where someone stands there, and so on. A villager the sim moves to `loc:well` walks (in the game) to one of the well's anchors.

## The names the game reads

The rules are in [ui-context.md → Maps](../../context/ui-context.md#maps) (spec 217). In short:

| Name | What | In the village |
|---|---|---|
| `zone:<location>` | The area that counts as being at the location (an invisible box) | 10, one per location, none overlapping. Indoor ones cover the building and a 2.8 m doorstep |
| `spawn:player-start` | Where the player starts | 1, on the square |
| `anchor:<location>:<n>` | Where a villager stands | 32: 4–6 at each outdoor place, 2 on each doorstep |
| `door:<location>` | Just outside an indoor location's door | 5: chapel, tavern, three cottages |
| `point:<object>` | A fixed object's spot | 1: the reliquary, inside the chapel |
| `slot:<location>:<n>` | Where a movable object is shown | 21: one per object that starts there (without a point), plus 2 spare outdoors |
| `nav:<name>` | Ground the navmesh is built from | 13: the ground, the square's plaza, 11 paths |
| `block:<name>` | Ground that can't be walked | 11: five buildings, the well, two stalls, the cart, the windmill, the river |

A name uses the id's name part (`well` for `loc:well`). An anchor's or door's optional custom property `facing` is a compass direction in degrees (0 = north, 90 = east), so it means the same in Blender, glTF and Babylon whatever their axes; without it a villager faces the zone's centre.

## The layout

Blender's axes: X east, Y north, 1 unit = 1 metre. The square is at the origin and the game's camera looks north. The village is about 80 × 60 m, with the river along its south edge.

| Location | Where (centre, m) | What's there |
|---|---|---|
| Village Square | 0, 0 | A round plaza, two market stalls, lanterns, barrels, a signpost |
| The Chapel | 0, 17.5 (north) | Stone, two storeys, red high roof, door south onto the square; the reliquary inside |
| Mara's Cottage | −14, 21 | Beside the chapel, wood, door south |
| The Tavern | 19.5, 2 (east) | Stone, two storeys, door west onto the square, barrels by the door |
| Elda's Cottage | 29, 11 | Behind the tavern, door west |
| The Well | −14, −12 | A stone basin with two posts and a small roof, on the lane down to the river |
| The River | −5, −22 | The north bank: rocks, a fallen log, reeds |
| Tom's Cottage | −27, −19 | On the riverbank, door east, a fishing stand |
| The Farm | 22, −13 | Crop rows behind a fence, the windmill, a cart, a workbench |
| Forest Edge | 35, −22 | Where the pines start, east along the bank |

Dirt paths join two places only where the content has an edge between them (eleven paths for eleven edges), from each place's centre or door, so the scene's walking distances follow the same graph as the sim's travel times. Trees (200) are placed from a seeded random generator, never on a path, a zone, a building or another tree: a forest past the forest edge, the far bank of the river, a loose ring around the village and a few in it. Flowers and bushes are in clumps, not spread evenly.

## How it is built

`npm run map:build` ([build-village.ts](../../tools/maps/build-village.ts)) runs three steps.

**1. The Blender script** ([build_village.py](../../tools/maps/build_village.py)), run headless (`blender --background --python …`). It needs Blender (5.2.2 was used) on the PATH, or `BLENDER=<path>`.

- *Pieces.* Each kit model is imported once, its meshes joined and scaled ×2.5 (the kits are about 1 unit to 2.5 m), and kept as a template; the village is built from copies. The importer leaves objects in quaternion rotation mode, where Blender ignores `rotation_euler`, so copies are switched to Euler mode first (without that, nothing turned and every wall stood on its cell's east edge).
- *Recolour.* Each kit material becomes one shared material. The town and survival kits colour everything from a palette texture of gradient swatches; every pixel moves 80% of the way to its nearest Meadow colour (CIE Lab, lightness weighted half), keeping its own shading, and the result is saved to [assets/art/maps/](../../assets/art/maps). The nature kit's flat colours are matched within a family chosen by material name, because an open match turned leaf green into the water's teal.
- *Buildings* (`building`). Walls go round a footprint of 2.5 m cells, one piece per cell edge and storey: a door in the chosen side, windows in alternate cells. The roof is rows of the kit's one-cell slope piece, stepping up from both eaves to a ridge along the longer side; inner rows sit higher, so stretched wall pieces fill the gable ends under them. Every building has an even number of rows across the ridge, because the kit's ridge piece for an odd middle row doesn't seat cleanly.
- *Ground and paths.* A ground plane (`nav:ground`), the square's plaza, a strip per path with round joins, the river and its far bank.
- *Named nodes.* Zones and blockers are boxes standing on the ground (shown as wireframes in Blender). Spawns, anchors, doors, points and slots are empties; `facing` is a custom property (the arrow in Blender only shows it).
- *Collections* `scenery`, `zones`, `points`, `nav`. Scenery is joined into one object per group (each building, the square, the farm, trees, flowers…): fewer nodes and draw calls, and scenery names are never read.
- It saves [village.blend](../../assets/maps) (textures packed in, no `.blend1` backup) and exports a `.glb` with custom properties as extras, Y up, modifiers applied, no lights or cameras.

**2. Optimise** with glTF Transform 4.5.1, in the order the `gltf-scenes` skill gives: `prune --keep-leaves true` (so empty points survive), then `optimize --flatten false --join false --simplify false --prune false --compress meshopt --texture-compress webp`. The raw export is 4,952 KB; `village.glb` is 929 KB.

**3. Check** ([check-village.ts](../../tools/maps/check-village.ts)): reads the finished file and checks it against the rules and the content.

The build is deterministic: two runs give byte-identical `village.glb` files.

## The checker

[scene-nodes.ts](../../tools/maps/scene-nodes.ts) reads a `.glb` without rendering anything:

- `readGlbJson` takes the JSON chunk of the binary file.
- `sceneNodes` turns every node into a name, a kind (`zone`, `anchor`, …), its name parts, its position on the ground and, for meshes, the rectangle it covers. glTF is Y up with north at −Z, so a node's (x, −z) is its (east, north). The optimiser stores positions as normalised integers with the scale moved onto the node, so a mesh's bounds are its accessor's min and max divided by the integer range, then scaled and moved.
- `checkScene` in [shared scene rules](../../src/game/map/checks/scene-rules.ts) compares those with `villageContent` ([content.ts](../../src/game/map/checks/content.ts): the locations and which are indoors, the objects, where each object starts) and lists every problem in plain words: a missing or unknown zone, overlapping zones, too few anchors, anchors closer than 1.2 m, a point outside its zone or inside a blocker, a missing or extra door, too few slots, a bad `facing`, a Blender `.001` duplicate name.

`npm run map:check [file]` runs it on any file; `npm run map:build` runs it last. While the village was being built it found two real problems: the checker's own misreading of quantised bounds (every blocker looked huge until the integer range was divided out) and, on the two smaller cottages, a doorstep anchor that fell outside its zone because the door sits in an end cell (anchors are now a fifth of the way in from each end of the door's wall).

## Checking it by eye

The Babylon Sandbox opens `village.glb` with no errors and no missing textures (it brings its own meshopt decoder). It shows every node, so the zones and blockers appear as white boxes; the game hides them (219). Blender renders of the layout, the game's angle and close-ups of the buildings are in [socials/15-maps/images/](../../socials/15-maps/README.md#pictures).

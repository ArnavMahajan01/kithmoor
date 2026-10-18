# 218 — Village Map v1

- **Spec:** [218-village-map-v1.md](../feature-specs/15-maps/218-village-map-v1.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- Installed Blender 5.2.2 LTS (`brew install --cask blender`; free).
- `tools/maps/build_village.py`: a Blender Python script that builds the village headless, so it can be rebuilt and changed in one place (the saved `.blend` stays editable by hand). It:
  - imports each Kenney piece once (Fantasy Town Kit, Nature Kit, Survival Kit; spec 214), joins its meshes, scales ×2.5 (the kits are about 1 unit to 2.5 m) and builds from copies
  - recolours to the Meadow palette: the town and survival palette textures pixel by pixel (80% towards the nearest Meadow colour in CIE Lab, keeping each pixel's shading), saved as `assets/art/maps/meadow-*-colormap.png` with a `NOTES.md`; the nature kit's flat colours within a family chosen by material name
  - builds five closed buildings from modular walls and stepped gable roofs (chapel 4 × 5 cells, two storeys, high roof; tavern 5 × 4, two storeys; three one-storey cottages), the well, the farm (crop rows, fence, windmill, cart), market stalls, lanterns, barrels, flower beds, riverbank props, 200 trees from a seeded generator
  - lays out the ten starter locations on about 80 × 60 m with the square at the origin, and one dirt path per content edge (11)
  - adds every node from the conventions (217): 10 zones, `spawn:player-start`, 32 anchors, 5 doors, `point:reliquary`, 21 slots, 13 `nav:` meshes, 11 `block:` boxes; `facing` as a custom property on doors, doorstep anchors, river anchors and the spawn
  - joins scenery into one object per group, saves `assets/maps/village.blend` (textures packed, no `.blend1` backup) and exports a `.glb` (extras on, Y up, modifiers applied, no lights or cameras)
- `tools/maps/build-village.ts` (`npm run map:build`): runs the script, then glTF Transform 4.5.1 `prune --keep-leaves true` and `optimize --flatten false --join false --simplify false --prune false --compress meshopt --texture-compress webp` (the order from the `gltf-scenes` skill that keeps named nodes), then the check.
- `tools/maps/scene-nodes.ts` (`readGlbJson`, `sceneNodes`, `checkScene`), `village-content.ts` (`villageContent`), `check-village.ts` (`npm run map:check [file]`): read the finished `.glb` without rendering and check every rule of 217 against the content.
- `ui-context.md` → Maps refined from what the build showed: an indoor zone covers the building and a 2.8 m doorstep (its door and anchors stand outside the building); slots are needed only for objects without a `point:`.
- `.gitignore`: `*.blend1`.

## Verified

- Every node named by the conventions is present for all 10 locations: `npm run map:check` → "108 nodes; zones 10, anchors 32, doors 5, slots 21, points 1, spawns 1, nav 13, blockers 11 … ✓". `tools/maps/scene-nodes.test.ts` checks the built file the same way, plus a small passing scene and broken ones (missing zone, too few anchors or slots, a door inside a blocker, an unknown location, overlapping zones, anchors under 1.2 m apart, a bad `facing`, a `.001` name).
- The file opens in the Babylon Sandbox with no missing textures: loaded in a headless browser with no console errors and no failed requests; roofs, walls, trees and paths textured. The Sandbox has its own working meshopt decoder (unlike the default in Babylon 9.31, see 216). It shows the zone and blocker boxes too, as white boxes; the game hides them (219).
- Sizes: the raw export 4,952 KB, `assets/maps/village.glb` 929 KB, `village.blend` 1.9 MB.
- The build is deterministic: two runs gave byte-identical `village.glb` files (same SHA-1).
- Looked at Blender renders of a top-down layout with the zones coloured and labelled, the village from about the game's angle (from the south, about 50° down), and close-ups of the tavern, chapel, well and Mara's cottage; saved in `socials/15-maps/images/` with the Sandbox screenshot (described in `socials/15-maps/README.md`).
- `npm run typecheck`, `npm run lint`, `npm test` pass.

## Problems found while building

- The glTF importer leaves objects in quaternion rotation mode, where `rotation_euler` is ignored: no piece turned and every wall stood on its cell's east edge. Copies are switched to Euler mode.
- The kit's roof piece is one cell of slope. Rows deeper than two made a sawtooth until each inner row was raised a step; that left holes at the gable ends, filled with stretched wall pieces. The kit's ridge piece for an odd middle row didn't seat, so every building has an even number of rows across its ridge.
- An open nearest-colour match turned leaf green into the water's teal; the nature kit now matches within a family by material name.
- The checker first read every blocker as huge: the optimiser stores positions as normalised integers, which must be divided by the integer range.
- On the two smaller cottages a doorstep anchor fell outside the zone (the door is in an end cell); doorstep anchors now sit a fifth of the way in from each end of the door's wall.

## Notes

- The recolour is automatic; a hand pass in Blender may still be wanted once the scene is lit in the game (220).
- No interiors and no grass layer (scope limits). Tom's fishing nets are a pole rack and a fishing stand.
- The scene is built by a Python script because Blender is scripted in Python; everything else in `tools/` stays TypeScript.
- Anchors at outdoor places have no `facing` (villagers face the zone's centre); the river's face south, to the water.

# 220k — Ground: Shape and Paint

Shape the land and paint what covers it.

## Implementation

1. The layout's `ground`: a size, a heightmap (0.5 m cells) and paint layers stored as images beside the layout (`village.ground/height.png`, `paint.png`). Layers: grass, dark grass, dry grass, flowers, dirt, mud, sand, stone.

2. Brushes with size, strength and falloff:
   - **shape:** raise, lower, smooth, flatten (to a picked height), noise
   - **paint:** one brush per layer, and an eraser

   One stroke is one undo step (220h; tiles that changed are stored).

3. Items can follow the ground: when the ground under them changes, they stay standing on it (a per-item option, on by default).

4. In the game the ground is one mesh built from the heightmap (`nav:ground`), coloured from the paint layers with the ground textures. Slopes steeper than a villager can walk are left out of the navmesh (221 reads a flag).

## Scope Limits

- no caves or overhangs; no rivers yet (220l)

## Check When Done

- a hill and a painted dirt yard save and load identically, and show the same in the game
- tests for heightmap sampling and encoding
- `npm run typecheck`, `npm run lint`, and `npm test` pass.

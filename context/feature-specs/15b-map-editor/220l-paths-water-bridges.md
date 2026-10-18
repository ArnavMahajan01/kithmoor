# 220l — Paths, Water and Bridges

Draw the village's paths and its river.

## Implementation

1. Path tool: click points to draw a smooth path with a width and a style (dirt, cobbles, stepping stones). It paints the ground, flattens it a little underneath, adds edge stones or cobbles as instances, and is walkable (`nav:`). Points can be moved, inserted and deleted. A path can name the two locations it links.

2. Water tool: a river (a line with width and depth) or a pond (a closed shape). It carves the ground, paints wet banks and sand, and adds a water surface (227 animates it). Water is blocked for walking (`block:`).

3. Bridges and decks: a model marked `walkable` in the catalog, placed over water, makes its deck walkable across it.

4. In the game, paths and water are built from the layout at load, like the ground.

## Scope Limits

- no flowing-water simulation; no waterfalls

## Check When Done

- a cobbled path drawn between two locations, and a river with a bridge, show in the game; the bridge deck is walkable and the water is not
- `npm run typecheck`, `npm run lint`, and `npm test` pass.

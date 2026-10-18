# 227 — Water and Wind

The river moves and the meadow sways.

## Implementation

1. River and well water: a stylised water material (scrolling normal or noise, a lighter foam edge), built in the Node Material Editor and loaded from JSON, or a small shader.

2. Grass: a layer of thin-instanced grass blades on open ground with a wind sway in the vertex shader, its density from the graphics settings (off on `Low`).

3. Trees and bushes sway slightly (vertex shader or a slow animation).

## Scope Limits

- no physics, no player reacting to grass

## Check When Done

- the river animates, the grass sways, and turning grass off removes its cost (frame time recorded)
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

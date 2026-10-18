# 226 — Camera Follow

The camera looks down on the village and follows the player.

## Implementation

1. A fixed high angle (about 50° down, a narrow field of view for the miniature look) that follows the player with smoothing and a small deadzone. No free rotation.

2. Three zoom steps (mouse wheel and keys), clamped; the camera never shows past the village's edges.

3. Respect reduced motion: no smoothing (follow directly).

## Scope Limits

- no cinematic moves
- no rotation

## Check When Done

- the camera never shows outside the village
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

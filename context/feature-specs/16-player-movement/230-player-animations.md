# 230 — Player Animations

Idle and walk, blended.

## Implementation

1. Create `src/game/actors/animator.ts`: picks the model's animation groups by name (`idle`, `walk`, and later `talk`, `wave`, `pick-up`) from a small per-model name map, and cross-fades between them (weight blending over about 0.2 s).

2. The player plays `idle` when still and `walk` when moving, with the walk speed matched to the movement speed.

## Scope Limits

- no emotes

## Check When Done

- animations blend with no popping
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

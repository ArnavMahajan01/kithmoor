# 231 — Keyboard Movement

WASD and arrows.

## Implementation

1. Create `src/game/input/movement-input.ts`; directions are relative to the camera (up on screen is away from the camera), diagonals normalised; the model turns smoothly to face where it walks.

2. Suspend when UI text input has focus (flag from UI later; stub for now).

## Scope Limits

- no gamepad
- no click-to-move

## Check When Done

- movement feels even in all directions
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

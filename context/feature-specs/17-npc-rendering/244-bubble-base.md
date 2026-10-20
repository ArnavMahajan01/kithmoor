# 244 — Bubble Base

Shared bubbles above a villager's head.

## Implementation

1. Create `src/game/bubbles/`: an HTML layer over the canvas; each bubble is an element positioned every frame at its villager's head (a head node or a fixed height above the model), projected to the screen. Styled with the bubble rules in `ui-context.md`, using the token names with fallback values until `tokens.css` exists (spec 261).

2. Bubbles follow their villager, hide when the villager is behind the camera or off screen, and shrink a little with distance.

## Scope Limits

- no content types yet

## Check When Done

- a test bubble follows a villager as the camera moves
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

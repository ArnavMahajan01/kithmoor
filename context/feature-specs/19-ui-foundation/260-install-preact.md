# 260 — Mount the Preact Overlay

The HTML UI layer above the canvas.

## Implementation

1. Install `preact` and the Vite Preact preset.

2. Create `src/ui/mount.tsx` rendering an empty `<App />` into `#ui`, absolutely positioned over `#game`, with `pointer-events: none` except on panels.

## Scope Limits

- no components

## Check When Done

- overlay renders above the game without blocking clicks
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

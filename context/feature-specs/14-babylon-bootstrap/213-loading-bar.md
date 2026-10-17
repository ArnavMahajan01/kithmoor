# 213 — Loading Bar

Show progress while assets load.

## Implementation

1. Show a simple loading bar during the loading state (an HTML element over the canvas, styled with the palette), filled from the asset manager's progress. Replace Babylon's default loading screen with it.

## Scope Limits

- no art

## Check When Done

- bar fills during load
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.

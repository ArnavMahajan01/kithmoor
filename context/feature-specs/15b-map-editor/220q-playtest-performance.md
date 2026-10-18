# 220q — Play-Test and Performance

Try the edited village in the real game, and see what it costs.

## Implementation

1. **Play** opens the game in a new tab with the current layout, even unsaved (from the draft file, `?layout=draft`). The player starts at the spawn, or at the editor camera's spot on the ground.

2. A stats overlay:
   - triangles, draw calls, instances, texture memory, and frame time per graphics preset
   - a warning when over the budgets in ui-context (and phase 28's budgets once written)
   - the most expensive models listed

3. A screenshot button that saves a PNG of the viewport without the editor overlays, for the socials folder.

## Scope Limits

- a time-of-day slider waits for 228

## Check When Done

- a change made in the editor shows in the play-test tab without saving
- the stats match the Babylon Inspector's numbers
- `npm run typecheck`, `npm run lint`, and `npm test` pass.

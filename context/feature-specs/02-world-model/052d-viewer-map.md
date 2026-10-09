# 052d — Dev Viewer: Map and Clock

A throwaway browser page that draws the world model, so you can see what the sim is doing. Continues 052c; no later spec is renumbered. It is a developer tool, not the game UI.

## Implementation

1. Create `tools/viewer/index.html` and `tools/viewer/main.ts`, a dev-only page served by the Vite dev server (never added to the production build). Add the npm script `viewer` that runs `vite --open /tools/viewer/index.html`.

2. Create `tools/viewer/layout.ts` with a fixed x/y position for each of the 10 starter locations. Positions belong to the viewer, not the sim (the sim has no coordinates). Any location without a position gets a spot on a fallback circle, so new content still shows up.

3. Create `tools/viewer/view.ts` with a pure `buildMapView(world, names)` that returns the map as plain data: one node per location (name, position, villagers there, visible objects there) and one edge per path (travel minutes).

4. Create `tools/viewer/render.ts` with pure functions that turn views into HTML/SVG strings. All text from the world is escaped. Draw the map as SVG: places as labelled nodes, paths as lines with their minutes, villagers as coloured dots with their initial, the player as a distinct marker.

5. Show the clock (day, time, time of day) with step buttons (+1, +10, +30, +60 minutes) that call the real `tick`, and a reset button with a seed box. The seed is kept in the page address (`?seed=42`) so a reload keeps it.

6. Page updates: the dev server reloads the page when any sim or content file is saved. The world restarts on reload.

7. Confirm `tsconfig.json` and the lint scope already cover `tools/` (they do), and confirm `npm run build` does not include the viewer.

8. Add tests for the layout, the map view, and the renderers (as strings).

## Scope Limits

- no villager movement: villagers can't walk until the actions phase
- no styling system or design tokens; plain, readable CSS in the page
- not the game UI: nothing here is reused by `src/ui`

## Check When Done

- `npm run viewer` opens a page showing all 10 places, the paths with minutes, and the three villagers at home
- pressing +30 advances the clock to 06:30 and rolls over midnight correctly
- the production build output contains no viewer files
- `npm run typecheck`, `npm run lint`, and `npm test` pass.

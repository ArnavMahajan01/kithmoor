# 052d — Dev Viewer: Map and Clock

- **Spec:** [052d-viewer-map.md](../feature-specs/02-world-model/052d-viewer-map.md)
- **Status:** ✅ Done
- **Date:** 2026-10-10

## What was done

- `npm run viewer` (`vite --open /tools/viewer/index.html`) opens a dev-only page. It is a separate HTML file the production build never includes (as the Vite skill describes).
- `tools/viewer/layout.ts`: a fixed x/y spot for each of the 10 starter places (viewer data; the sim has no coordinates). Any place without a spot goes on a circle in id order, so new content still appears.
- `tools/viewer/view.ts`: `buildMapView(world, names)` returns plain data: a node per place (name, position, who is there, what is visible there) and each path once with its minutes.
- `tools/viewer/render.ts`: pure functions that turn views into HTML/SVG strings. Every piece of text from the world is escaped. The map shows places as labelled boxes, paths as lines with minutes, villagers as coloured initials, and the player as a dark marker.
- The clock bar shows the day, time and time of day with +1, +10, +30, and +60 minute buttons that call the real `tick`, and a seed box with a Reset button. The seed is kept in the address (`?seed=42`).
- The dev server reloads the page whenever a sim, content, or viewer file is saved; the world restarts on each reload.

## Verified

- `layout.test.ts`: every starter place has a spot inside the map, no two overlap, unplaced places go on a circle deterministically.
- `view.test.ts` and `render.test.ts`: all 10 places and 11 paths with their minutes, villagers at home with initials, the relic hidden until the reliquary opens, villagers follow moves, coordinates stay inside the drawing, and hostile names are escaped.
- `state.test.ts`: +30 from 06:00 gives 06:30; stepping across midnight rolls over to Day 2 00:00; stepping still works on a world with a problem.
- Dev server: the page and all 11 modules I fetched (viewer, sim, content, shared) returned 200, and Vite resolved the `@sim` / `@content` aliases. The HTML generated from a real state is well-formed.
- `npm run build` output is unchanged and contains no viewer files. `npm run check` passes (369 tests).

## Notes

- I could not look at the page in a browser: headless Brave would not produce a screenshot or DOM dump here. Run `npm run viewer` and look; layout positions and CSS are the part most likely to need a tweak.
- Villagers cannot walk (no actions yet), so the map only changes through the 052e dev edits.

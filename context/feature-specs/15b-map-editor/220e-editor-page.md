# 220e — Editor Page and Viewport

The editor opens: a page with the village in the middle, rendered exactly as the game renders it.

## Implementation

1. `npm run editor` opens `tools/editor/index.html` (dev only, never in `npm run build`). The layout is:
   - a toolbar along the top
   - the outliner on the left
   - the inspector on the right
   - the asset browser along the bottom
   - the viewport in the middle

   Panels can be resized and collapsed. Plain DOM with small helpers, like the other tools pages; it can move to Preact after phase 19.

2. Viewport:
   - **look:** the game's lighting and look (`addLighting`, `addLook`) with a graphics preset switch, plus a ground grid in metres, a compass, and the location areas tinted on the ground
   - **cameras:** an orbit camera (middle drag orbits, Shift pans, wheel zooms) and a fly camera (right mouse + WASD); F focuses on the selection; a button switches to the game's overview camera to judge the real angle

3. Dev-server file API: a Vite plugin (`apply: "serve"`) with endpoints to list, read and write files. It can only touch `assets/maps/`, `assets/models/`, `assets/third-party/`, `assets/CREDITS.md` and `tools/art/`; any other path (`..`, absolute, symlinks out) is refused. It runs a fixed list of commands (`art:build`, `art:check`, `map:check`) and streams their output.

4. Open and save a layout (Ctrl+S); an unsaved-changes dot; a draft autosaved every 30 s to `assets/maps/.drafts/` (gitignored), offered back after a crash.

## Scope Limits

- viewing only; no editing tools yet

## Check When Done

- the editor shows the village; saving without changes writes an identical file
- the file API refuses paths outside its folders (tests)
- `npm run typecheck`, `npm run lint`, and `npm test` pass.

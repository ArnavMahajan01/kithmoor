# 003 — Vite Dev Server

Vite gives the browser build a dev server and bundler from day one. The Vite scaffold installed it; this spec removes the demo and sets up the project's own entry page.

## Progress

- [x] `vite` installed as a dev dependency (8.3.1, from the Vite scaffold)
- [x] `dev`, `build`, and `preview` scripts exist
- [x] `npm run build` produces `dist/` (verified)
- [x] remove the demo: `src/counter.ts`, `src/style.css`, `src/assets/*`, and `public/icons.svg` (keep `public/favicon.svg` for now)
- [x] `index.html`: replace `<div id="app">` with `<div id="game"></div>` and `<div id="ui"></div>`
- [x] `src/main.ts`: replace the demo with a single boot log (use the logger once spec 010 exists; a plain log is fine until then)
- [x] create `vite.config.ts` with default settings and `worker: { format: "es" }`

## Implementation

1. Delete the scaffold demo files listed above.

2. Update `index.html` to contain `<div id="game"></div>` and `<div id="ui"></div>`, loading `src/main.ts`.

3. Replace `src/main.ts` with code that logs `"kithmoor boot"`.

4. Create `vite.config.ts` with defaults and the worker format set to `es`.

## Scope Limits

- don't install Phaser or Preact yet
- no styling

## Check When Done

- `npm run dev` serves a blank page that logs the boot message
- `npm run build` produces `dist/`
